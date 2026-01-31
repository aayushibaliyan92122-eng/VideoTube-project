import {asyncHandler} from "../utils/asynchandler.js";
import {ApiError} from "../utils/apiError.js";
import {ApiResponse} from "../utils/apiResponse.js";
import {User} from "../models/user.models.js";
import {uploadOnCloudinary} from "../utils/cloudinary.js";
import { deleteFromCloudinary } from "../utils/cloudinary.js";
import jwt from "jsonwebtoken";

const generateAccessAndRefreshToken = async (userId) => {
  try{
  const user = await User.findById(userId)
//smsall check for user
   if(!user){
    throw ApiError (419, "user not found.")
   }

  const accessToken = user.generateAccessToken()
  const refreshToken = user.generateRefreshToken()

  user.refreshToken = refreshToken
  await user.save({validateBeforeSave : false})
  return { accessToken , refreshToken}
  }catch(error){
    throw new ApiError (512 , "Something went wrong while generating access and refresh tokens.")
  }
}

const registerUser = asyncHandler(async (req, res) => {
console.warn(req.files);

  const { email, username, fullname, password } = req.body;

  if ([email, password, fullname, username].some(field => field?.trim() === "")) {
    throw new ApiError(410, "All fields are required!");
  }

  const existedUser = await User.findOne({
    $or: [{ email }, { username }]
  });

  if (existedUser) {
    throw new ApiError(440, "User with username or email already existed!");
  }

  const avatarLocalPath = req.files?.avatar?.[0]?.path;
  const coverImgLocalPath = req.files?.coverImg?.[0]?.path;

  if (!avatarLocalPath) {
    throw new ApiError(400, "avatar file is missing!");
  }

 
let avatar;
try {
  avatar =  await uploadOnCloudinary(avatarLocalPath)
  console.log("Uploaded avatar",avatar);
  
} catch (error) {
  console.log("Error uploadinng avatar",error)
  throw new ApiError (500, "Failed to upload avatar.")
}

let coverImg;
try {
  coverImg =  await uploadOnCloudinary(coverImgLocalPath)
  console.log("Uploaded coverImg",coverImg);
  
} catch (error) {
  console.log("Error uploadinng coverImg",error)
  throw new ApiError (501, "Failed to upload coverImg.")
}

try{
 const user = await User.create({
        fullname,
        avatar: avatar.url,
        coverImg : coverImg?.url || "",
        email,
        password,
        username:username.toLowerCase()
    })

  const createdUser =  await User.findById(user._id).select(
    "-password  -refreshToken "
  )

  if(!createdUser){
    throw new ApiError(407, " Something went wrong while registering the user.")
  }

  return res
    .status(200)
    .json(new ApiResponse(200, createdUser , "User registered successfully!"))
  }catch(error){
    console.log("error in  crreating user",)
    if(avatar){
      await deleteFromCloudinary(avatar.public_id)
    }
    if(coverImg){
      await deleteFromCloudinary(coverImg.public_id)
    }
     throw new ApiError(409, " Something went wrong while registering the user and images were deleted.")
  }

})
  
const loginUser = asyncHandler( async (req, res) => {
  //get data from body
  const {email ,username , password} = req.body

  //validation
  if(!email){
    throw new ApiError (400, "Email is required.")
  }

const user = await User.findOne({
  $or: [ {username} , {email}]
})

if(!user){
  throw new ApiError(404, "User is not found here.")
}

//validate password

  const isPasswordValid = await user.isPasswordCorrect(password)

  if(!isPasswordValid){
    throw new ApiError (401 , "invalid user credentials.")
  }


  const {accessToken , refreshToken}= await generateAccessAndRefreshToken(user._id)

  const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

  //todo for me
  if(!loggedInUser){
    console.log(user,"is our user")
  }
//

  const options = {
    httpOnly : true,
    secure: process.env.NODE_ENV === "production",   
  }

  return res
    .status(200)
    .cookie("accessToken" , accessToken , options)
    .cookie("refreshToken" , refreshToken ,options)
    .json(new ApiResponse(200 , {user : loggedInUser , accessToken, refreshToken },"User logged in successfully."))



})
  
const logoutUser = asyncHandler(
  async (req,res)=>{
    await User.findByIdAndUpdate(
      // TODO : need to come back here after middleware vdo 

      req.user._id,
      {
        $set : {
          refreshToken: undefined
        }
      },
      {new : true}
    )

    const options = {
      httpOnly : true,
      secure : process.env.NODE_ENV === "production",
    }
    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new ApiResponse (200, "User logged-out!"))
  })

const refreshAccessToken = asyncHandler(async (req, res)=>{
  const incomingRefreshToken =req.cookies.refreshToken || req.body.refreshToken

  if(!incomingRefreshToken) { 
    throw new ApiError (402, "Refresh token is required.")
  }

  try {
    const decodedeToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    )  
   const user = await User.findById(decodedToken?._id)

   if(!user){
    throw new ApiError(400, "Invalid refresh token.")
   }
   if(incomingRefreshToken !== user?.refreshToken){
      throw new ApiError(401,"invalid refresh token.")
   }

   const options = {
    httpOnly : true,
    secure : process.env.NODE_ENV === "production"
   }

  const {accessToken , refreshToken : newRefreshToken} = await generateAccessAndRefreshToken(user._id)

  return res
        .status(200)
        .cookie("accessToken" , accessToken , options)
        .json(
          new ApiResponse(
            200 , 
            {accessToken , refreshToken : newRefreshToken}, "Access token refreshed successfully."));



  } catch (error) {
    throw new ApiError (500, "Something went wrong while refreshing access token")
  }

})

