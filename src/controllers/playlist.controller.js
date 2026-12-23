import mongoose from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { Video } from "../models/video.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const checkId = (id, name) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(400, `Invalid ${name} id`);
    }
};

// find a playlist and make sure the logged-in user owns it
const getOwnedPlaylist = async (playlistId, userId) => {
    checkId(playlistId, "playlist");

    const playlist = await Playlist.findById(playlistId);
    if (!playlist) {
        throw new ApiError(404, "Playlist not found");
    }
    if (!playlist.owner.equals(userId)) {
        throw new ApiError(403, "You can only change your own playlists");
    }

    return playlist;
};

// POST /api/v1/playlists
const createPlaylist = asyncHandler(async (req, res) => {
    const name = req.body?.name?.trim();
    const description = req.body?.description?.trim();

    if (!name) {
        throw new ApiError(400, "Playlist name is required");
    }

    const playlist = await Playlist.create({
        name,
        description,
        owner: req.user._id
    });

    return res
        .status(201)
        .json(new ApiResponse(201, playlist, "Playlist created successfully"));
});

// GET /api/v1/playlists/user/:userId
const getUserPlaylists = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    checkId(userId, "user");

    const playlists = await Playlist.find({ owner: userId }).sort({ createdAt: -1 });

    return res
        .status(200)
        .json(new ApiResponse(200, playlists, "Playlists fetched successfully"));
});

// GET /api/v1/playlists/:playlistId  -> one playlist with its videos
const getPlaylistById = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;
    checkId(playlistId, "playlist");

    const playlist = await Playlist.findById(playlistId)
        .populate("owner", "username fullName avatar")
        .populate({
            path: "videos",
            match: { isPublished: true },   // hide unpublished videos
            populate: { path: "owner", select: "username fullName avatar" }
        });

    if (!playlist) {
        throw new ApiError(404, "Playlist not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, playlist, "Playlist fetched successfully"));
});

// PATCH /api/v1/playlists/:playlistId
const updatePlaylist = asyncHandler(async (req, res) => {
    const name = req.body?.name?.trim();
    const description = req.body?.description?.trim();

    if (!name && description === undefined) {
        throw new ApiError(400, "Send a name or description to update");
    }

    const playlist = await getOwnedPlaylist(req.params.playlistId, req.user._id);

    if (name) playlist.name = name;
    if (description !== undefined) playlist.description = description;
    await playlist.save();

    return res
        .status(200)
        .json(new ApiResponse(200, playlist, "Playlist updated successfully"));
});

// DELETE /api/v1/playlists/:playlistId
const deletePlaylist = asyncHandler(async (req, res) => {
    const playlist = await getOwnedPlaylist(req.params.playlistId, req.user._id);

    await playlist.deleteOne();

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Playlist deleted successfully"));
});

// POST /api/v1/playlists/:playlistId/videos/:videoId
const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;
    const playlist = await getOwnedPlaylist(playlistId, req.user._id);
    checkId(videoId, "video");

    const video = await Video.findById(videoId);
    if (!video || (!video.isPublished && !video.owner.equals(req.user._id))) {
        throw new ApiError(404, "Video not found");
    }

    // $addToSet does not add the same video twice
    const updatedPlaylist = await Playlist.findByIdAndUpdate(
        playlist._id,
        { $addToSet: { videos: video._id } },
        { new: true }
    );

    return res
        .status(200)
        .json(new ApiResponse(200, updatedPlaylist, "Video added to playlist"));
});

// DELETE /api/v1/playlists/:playlistId/videos/:videoId
const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;
    const playlist = await getOwnedPlaylist(playlistId, req.user._id);
    checkId(videoId, "video");

    const updatedPlaylist = await Playlist.findByIdAndUpdate(
        playlist._id,
        { $pull: { videos: videoId } },
        { new: true }
    );

    return res
        .status(200)
        .json(new ApiResponse(200, updatedPlaylist, "Video removed from playlist"));
});

export {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    updatePlaylist,
    deletePlaylist,
    addVideoToPlaylist,
    removeVideoFromPlaylist
};