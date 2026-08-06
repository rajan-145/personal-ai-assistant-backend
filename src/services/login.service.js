import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { generateToken } from "../utils/jwt.js";

class LoginService {
  async login({ phoneNumber, password }) {
    if (!phoneNumber) {
      throw new ApiError(400, "Phone number  is required");
    }

    if (!password) {
      throw new ApiError(400, "Password is required");
    }

    const user = await User.findOne({
      phoneNumber,
    });

    if (!user) {
      throw new ApiError(401, "Invalid credentials");
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid credentials");
    }

    const userResponse = user.toObject();
    delete userResponse.password;

    const token = generateToken(user._id);
    user.token = token;
    await user.save();

    return {
      user: userResponse,
      token,
    };
  }
}

export default new LoginService();
