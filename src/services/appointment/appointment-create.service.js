import Appointment from "../../models/appointment.model.js";

class AppointmentCreateService {
  async createAppointment({
    mainUserId,
    user,
    appointmentDate,
    startTime,
    endTime,
    name = "AI Consultation",
    notes = "",
  }) {
    if (
      !mainUserId ||
      !user ||
      !appointmentDate ||
      startTime === null ||
      startTime === undefined ||
      endTime === null ||
      endTime === undefined
    ) {
      return {
        success: false,
        reason: "INVALID_APPOINTMENT_DATA",
      };
    }

    /*
     * Final safety check.
     *
     * Never create an appointment if the same
     * slot is already booked.
     */

    const existingAppointment = await Appointment.findOne({
      mainUserId,

      appointmentDate: {
        $gte: this.getStartOfDay(appointmentDate),
        $lt: this.getEndOfDay(appointmentDate),
      },

      status: {
        $ne: "cancelled",
      },

      /*
       * Overlap check.
       *
       * Existing:
       * 09 - 10
       *
       * Requested:
       * 09 - 10
       *
       * => conflict
       */
      startTime: {
        $lt: endTime,
      },

      endTime: {
        $gt: startTime,
      },
    }).lean();

    if (existingAppointment) {
      return {
        success: false,
        reason: "SLOT_NO_LONGER_AVAILABLE",
      };
    }

    /*
     * Create appointment.
     */

    const appointment = await Appointment.create({
      mainUserId,

      name,

      clientName: user.name || "Client",

      email: user.email || "",

      phoneNumber: user.phoneNumber || "",

      appointmentDate: this.getStartOfDay(appointmentDate),

      startTime,

      endTime,

      status: "confirmed",

      notes,
    });

    return {
      success: true,
      appointment,
    };
  }

  getStartOfDay(date) {
    const result = new Date(date);

    result.setHours(0, 0, 0, 0);

    return result;
  }

  getEndOfDay(date) {
    const result = new Date(date);

    result.setHours(23, 59, 59, 999);

    return result;
  }
}

export default new AppointmentCreateService();
