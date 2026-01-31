import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.model.js"
import {User} from "../models/user.model.js"
import {ApiError} from "../utils/apiError.js"
import {ApiResponse} from "../utils/apiResponse.js"
import {asyncHandler} from "../utils/asynchandler.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"


const getAllVideos = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query
    
    //TODO: get all videos based on query, sort, pagination
   
})

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description} = req.body
    // TODO: get video, upload to cloudinary, create video


  //i have done vdo uploading by taking help from avatar uploadation.

    const videoFileLocalPath = req.files?.videoFile?.[0]?.path;

    if(!videoFileLocalPath){
    throw new ApiError(400,"File is required.")
     }

    const videoFile = await uploadOnCloudinary(videoFileLocalPath)

    if(!videoFile.url){
    throw new ApiError(500, "something went wrong while updating the videoFile.")
     }

    const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
     $set:{
      videoFile: videoFile.url
     }
    },
     {new: true}
    ).select("-password -refreshToken")
    
    res.status(200).json(new ApiResponse (200, user ,"videoFile updated succcessfully."))

})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: get video by id
})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: update video details like title, description, thumbnail

})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: delete video
})

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}