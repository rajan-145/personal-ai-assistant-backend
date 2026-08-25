import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    mainUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Main user ID is required"],
      index: true,
    },

    name: {
      type: String,
      required: [true, "Appointment name is required"],
      trim: true,
    },

    clientName: {
      type: String,
      required: [true, "Client name is required"],
      trim: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
    },

    phoneNumber: {
      type: String,
      trim: true,
    },

    appointmentDate: {
      type: Date,
      required: [true, "Appointment date is required"],
    },

    startTime: {
      type: Number,
      required: [true, "Start time is required"],
      min: 0,
      max: 23,
    },

    endTime: {
      type: Number,
      required: [true, "End time is required"],
      min: 1,
      max: 24,
    },

    status: {
      type: String,
      enum: ["confirmed", "cancelled", "completed"],
      default: "confirmed",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

appointmentSchema.index({
  mainUserId: 1,
  appointmentDate: 1,
});

appointmentSchema.index({
  mainUserId: 1,
  appointmentDate: 1,
  startTime: 1,
  endTime: 1,
});

appointmentSchema.index({
  mainUserId: 1,
  status: 1,
});

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;
