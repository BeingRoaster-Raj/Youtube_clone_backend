import fs from "fs";
import mongoose from "mongoose";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";
import { Comment } from "../models/comment.model.js";
import { Like } from "../models/like.model.js";
import { Playlist } from "../models/playlist.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";

// remove files Multer saved in public/temp if we stop the request early
const removeLocalFiles = (...paths) => {
    paths.forEach((path) => {
        if (path && fs.existsSync(path)) fs.unlinkSync(path);
    });
};

// POST /api/v1/videos  -> upload a new video
const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description } = req.body;

    const videoLocalPath = req.files?.videoFile?.[0]?.path;
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

    if ([title, description].some((field) => !field || field.trim() === "")) {
        removeLocalFiles(videoLocalPath, thumbnailLocalPath);
        throw new ApiError(400, "Title and description are required");
    }

    if (!videoLocalPath) {
        removeLocalFiles(thumbnailLocalPath);
        throw new ApiError(400, "Video file is required");
    }

    if (!thumbnailLocalPath) {
        removeLocalFiles(videoLocalPath);
        throw new ApiError(400, "Thumbnail is required");
    }

    const videoFile = await uploadOnCloudinary(videoLocalPath);
    const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

    if (!videoFile?.url) {
        if (thumbnail?.public_id) await deleteFromCloudinary(thumbnail.public_id);
        throw new ApiError(500, "Error while uploading video");
    }

    if (!thumbnail?.url) {
        await deleteFromCloudinary(videoFile.public_id, "video");
        throw new ApiError(500, "Error while uploading thumbnail");
    }

    const video = await Video.create({
        title: title.trim(),
        description: description.trim(),
        videoFile: {
            url: videoFile.secure_url,
            public_id: videoFile.public_id
        },
        thumbnail: {
            url: thumbnail.secure_url,
            public_id: thumbnail.public_id
        },
        duration: videoFile.duration,   // cloudinary gives duration in seconds
        owner: req.user._id
    });

    return res
        .status(201)
        .json(new ApiResponse(201, video, "Video uploaded successfully"));
});

// GET /api/v1/videos?page=1&limit=10&query=text&sortBy=views&sortType=asc&userId=...
const getAllVideos = asyncHandler(async (req, res) => {
    const { query, sortBy, sortType, userId } = req.query;

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

    // const match = { isPublished: true };   // hide unpublished videos
        // owners also see their own hidden videos
    const match = String(req.user._id) === userId ? {} : { isPublished: true };

    if (query) {
        // treat special characters like ( or * as normal text
        const safeQuery = String(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        match.$or = [
            { title: { $regex: safeQuery, $options: "i" } },
            { description: { $regex: safeQuery, $options: "i" } }
        ];
    }

    if (userId) {
        if (!mongoose.isValidObjectId(userId)) {
            throw new ApiError(400, "Invalid user id");
        }
        match.owner = new mongoose.Types.ObjectId(String(userId));
    }

    const allowedSortFields = ["createdAt", "views", "duration", "title"];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
    const sortOrder = sortType === "asc" ? 1 : -1;

    const aggregate = Video.aggregate([
        { $match: match },
        { $sort: { [sortField]: sortOrder, _id: -1 } },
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

    // no "await" above: aggregatePaginate runs the query itself
    const videos = await Video.aggregatePaginate(aggregate, {
        page,
        limit,
        customLabels: { docs: "videos", totalDocs: "totalVideos" }
    });

    return res
        .status(200)
        .json(new ApiResponse(200, videos, "Videos fetched successfully"));
});

// GET /api/v1/videos/:videoId
const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video id");
    }

    const video = await Video.findById(videoId);

    // only the owner can open an unpublished video
    const isOwner = video?.owner.equals(req.user._id);
    if (!video || (!video.isPublished && !isOwner)) {
        throw new ApiError(404, "Video not found");
    }

    // add 1 view, without changing updatedAt
    const updatedVideo = await Video.findByIdAndUpdate(
        videoId,
        { $inc: { views: 1 } },
        { new: true, timestamps: false }
    ).populate("owner", "username fullName avatar");

    // $addToSet does not add the same video twice
    await User.findByIdAndUpdate(req.user._id, {
        $addToSet: { watchHistory: videoId }
    });

        // the watch page needs the like count and whether this user liked it
    const likesCount = await Like.countDocuments({ video: videoId });
    const isLiked = Boolean(await Like.exists({ video: videoId, likedBy: req.user._id }));

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            { ...updatedVideo.toObject(), likesCount, isLiked },
            "Video fetched successfully"
        ));
});

// find a video and make sure the logged-in user owns it
const getOwnedVideo = async (videoId, userId) => {
    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video id");
    }

    const video = await Video.findById(videoId);
    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    if (!video.owner.equals(userId)) {
        throw new ApiError(403, "You can only change your own videos");
    }

    return video;
};

// PATCH /api/v1/videos/:videoId  -> change title, description or thumbnail
const updateVideo = asyncHandler(async (req, res) => {
    const thumbnailLocalPath = req.file?.path;
    const title = req.body?.title?.trim();
    const description = req.body?.description?.trim();

    let video;
    try {
        video = await getOwnedVideo(req.params.videoId, req.user._id);
        if (!title && !description && !thumbnailLocalPath) {
            throw new ApiError(400, "Send a title, description or thumbnail to update");
        }
    } catch (error) {
        removeLocalFiles(thumbnailLocalPath);
        throw error;
    }

    if (title) video.title = title;
    if (description) video.description = description;

    let oldThumbnailId;
    if (thumbnailLocalPath) {
        const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);
        if (!thumbnail?.url) {
            throw new ApiError(500, "Error while uploading thumbnail");
        }
        oldThumbnailId = video.thumbnail.public_id;
        video.thumbnail = {
            url: thumbnail.secure_url,
            public_id: thumbnail.public_id
        };
    }

    await video.save();

    // delete the old thumbnail only after the new one is saved
    if (oldThumbnailId) await deleteFromCloudinary(oldThumbnailId);

    return res
        .status(200)
        .json(new ApiResponse(200, video, "Video updated successfully"));
});

// DELETE /api/v1/videos/:videoId
const deleteVideo = asyncHandler(async (req, res) => {
    const video = await getOwnedVideo(req.params.videoId, req.user._id);

    await Video.findByIdAndDelete(video._id);
    // remove the video's comments, and all likes on the video and those comments
    const commentIds = await Comment.distinct("_id", { video: video._id });
    await Like.deleteMany({
        $or: [{ video: video._id }, { comment: { $in: commentIds } }]
    });
    await deleteFromCloudinary(video.videoFile.public_id, "video"); 
    await Comment.deleteMany({ video: video._id });

    // remove it from everyone's watch history
    await User.updateMany(
        { watchHistory: video._id },
        { $pull: { watchHistory: video._id } }
    );

    // remove it from every playlist
    await Playlist.updateMany(
        { videos: video._id },
        { $pull: { videos: video._id } }
    );
    await deleteFromCloudinary(video.thumbnail.public_id);

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Video deleted successfully"));
});

// PATCH /api/v1/videos/:videoId/toggle-publish
const togglePublishStatus = asyncHandler(async (req, res) => {
    const video = await getOwnedVideo(req.params.videoId, req.user._id);

    video.isPublished = !video.isPublished;
    await video.save();

    return res
        .status(200)
        .json(new ApiResponse(200, { isPublished: video.isPublished }, "Publish status changed"));
});

export {
    publishAVideo,
    getAllVideos,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
};