import appointmentService from "../services/appointment.service.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const createAppointment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.createAppointment(
    req.user._id,
    req.body,
  );

  return res
    .status(201)
    .json(
      new ApiResponse(201, "Appointment created successfully", appointment),
    );
});
