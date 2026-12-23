import { Router } from "express";
import {
    publishAVideo,
    getAllVideos,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
} from "../controllers/video.controller.js";
import { upload } from "../middlewares/Multer.middleware.js";
import { veriftJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// every video route needs a logged-in user
router.use(veriftJWT);

router.route("/")
    .get(getAllVideos)
    .post(
        upload.fields([
            { name: "videoFile", maxCount: 1 },
            { name: "thumbnail", maxCount: 1 }
        ]),
        publishAVideo
    );

router.route("/:videoId")
    .get(getVideoById)
    .patch(upload.single("thumbnail"), updateVideo)
    .delete(deleteVideo);

router.route("/:videoId/toggle-publish").patch(togglePublishStatus);

export default router;