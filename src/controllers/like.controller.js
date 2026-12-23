import mongoose from "mongoose";
import { Like } from "../models/like.model.js";
import { Video } from "../models/video.model.js";
import { Comment } from "../models/comment.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// target is { video: id } or { comment: id }
const toggleLike = async (target, userId) => {
    const like = { ...target, likedBy: userId };

    // if it was liked, remove the like. If not, create it
    const { deletedCount } = await Like.deleteOne(like);
    if (deletedCount === 0) await Like.create(like);

    return {
        isLiked: deletedCount === 0,
        likesCount: await Like.countDocuments(target)
    };
};

// POST /api/v1/likes/v/:videoId
const toggleVideoLike = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video id");
    }

    const video = await Video.findById(videoId);
    if (!video || (!video.isPublished && !video.owner.equals(req.user._id))) {
        throw new ApiError(404, "Video not found");
    }

    const result = await toggleLike({ video: video._id }, req.user._id);

    return res
        .status(200)
        .json(new ApiResponse(200, result, result.isLiked ? "Video liked" : "Video unliked"));
});

// POST /api/v1/likes/c/:commentId
const toggleCommentLike = asyncHandler(async (req, res) => {
    const { commentId } = req.params;

    if (!mongoose.isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid comment id");
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    const result = await toggleLike({ comment: comment._id }, req.user._id);

    return res
        .status(200)
        .json(new ApiResponse(200, result, result.isLiked ? "Comment liked" : "Comment unliked"));
});

// GET /api/v1/likes/videos  -> videos the logged-in user liked
const getLikedVideos = asyncHandler(async (req, res) => {
    const likes = await Like.find({ likedBy: req.user._id, video: { $exists: true } })
        .sort({ createdAt: -1 })
        .populate({
            path: "video",
            match: { isPublished: true },
            populate: { path: "owner", select: "username fullName avatar" }
        });

    // filter(Boolean) skips unpublished videos
    const videos = likes.map((like) => like.video).filter(Boolean);

    return res
        .status(200)
        .json(new ApiResponse(200, videos, "Liked videos fetched successfully"));
});

export {
    toggleVideoLike,
    toggleCommentLike,
    getLikedVideos
};