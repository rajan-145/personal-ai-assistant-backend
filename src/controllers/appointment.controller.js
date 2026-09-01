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

export const getAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.getAppointments(req.user._id);

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Appointments fetched successfully", appointments),
    );
});

export const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.getAppointmentById(
    req.user._id,
    req.params.appointmentId,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Appointment fetched successfully", appointment),
    );
});

export const updateAppointment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.updateAppointment(
    req.user._id,
    req.params.appointmentId,
    req.body,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Appointment updated successfully", appointment),
    );
});

export const deleteAppointment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.deleteAppointment(
    req.user._id,
    req.params.appointmentId,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Appointment deleted successfully", appointment),
    );
});
