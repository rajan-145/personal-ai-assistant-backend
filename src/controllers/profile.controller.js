import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import ProfileService from "../services/profile.service.js";

export const addProfile = asyncHandler(async (req, res) => {
  const result = await ProfileService.addProfile(req.user, req.body);

  return res
    .status(200)
    .json(new ApiResponse(200, "Message processed successfully", result));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const result = await ProfileService.updateProfile(req.user, req.body);

  return res
    .status(200)
    .json(new ApiResponse(200, "Update profile successfully", {}));
});