const changeCurrentPasssword = asyncHandler(async (req, res)=>{
    const {oldPassword , newPassword}= req.body

   const user =  await User.findById(req.user?._id)

   const isPasswordValid = await user.isPasswordCorrect(oldPassword)

   if(!isPasswordValid){
    throw new ApiError (430 , "you entered incorrect old password")
   }

   user.password = newPassword

   await user.save({validateBeforeSave  :false })

   return res.status(200).json(new ApiResponse(200,{},"Passsword changed successfully!"))


})

const getCurrentUser = asyncHandler(async (req, res)=>{
  return res.status(200).json(new ApiResponse (200 , req.user , "Current user details"))
})

const updateAccountDetails = asyncHandler(async (req, res)=>{
  const {fullname , email} = req.body

  if(!fullname || !email){
    throw new ApiError (400 , "fullname and email are required")
  }

 const user =await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set : {
        fullname,
        email : email
      }
    },
    {new : true}
  ).select ("-password -refreshToken")

  return res.status(200).json(new ApiResponse(200,user , "Account details updated successfully."))

})

const updateUserAvatar = asyncHandler(async (req, res)=>{
 const avatarLocalPath= req.file?.path
 
 if(!avatarLocalPath){
  throw new ApiError(400,"File is required.")
 }

 const avatar = await uploadOnCloudinary(avatarLocalPath)

 if(!avatar.url){
  throw new ApiError(500, "something went wrong while updating the avatar.")
 }

 const user = await User.findByIdAndUpdate(
  req.user?._id,
  {
    $set:{
      avatar: avatar.url
    }
  },
  {new: true}
 ).select("-password -refreshToken")

 res.status(200).json(new ApiResponse (200, user ,"Avatar updated succcessfully."))

})

const updateUserCoverImg = asyncHandler(async (req, res)=>{
  const coverImgLocalPath= req.file?.path

  if(!coverImgLocalPath){
  throw new ApiError(400,"File is required")
  }

  const coverImg = await uploadOnCloudinary(coverImgLocalPath)
 
  if(!coverImg.url){
  throw new ApiError(400 , "something went wrong while updating coverImg.")
  }

  const user =  await User.findByIdAndUpdate(
  req.user?._id,
  {
    $set:{
      coverImg: coverImg.url
    }
  },
  {new: true}
 ).select("-password -refreshToken")

 res.status(200).json(new ApiResponse (200, user ,"coverImg updated succcessfully."))

})

const getUserChannelProfile = asyncHandler(async (req, res)=>{
    const {username} = req.params

    if(!username?.trim()){
      throw new ApiError(400, "Username is required.")
    }

    const channel = await User.aggregate(
      [
        {
          $match:{
            username : username?.toLowerCase()
          }
        },
        {
          $lookup:{
            from:"subscriptions",
            localField: "channel",
            as:"subscribers"

          }
        },
        {
          $lookup:{
            from: "subscriptions",
            localField: "_id",
            foreignField: "subscriber",
            as: "subscribedTo"
          }
        },
        {
          $addFields:{
            subscribersCount : {
              $size : "$subscribers"
            },
            channelsSubscribedToCount: {
              $size : "$subscribedTo"
            },
            isSubscribed: {
              $cond: {
                if: {$in : [req.user?._id, "$subscribers.subscriber"]},
                then:true,
                else: false
              }
            }
          }
        },
        {

          //project only the necessary data
          $project: {
              fullname:1,
              username:1,
              avatar:1,
              subscribersCount:1,
              channelsSubscribedToCount:1,
              isSubscribed:1,
              coverImg:1,
              email:1
          }
        }
      ]
    )

    if(!channel?.length){
      throw new ApiError(404, "Channel not found.")
    }

    return res.status(200).json(new ApiResponse(
      200, 
      channel[0], 
      "Channel profile fetched successfully."
    ))

})

const getWatchHistory = asyncHandler(async (req, res)=>{
  const user= await User.aggregate([
    {
      $match:{
        _id: new mongoose.Types.ObjectId(req.user?._id)
      }
    },
    {
      $lookup: {
        from: "videos",
        localField:"watchHistory",
        foreignField: "_id",
        as: "watchHistory",
        pipeline:[
          {
            $lookup:{
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "owner",
              pipeline:[
                {
                  $project: {
                    fullname: 1,
                    username:1,
                    avatar:1
                  }
                }
              ]
            }
          },
          {
            $addFields:{
              owner:{
                $first: "$owner"
              }
            }
          }
        ]
      }
    }
  ])


  
    return res.status(200).json(new ApiResponse(
      200, 
      user[0]?.watchHistory, 
      "Watch history fetched successfully."
    ))
  
})



export {
    registerUser,
    loginUser, 
    refreshAccessToken,
    logoutUser,
    changeCurrentPasssword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImg,
    getUserChannelProfile,
    getWatchHistory
}