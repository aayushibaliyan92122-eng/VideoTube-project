
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express()

app.use(
    cors({
       origin : process.env.CORS_ORIGIN,
       Credentials : true
    })
)
//common middlewares

app.use(express.json({limit:"16Kb"}))
app.use(express.urlencoded({extended : true, limit:"16Kb"}))
app.use(express.static("public"))
app.use(cookieParser())



//import routes
import healthcheckRouter from "./routes/healthcheck.routs.js"
import userRouter from "./routes/user.routes.js"
// import { errorHandler } from "./middlewares/error.middlewares.js";





//routes
app.use("/api/v1/healthcheck" , healthcheckRouter)
app.use("/api/v1/users" , userRouter)



//stack wala
// app.use(errorHandler())

export{app}

