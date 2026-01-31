
import mongoose , {Schema} from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const vdoSchema = new Schema({
    videoFile : {
        type: String , //cloudinaary url
        required: true
    },
    thumbnail : {
        type: String, //cloudinary url
        required:true
    },
    title : {
         type: String, 
        required:true
    },
    description:{
        type: String, 
        required:true
    },
    duration :{
        type: Number,
        required :true
    },
    view : {
        type:Number, 
        default: 0
    },
    isPublished : {
        type: Boolean,
        default : true
    },
    owner : {
        type: Schema.Types.ObjectId,
        ref: "User",

    },

    
},
{timestamps: true}
)

vdoSchema.plugin(mongooseAggregatePaginate);

export const video = mongoose.model("Video" , vdoSchema)