import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
    mainUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Main user ID is required"],
      index: true,
    },

    fromNumber: {
      type: String,
      required: [true, "From number is required"],
      trim: true,
    },

    toNumber: {
      type: String,
      required: [true, "To number is required"],
      trim: true,
    },

    direction: {
      type: String,
      enum: ["incoming", "outgoing"],
      required: [true, "Direction is required"],
    },

    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
    },

    createdAt: {
      type: Number,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  },
);

chatSchema.index({
  mainUserId: 1,
  createdAt: -1,
});

const Chat = mongoose.model("Chat", chatSchema);

export default Chat;
