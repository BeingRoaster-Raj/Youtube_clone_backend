import mongoose, {Schema} from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const videoSchema = new Schema(
    {
        videoFile: {
            url: { type: String, required: true },       // cloudinary url
            public_id: { type: String, required: true }  // used to delete from cloudinary
        },
        thumbnail: {
            url: { type: String, required: true },       // cloudinary url
            public_id: { type: String, required: true }  // used to delete from cloudinary
        },
        title: {
            type: String, // cloudinary url will be used
            required: true
        },
        description: {
            type: String, // cloudinary url will be used
            required: true
        },
        duration: {
            type: Number, // cloudinary url will be used
            required: true
        },
        views: {
            type: Number,
            default: 0
        },
        isPublished: {
            type: Boolean,
            default: true
        },
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },{timestamps: true}
)

videoSchema.plugin(mongooseAggregatePaginate)

export const Video = mongoose.model("Video", videoSchema)