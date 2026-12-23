import mongoose from "mongoose";
import { Comment } from "../models/comment.model.js";
import { Video } from "../models/video.model.js";
import { Like } from "../models/like.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// check the comment text
const getContent = (body) => {
    const content = body?.content;

    if (typeof content !== "string" || content.trim() === "") {
        throw new ApiError(400, "Comment cannot be empty");
    }
    if (content.trim().length > 1000) {
        throw new ApiError(400, "Comment cannot be longer than 1000 characters");
    }

    return content.trim();
};

// find a video this user is allowed to see
const getVisibleVideo = async (videoId, userId) => {
    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video id");
    }

    const video = await Video.findById(videoId);
    if (!video || (!video.isPublished && !video.owner.equals(userId))) {
        throw new ApiError(404, "Video not found");
    }

    return video;
};

// find a comment and make sure the logged-in user wrote it
const getOwnedComment = async (commentId, userId) => {
    if (!mongoose.isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment id");
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }
    if (!comment.owner.equals(userId)) {
        throw new ApiError(403, "You can only change your own comments");
    }

    return comment;
};

// GET /api/v1/comments/:videoId?page=1&limit=10
const getVideoComments = asyncHandler(async (req, res) => {
    const video = await getVisibleVideo(req.params.videoId, req.user._id);

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

    const aggregate = Comment.aggregate([
        { $match: { video: video._id } },
        { $sort: { createdAt: -1, _id: -1 } },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [
                    { $project: { username: 1, fullName: 1, avatar: 1 } }
                ]
            }
        },
        { $addFields: { owner: { $first: "$owner" } } }
    ]);

    const comments = await Comment.aggregatePaginate(aggregate, {
        page,
        limit,
        customLabels: { docs: "comments", totalDocs: "totalComments" }
    });

    return res
        .status(200)
        .json(new ApiResponse(200, comments, "Comments fetched successfully"));
});

// POST /api/v1/comments/:videoId
const addComment = asyncHandler(async (req, res) => {
    const content = getContent(req.body);
    const video = await getVisibleVideo(req.params.videoId, req.user._id);

    const comment = await Comment.create({
        content,
        video: video._id,
        owner: req.user._id
    });

    return res
        .status(201)
        .json(new ApiResponse(201, comment, "Comment added successfully"));
});

// PATCH /api/v1/comments/c/:commentId
const updateComment = asyncHandler(async (req, res) => {
    const content = getContent(req.body);
    const comment = await getOwnedComment(req.params.commentId, req.user._id);

    comment.content = content;
    await comment.save();

    return res
        .status(200)
        .json(new ApiResponse(200, comment, "Comment updated successfully"));
});

// DELETE /api/v1/comments/c/:commentId
const deleteComment = asyncHandler(async (req, res) => {
    const comment = await getOwnedComment(req.params.commentId, req.user._id);

    await comment.deleteOne();
    await Like.deleteMany({ comment: comment._id });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Comment deleted successfully"));
});

export {
    getVideoComments,
    addComment,
    updateComment,
    deleteComment
};