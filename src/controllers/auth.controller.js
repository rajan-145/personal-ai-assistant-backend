import authService from "../services/auth.service.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import loginService from "../services/login.service.js";

export const signup = asyncHandler(async (req, res) => {
  const user = await authService.signup(req.body);

  return res
    .status(201)
    .json(new ApiResponse(201, "User registered successfully", user));
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginService.login(req.body);

  return res.status(200).json(new ApiResponse(200, "Login successful", result));
});

export const profile = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, "User profile fetched successfully", req.user));
});
