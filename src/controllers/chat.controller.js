import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

import chatService from "../services/chat.service.js";

export const sendMessage = asyncHandler(async (req, res) => {
  const result = await chatService.sendMessage(req.user, req.body);

  return res
    .status(200)
    .json(new ApiResponse(200, "Message processed successfully", result));
});

export const getChatHistory = asyncHandler(async (req, res) => {
  const chats = await chatService.getChatHistory(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, "Chat history fetched successfully", chats));
});
