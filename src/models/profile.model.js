import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
    },

    phoneNumber: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },

    currentCompany: {
      type: String,
      trim: true,
    },

    designation: {
      type: String,
      trim: true,
    },

    experienceYears: {
      type: Number,
      default: 0,
    },

    profileSummary: {
      type: String,
      trim: true,
    },

    skills: {
      type: [String],
      default: [],
    },

    specializations: {
      type: [String],
      default: [],
    },

    experience: {
      type: String,
      trim: true,
    },

    achievements: {
      type: [String],
      default: [],
    },

    education: {
      degree: {
        type: String,
        trim: true,
      },

      institute: {
        type: String,
        trim: true,
      },

      university: {
        type: String,
        trim: true,
      },

      cgpi: {
        type: String,
        trim: true,
      },
    },

    thirdPartyIntegrations: {
      type: [String],
      default: [],
    },

    currentGoals: {
      type: [String],
      default: [],
    },

    communicationPreferences: {
      tone: {
        type: String,
        default: "professional and natural",
        trim: true,
      },

      avoidMakingUpInformation: {
        type: Boolean,
        default: true,
      },

      preferTechnicalAccuracy: {
        type: Boolean,
        default: true,
      },
    },

    linkedInProfile: {
      type: String,
      trim: true,
    },

    githubProfile: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const Profile = mongoose.model("Profile", profileSchema);

export default Profile;
