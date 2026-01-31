import { Router } from "express";
import { 
  registerUser,
  logoutUser, 
  loginUser, 
  refreshAccessToken, 
  changeCurrentPasssword,
  getCurrentUser,
  getUserChannelProfile,
  updateAccountDetails,
  updateUserAvatar,
  updateUserCoverImg,
  getWatchHistory
} from "../controllers/user.controllers.js";

import { upload } from "../middlewares/multer.middlewares.js";
import { verifyJWT } from "../middlewares/auth.middelwares.js";



const router = Router()

//unsecured routes
router.route("/register").post(
    upload.fields([
  { name: "avatar", maxCount: 1 },
  { name: "coverImg", maxCount: 1 }
]),
    registerUser
)

router.route("/login").post(loginUser)
router.route("/refresh-token").post(refreshAccessToken)


//secured routes

router.route("/logout").post(verifyJWT,logoutUser)
router.route("/change-password").post(verifyJWT,changeCurrentPasssword);
router.route("/current-user").get(verifyJWT,getCurrentUser)
router.route("/c/:username").get(verifyJWT,getUserChannelProfile)
router.route("/update-account").patch(verifyJWT,updateAccountDetails)
router.route("/avatar").patch(verifyJWT,
  upload.single("avatar"),
  updateUserAvatar);

router.route("/coverImg").patch(verifyJWT,
upload.single("coverImg"),
updateUserCoverImg);

router.route("/history").get(verifyJWT,getWatchHistory);



export default router