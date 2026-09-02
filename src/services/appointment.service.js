import Appointment from "../models/appointment.model.js";
import ApiError from "../utils/ApiError.js";

class AppointmentService {
  async createAppointment(mainUserId, data) {
    const {
      name = "AI Consultation",
      clientName,
      email,
      phoneNumber,
      startTime,
      endTime,
      notes,
    } = data;

    if (!startTime) {
      throw new ApiError(400, "Start time is required");
    }

    const normalizedStartTime = Number(startTime);
    const normalizedEndTime = endTime ? Number(endTime) : normalizedStartTime + 60 * 60 * 1000;

    const appointment = await Appointment.create({
      mainUserId,
      name,
      clientName: clientName || "Client",
      email: email || "",
      phoneNumber: phoneNumber || "",
      appointmentDate: new Date(normalizedStartTime),
      startTime: normalizedStartTime,
      endTime: normalizedEndTime,
      notes: notes || "",
      status: "confirmed",
    });

    return appointment;
  }

  async getAppointments(mainUserId) {
    return Appointment.find({ mainUserId }).sort({ startTime: 1 }).lean();
  }

  async getAppointmentById(mainUserId, appointmentId) {
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      mainUserId,
    }).lean();

    if (!appointment) {
      throw new ApiError(404, "Appointment not found");
    }

    return appointment;
  }

  async updateAppointment(mainUserId, appointmentId, updateData) {
    const appointment = await Appointment.findOneAndUpdate(
      { _id: appointmentId, mainUserId },
      { $set: updateData },
      { returnDocument: "after", runValidators: true },
    );

    if (!appointment) {
      throw new ApiError(404, "Appointment not found");
    }

    return appointment;
  }

  async deleteAppointment(mainUserId, appointmentId) {
    const appointment = await Appointment.findOneAndDelete({
      _id: appointmentId,
      mainUserId,
    });

    if (!appointment) {
      throw new ApiError(404, "Appointment not found");
    }

    return appointment;
  }
}

export default new AppointmentService();
