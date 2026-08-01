import authService from "../services/auth.service.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const signup = asyncHandler(async (req, res) => {
  const user = await authService.signup(req.body);

  return res
    .status(201)
    .json(new ApiResponse(201, "User registered successfully", user));
});
