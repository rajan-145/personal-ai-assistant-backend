import Appointment from "../../models/appointment.model.js";

const ONE_HOUR_MS = 60 * 60 * 1000;

class AppointmentCreateService {
  /*
   * ==================================================
   * CREATE APPOINTMENT
   * ==================================================
   *
   * startTime = Unix timestamp in milliseconds
   *
   * endTime is ALWAYS calculated as:
   *
   * startTime + 1 hour
   *
   * The client/AI does not control endTime.
   */

  async createAppointment({
    mainUserId,
    user,
    startTime,
    name = "AI Consultation",
    notes = "",
  }) {
    try {
      /*
       * ================================================
       * VALIDATE BASIC DATA
       * ================================================
       */

      if (!mainUserId || !user || startTime === null || startTime === undefined) {
        return {
          success: false,
          reason: "INVALID_APPOINTMENT_DATA",
        };
      }

      const normalizedStartTime = Number(startTime);

      if (!Number.isFinite(normalizedStartTime)) {
        return {
          success: false,
          reason: "INVALID_START_TIME",
        };
      }

      /*
       * ================================================
       * CALCULATE END TIME
       * ================================================
       *
       * Every appointment is exactly 1 hour.
       */

      const normalizedEndTime = normalizedStartTime + ONE_HOUR_MS;

      /*
       * ================================================
       * PREVENT PAST APPOINTMENT
       * ================================================
       */

      if (normalizedStartTime <= Date.now()) {
        return {
          success: false,
          reason: "APPOINTMENT_TIME_IN_PAST",
        };
      }

      /*
       * ================================================
       * FINAL DOUBLE-BOOKING CHECK
       * ================================================
       */

      const existingAppointment = await Appointment.findOne({
        mainUserId,

        status: {
          $nin: ["cancelled"],
        },

        startTime: {
          $lt: normalizedEndTime,
        },

        endTime: {
          $gt: normalizedStartTime,
        },
      }).lean();

      if (existingAppointment) {
        return {
          success: false,
          reason: "SLOT_NO_LONGER_AVAILABLE",
        };
      }

      /*
       * ================================================
       * CREATE APPOINTMENT
       * ================================================
       */

      const appointment = await Appointment.create({
        mainUserId,

        name,

        clientName: user.name || "Client",

        email: user.email || "",

        phoneNumber: user.phoneNumber || "",

        appointmentDate: new Date(normalizedStartTime),

        startTime: normalizedStartTime,

        endTime: normalizedEndTime,

        status: "confirmed",

        notes,
      });

      /*
       * ================================================
       * RETURN SUCCESS
       * ================================================
       */

      return {
        success: true,

        appointment,
      };
    } catch (error) {
      console.error("createAppointment error ===>", error);
      return {
        success: false,
        reason: error.message || "APPOINTMENT_CREATION_FAILED",
      };
    }
  }
}

export default new AppointmentCreateService();
