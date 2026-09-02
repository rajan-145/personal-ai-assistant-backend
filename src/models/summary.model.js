import mongoose from "mongoose";

const summarySchema = new mongoose.Schema(
  {
    mainUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Main user ID is required"],
      unique: true,
      index: true,
    },

    overallScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    grade: {
      type: String,
      enum: ["A+", "A", "B+", "B", "C+", "C", "D", "F", "N/A"],
      default: "N/A",
    },

    clientGoal: {
      primaryGoal: {
        type: String,
        default: "",
      },
      secondaryGoals: {
        type: [String],
        default: [],
      },
      goalCoverage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      goalStatus: {
        type: String,
        enum: ["fully_covered", "partially_covered", "poorly_covered", "unknown"],
        default: "unknown",
      },
      explanation: {
        type: String,
        default: "",
      },
    },

    metrics: {
      responseQuality: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      accuracy: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      relevance: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      satisfaction: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      frustration: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      naturalness: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      engagement: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
    },

    clientExperience: {
      satisfactionLevel: {
        type: String,
        enum: ["high", "medium", "low", "unclear"],
        default: "unclear",
      },
      frustrationLevel: {
        type: String,
        enum: ["none", "low", "medium", "high", "unclear"],
        default: "none",
      },
      boredomRisk: {
        type: String,
        enum: ["low", "medium", "high", "unclear"],
        default: "low",
      },
      explanation: {
        type: String,
        default: "",
      },
    },

    appointment: {
      requested: {
        type: Boolean,
        default: false,
      },
      status: {
        type: String,
        enum: [
          "not_requested",
          "requested_not_scheduled",
          "pending",
          "successfully_scheduled",
          "failed",
        ],
        default: "not_requested",
      },
      score: {
        type: Number,
        default: 0,
      },
      explanation: {
        type: String,
        default: "",
      },
    },

    businessOutcome: {
      score: {
        type: Number,
        default: 0,
      },
      outcome: {
        type: String,
        default: "",
      },
      explanation: {
        type: String,
        default: "",
      },
    },

    accuracyDetails: {
      errorsFound: {
        type: Boolean,
        default: false,
      },
      errors: {
        type: [String],
        default: [],
      },
    },

    majorIssues: [
      {
        issue: {
          type: String,
          default: "",
        },
        severity: {
          type: String,
          enum: ["low", "medium", "high"],
          default: "low",
        },
        evidence: {
          type: String,
          default: "",
        },
      },
    ],

    strengths: {
      type: [String],
      default: [],
    },

    improvements: {
      type: [String],
      default: [],
    },

    summary: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const Summary = mongoose.model("Summary", summarySchema);

export default Summary;
