import User from "../models/user.model.js";
import { verifyToken } from "../utils/jwt.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

const verifyJWT = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    throw new ApiError(401, "Unauthorized access");
  }

  const token = authorization.split(" ")[1];

  let decoded;

  try {
    decoded = verifyToken(token);
  } catch {
    throw new ApiError(401, "Token expired or invalid");
  }

  const user = await User.findById(decoded.userId).select("-password");

  if (!user) {
    throw new ApiError(401, "User not found");
  }

  if (!user.token || user.token !== token) {
    throw new ApiError(401, "Invalid or expired token");
  }

  req.user = user;

  next();
});

export default verifyJWT;
