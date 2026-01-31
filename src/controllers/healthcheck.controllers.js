
import res from "express/lib/response.js"
import {ApiResponse} from "../utils/apiResponse.js"

import {asyncHandler} from "../utils/asynchandler.js"

const healthcheck = asyncHandler( async (req, res) =>{
    return res
        .status (200)
        .json(new ApiResponse(200, "OK" , "Health check passed."))

})

export { healthcheck }