import { Router } from "express";
import {
    toggleVideoLike,
    toggleCommentLike,
    getLikedVideos
} from "../controllers/like.controller.js";
import { veriftJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// every like route needs a logged-in user
router.use(veriftJWT);
router.route("/videos").get(getLikedVideos);
router.route("/v/:videoId").post(toggleVideoLike);
router.route("/c/:commentId").post(toggleCommentLike);

export default router;