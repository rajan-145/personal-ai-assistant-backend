import mongoose from "mongoose";

const chatSchema = new mongoose.Schema(
  {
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
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

chatSchema.index({
  fromNumber: 1,
  toNumber: 1,
  createdAt: 1,
});

const Chat = mongoose.model("Chat", chatSchema);

export default Chat;
