import dotenv from "dotenv";
import { app } from "./app.js";
import connectDB from "./db/index.js";


dotenv.config({
    path: "src/.env"
})
const port = 7000 || process.env.PORT

connectDB()
.then(()=>{
    app.listen(port, ()=>{
        console.log(`Server is running on port: ${port}`);
        
    })
})
.catch((err) => {
    console.log("MongoDB connection error, can't find data",err);
    
})

