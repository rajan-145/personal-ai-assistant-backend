import Profile from "../models/profile.model.js";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";

class ProfileService {
  async addProfile(userData, profileData) {
    const profile = await Profile.create(profileData);

    return profile;
  }

  async updateProfile(userData, profileData) {
    if (userData?._id?.toString() != profileData?._id?.toString()) {
      throw new Error(" User not found");
    }

    let payload = {
      _id: userData?._id,
    };

    const profile = await User.findOneAndUpdate(payload, profileData);

    return true;
  }
}

export default new ProfileService();
