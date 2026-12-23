import mongoose from "mongoose";
import { Subscription } from "../models/subscription.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// make sure the channel id is valid and the channel exists
const checkChannel = async (channelId) => {
    if (!mongoose.isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid channel id");
    }

    if (!(await User.exists({ _id: channelId }))) {
        throw new ApiError(404, "Channel not found");
    }
};

// POST /api/v1/subscriptions/c/:channelId  -> subscribe or unsubscribe
const toggleSubscription = asyncHandler(async (req, res) => {
    const { channelId } = req.params;
    await checkChannel(channelId);

    if (req.user._id.equals(channelId)) {
        throw new ApiError(400, "You cannot subscribe to your own channel");
    }

    const subscription = { subscriber: req.user._id, channel: channelId };

    // if it was there, remove it. If not, create it
    const { deletedCount } = await Subscription.deleteOne(subscription);
    if (deletedCount === 0) await Subscription.create(subscription);

    const isSubscribed = deletedCount === 0;

    return res
        .status(200)
        .json(new ApiResponse(
            200,
            { isSubscribed },
            isSubscribed ? "Subscribed successfully" : "Unsubscribed successfully"
        ));
});

// GET /api/v1/subscriptions/c/:channelId  -> who subscribes to this channel
const getChannelSubscribers = asyncHandler(async (req, res) => {
    const { channelId } = req.params;
    await checkChannel(channelId);

    const subscriptions = await Subscription.find({ channel: channelId })
        .sort({ createdAt: -1 })
        .populate("subscriber", "username fullName avatar");

    // filter(Boolean) skips users whose account was deleted
    const subscribers = subscriptions.map((item) => item.subscriber).filter(Boolean);

    return res
        .status(200)
        .json(new ApiResponse(200, subscribers, "Subscribers fetched successfully"));
});

// GET /api/v1/subscriptions  -> channels the logged-in user follows
const getSubscribedChannels = asyncHandler(async (req, res) => {
    const subscriptions = await Subscription.find({ subscriber: req.user._id })
        .sort({ createdAt: -1 })
        .populate("channel", "username fullName avatar");

    const channels = subscriptions.map((item) => item.channel).filter(Boolean);

    return res
        .status(200)
        .json(new ApiResponse(200, channels, "Subscribed channels fetched successfully"));
});

export {
    toggleSubscription,
    getChannelSubscribers,
    getSubscribedChannels
};