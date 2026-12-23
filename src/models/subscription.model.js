import mongoose, {Schema} from "mongoose";

const subscriptionSchema = new Schema({
    subscriber: {
        type: Schema.Types.ObjectId,  // one who subscribes
        ref: "User",
        required: true
    },
    channel: {
        type: Schema.Types.ObjectId,  // one who is being subscribed to
        ref: "User",
        required: true
    }
}, {timestamps: true})

// a user can subscribe to the same channel only once
subscriptionSchema.index({ subscriber: 1, channel: 1 }, { unique: true })

export const Subscription = mongoose.model("Subscription", subscriptionSchema)