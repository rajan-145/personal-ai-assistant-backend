import Appointment from "../../models/appointment.model.js";

const SLOT_DURATION_MS = 60 * 60 * 1000; // 1 hour

class AppointmentAvailabilityService {
  /*
   * ==================================================
   * GET AVAILABLE SLOTS FOR A SPECIFIC DATE
   * ==================================================
   */

  async getAvailableSlots({ mainUserId, profile, date }) {
    if (!mainUserId || !profile || !date) {
      return [];
    }

    const targetDate = this.normalizeDate(date);

    if (!targetDate) {
      return [];
    }

    /*
     * Get day name.
     */

    const dayName = this.getDayName(targetDate);

    const availability = profile.availability?.[dayName];

    /*
     * No availability configured.
     */

    if (!availability) {
      return [];
    }

    /*
     * Owner marked this day as holiday.
     */

    if (availability.holiday === true) {
      return [];
    }

    const startHour = Number(availability.startTime);
    const endHour = Number(availability.endTime);

    if (
      !Number.isFinite(startHour) ||
      !Number.isFinite(endHour) ||
      startHour >= endHour
    ) {
      return [];
    }

    /*
     * Get existing appointments for this date.
     */

    const existingAppointments = await this.getExistingAppointmentsForDate(
      mainUserId,
      targetDate,
    );

    const slots = [];

    /*
     * Generate 1-hour slots.
     *
     * Example:
     *
     * 09:00 → 10:00
     * 10:00 → 11:00
     * 11:00 → 12:00
     */

    for (let hour = startHour; hour < endHour; hour++) {
      const startDateTime = new Date(targetDate);

      startDateTime.setHours(hour, 0, 0, 0);

      const startTime = startDateTime.getTime();

      const endTime = startTime + SLOT_DURATION_MS;

      /*
       * Don't return slots in the past.
       */

      if (startTime <= Date.now()) {
        continue;
      }

      /*
       * Check appointment overlap.
       */

      const isBooked = this.isSlotBooked({
        startTime,
        endTime,
        existingAppointments,
      });

      if (isBooked) {
        continue;
      }

      slots.push({
        date: this.formatDate(targetDate),

        startTime,

        endTime,

        startDateTime: startDateTime.toISOString(),

        endDateTime: new Date(endTime).toISOString(),
      });
    }

    return slots;
  }

  /*
   * ==================================================
   * GET NEAREST AVAILABLE SLOTS
   * ==================================================
   *
   * Used when client says:
   *
   * "When are you available?"
   * "Suggest some time."
   * "Give me some options."
   *
   * We search from the nearest future date.
   */

  async getAvailableSlotsForRange({
    mainUserId,
    profile,
    startDate = new Date(),
    days = 30,
    slotDuration = 1,
    limit = 3,
  }) {
    if (!mainUserId || !profile) {
      return [];
    }

    const results = [];

    const firstDate = this.normalizeDate(startDate);

    if (!firstDate) {
      return [];
    }

    /*
     * Search nearest dates first.
     *
     * We don't immediately jump to one week later.
     */

    for (let day = 0; day < days; day++) {
      const currentDate = new Date(firstDate);

      currentDate.setDate(firstDate.getDate() + day);

      const slots = await this.getAvailableSlots({
        mainUserId,
        profile,
        date: currentDate,
      });

      /*
       * Add nearest slots first.
       */

      for (const slot of slots) {
        results.push(slot);

        if (results.length >= limit) {
          return results;
        }
      }
    }

    return results;
  }

  /*
   * ==================================================
   * GET EXISTING APPOINTMENTS
   * ==================================================
   */

  async getExistingAppointmentsForDate(mainUserId, date) {
    const startOfDay = this.getStartOfDay(date);

    const endOfDay = this.getEndOfDay(date);

    return Appointment.find({
      mainUserId,

      status: {
        $nin: ["cancelled"],
      },

      startTime: {
        $lt: endOfDay.getTime(),
      },

      endTime: {
        $gt: startOfDay.getTime(),
      },
    })
      .select({
        startTime: 1,
        endTime: 1,
        status: 1,
      })
      .lean();
  }

  /*
   * ==================================================
   * CHECK SLOT OVERLAP
   * ==================================================
   *
   * Existing:
   *
   * 09:00 → 10:00
   *
   * Requested:
   *
   * 09:00 → 10:00
   *
   * Result:
   *
   * BOOKED
   */

  isSlotBooked({ startTime, endTime, existingAppointments = [] }) {
    return existingAppointments.some((appointment) => {
      return startTime < appointment.endTime && endTime > appointment.startTime;
    });
  }

  /*
   * ==================================================
   * NORMALIZE DATE
   * ==================================================
   */

  normalizeDate(date) {
    const result = new Date(date);

    if (Number.isNaN(result.getTime())) {
      return null;
    }

    result.setHours(0, 0, 0, 0);

    return result;
  }

  /*
   * ==================================================
   * DAY NAME
   * ==================================================
   */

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

  /*
   * ==================================================
   * START OF DAY
   * ==================================================
   */

  getStartOfDay(date) {
    const result = new Date(date);

    result.setHours(0, 0, 0, 0);

    return result;
  }

  /*
   * ==================================================
   * END OF DAY
   * ==================================================
   */

  getEndOfDay(date) {
    const result = new Date(date);

    result.setHours(23, 59, 59, 999);

    return result;
  }

  /*
   * ==================================================
   * FORMAT DATE
   * ==================================================
   */

  formatDate(date) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }
}

export default new AppointmentAvailabilityService();
