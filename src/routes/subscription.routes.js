import { Router } from "express";
import {
    toggleSubscription,
    getChannelSubscribers,
    getSubscribedChannels
} from "../controllers/subscription.controller.js";
import { veriftJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// every subscription route needs a logged-in user
router.use(veriftJWT);

router.route("/").get(getSubscribedChannels);

router.route("/c/:channelId")
    .get(getChannelSubscribers)
    .post(toggleSubscription);

export default router;