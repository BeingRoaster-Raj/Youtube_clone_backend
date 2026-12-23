import { Router } from "express";
import {
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    updatePlaylist,
    deletePlaylist,
    addVideoToPlaylist,
    removeVideoFromPlaylist
} from "../controllers/playlist.controller.js";
import { veriftJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// every playlist route needs a logged-in user
router.use(veriftJWT);

router.route("/").post(createPlaylist);
router.route("/user/:userId").get(getUserPlaylists);

router.route("/:playlistId")
    .get(getPlaylistById)
    .patch(updatePlaylist)
    .delete(deletePlaylist);

router.route("/:playlistId/videos/:videoId")
    .post(addVideoToPlaylist)
    .delete(removeVideoFromPlaylist);

export default router;