import Profile from "../models/profile.model.js";
import ApiError from "../utils/ApiError.js";

class ProfileService {
  async addProfile(userData, profileData) {
    console.log("user ===>", profileData);

    const profile = await Profile.create(profileData);

    return profile;
  }
}

export default new ProfileService();
