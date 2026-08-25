import Appointment from "../../models/appointment.model.js";

class AppointmentAvailabilityService {
  async getAvailableSlots({ mainUserId, profile, date, slotDuration = 1 }) {
    if (!mainUserId || !profile || !date) {
      return [];
    }

    const requestedDate = this.normalizeDate(date);

    if (!requestedDate) {
      return [];
    }

    const dayName = this.getDayName(requestedDate);

    const dayAvailability = profile.availability?.[dayName];

    if (!dayAvailability || dayAvailability.holiday === true) {
      return [];
    }

    const startTime = dayAvailability.startTime;
    const endTime = dayAvailability.endTime;

    if (
      typeof startTime !== "number" ||
      typeof endTime !== "number" ||
      startTime >= endTime
    ) {
      return [];
    }

    const appointments = await this.getAppointmentsForDate({
      mainUserId,
      date: requestedDate,
    });

    const availableSlots = [];

    for (
      let currentTime = startTime;
      currentTime + slotDuration <= endTime;
      currentTime += slotDuration
    ) {
      const slotStart = currentTime;
      const slotEnd = currentTime + slotDuration;

      const isBooked = this.isSlotBooked({
        slotStart,
        slotEnd,
        appointments,
      });

      if (isBooked) {
        continue;
      }

      availableSlots.push({
        date: this.formatDate(requestedDate),
        day: dayName,
        startTime: slotStart,
        endTime: slotEnd,
        displayTime: `${this.formatTime(
          slotStart,
        )} - ${this.formatTime(slotEnd)}`,
      });
    }

    return availableSlots;
  }

  async getAvailableSlotsForRange({
    mainUserId,
    profile,
    startDate = new Date(),
    days = 7,
    slotDuration = 1,
  }) {
    const allSlots = [];

    const baseDate = this.normalizeDate(startDate);

    if (!baseDate) {
      return [];
    }

    for (let i = 0; i < days; i++) {
      const date = new Date(baseDate);

      date.setDate(baseDate.getDate() + i);

      const slots = await this.getAvailableSlots({
        mainUserId,
        profile,
        date,
        slotDuration,
      });

      allSlots.push(...slots);
    }

    return allSlots;
  }

  async getAppointmentsForDate({ mainUserId, date }) {
    const startOfDay = this.getStartOfDay(date);

    const endOfDay = this.getEndOfDay(date);

    return await Appointment.find({
      mainUserId,

      appointmentDate: {
        $gte: startOfDay,
        $lt: endOfDay,
      },

      status: {
        $ne: "cancelled",
      },
    })
      .sort({
        startTime: 1,
      })
      .lean();
  }

  isSlotBooked({ slotStart, slotEnd, appointments }) {
    return appointments.some((appointment) => {
      const appointmentStart = appointment.startTime;

      const appointmentEnd = appointment.endTime;

      return appointmentStart < slotEnd && appointmentEnd > slotStart;
    });
  }

  getDayName(date) {
    const days = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ];

    return days[date.getDay()];
  }

  normalizeDate(date) {
    const result = new Date(date);

    if (Number.isNaN(result.getTime())) {
      return null;
    }

    result.setHours(0, 0, 0, 0);

    return result;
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

  formatDate(date) {
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  formatTime(hour) {
    return `${String(hour).padStart(2, "0")}:00`;
  }
}

export default new AppointmentAvailabilityService();
