import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";

class AuthService {
  async signup(userData) {
    const { name, email, phoneNumber, password } = userData;

    // Check if email or phone number already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { phoneNumber }],
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new ApiError(409, "Email already exists");
      }

      if (existingUser.phoneNumber === phoneNumber) {
        throw new ApiError(409, "Phone number already exists");
      }
    }

    // Hash Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create User
    const user = await User.create({
      name,
      email,
      phoneNumber,
      password: hashedPassword,
    });

    return user;
  }
}

export default new AuthService();
