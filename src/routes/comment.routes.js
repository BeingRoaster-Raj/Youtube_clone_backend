import { Router } from "express";
import {
    getVideoComments,
    addComment,
    updateComment,
    deleteComment
} from "../controllers/comment.controller.js";
import { veriftJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// every comment route needs a logged-in user
router.use(veriftJWT);

router.route("/:videoId")
    .get(getVideoComments)
    .post(addComment);

router.route("/c/:commentId")
    .patch(updateComment)
    .delete(deleteComment);

export default router;