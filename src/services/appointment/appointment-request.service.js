import { CHAT_DIRECTION } from "../../constants/chat.constants.js";

class AppointmentRequestService {
  /*
   * ==================================================
   * DETECT APPOINTMENT CONTEXT
   * ==================================================
   */

  detectContext({ message = "", conversationHistory = [] }) {
    const text = message.trim().toLowerCase();

    if (!text) {
      return {
        appointment: false,
      };
    }

    const appointmentKeywords = [
      "appointment",
      "meeting",
      "meet",
      "call",
      "schedule",
      "book",
      "booking",
      "available",
      "availability",
      "connect",
      "talk with",
      "talk to",
      "speak with",
      "speak to",
      "consultation",
      "slot",
      "time",
    ];

    const hasAppointmentKeyword = appointmentKeywords.some((keyword) =>
      text.includes(keyword),
    );

    /*
     * A confirmation message such as:
     *
     * "yes"
     * "yes book it"
     * "confirm"
     *
     * may not contain an appointment keyword.
     *
     * Therefore check the previous AI message.
     */

    const lastAssistantMessage =
      this.getLastAssistantMessage(conversationHistory);

    const previousMessageIsAppointmentRelated = lastAssistantMessage
      ? this.isAppointmentRelatedMessage(lastAssistantMessage)
      : false;

    return {
      appointment: hasAppointmentKeyword || previousMessageIsAppointmentRelated,
    };
  }

  /*
   * ==================================================
   * EXTRACT APPOINTMENT REQUEST
   * ==================================================
   *
   * Returns:
   *
   * {
   *   startTime: timestamp
   * }
   *
   * startTime is Unix timestamp in milliseconds.
   *
   * endTime is NOT required here.
   * AppointmentCreateService calculates:
   *
   * endTime = startTime + 1 hour
   */

  extractRequest({ message = "", conversationHistory = [] }) {
    const text = message.trim();

    if (!text) {
      return null;
    }

    /*
     * First try the current message.
     */

    let startTime = this.extractDateTime(text);

    /*
     * If current message does not contain a
     * complete date/time, try conversation history.
     *
     * This is useful for:
     *
     * AI:
     * "September 1 at 9 AM is available.
     *  Would you like me to book it?"
     *
     * User:
     * "Yes, book it"
     */

    if (startTime === null || startTime === undefined) {
      startTime = this.extractDateTimeFromHistory(conversationHistory);
    }

    if (startTime === null || startTime === undefined) {
      return {
        startTime: null,
      };
    }

    return {
      startTime,
    };
  }

  /*
   * ==================================================
   * EXTRACT DATE + TIME FROM MESSAGE
   * ==================================================
   */

  extractDateTime(message) {
    const text = message.trim();

    /*
     * --------------------------------------------------
     * ISO DATE + TIME
     * --------------------------------------------------
     *
     * 2026-08-27 09:00
     * 2026-08-27T09:00
     * 2026-08-27 09:00 AM
     */

    const isoMatch = text.match(
      /(\d{4})-(\d{1,2})-(\d{1,2})[T\s]+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i,
    );

    if (isoMatch) {
      const year = Number(isoMatch[1]);

      const month = Number(isoMatch[2]) - 1;

      const day = Number(isoMatch[3]);

      let hour = Number(isoMatch[4]);

      const minute = Number(isoMatch[5] || 0);

      const meridiem = isoMatch[6]?.toLowerCase();

      hour = this.convertTo24Hour(hour, meridiem);

      return this.createTimestamp({
        year,
        month,
        day,
        hour,
        minute,
      });
    }

    /*
     * --------------------------------------------------
     * MONTH NAME + DATE + TIME
     * --------------------------------------------------
     *
     * August 25, 2026, at 9:00 AM
     * September 1, 2026 at 9 AM
     * August 25 2026 9 AM
     */

    const monthNameMatch = text.match(
      /(?:on\s+)?(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?(?:\s*,?\s*(?:at|@)\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i,
    );

    if (monthNameMatch) {
      const month = this.getMonthIndex(monthNameMatch[1]);

      const day = Number(monthNameMatch[2]);

      const year = Number(monthNameMatch[3] || new Date().getFullYear());

      let hour = Number(monthNameMatch[4]);

      const minute = Number(monthNameMatch[5] || 0);

      const meridiem = monthNameMatch[6]?.toLowerCase();

      hour = this.convertTo24Hour(hour, meridiem);

      return this.createTimestamp({
        year,
        month,
        day,
        hour,
        minute,
      });
    }

    /*
     * --------------------------------------------------
     * TODAY / TOMORROW / WEEKDAY + TIME
     * --------------------------------------------------
     *
     * today at 9 AM
     * tomorrow at 10 AM
     * Sunday at 9 AM
     * Monday 11 AM
     */

    const dayTimeMatch = text.match(
      /\b(today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b(?:\s+(?:at|@))?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i,
    );

    if (dayTimeMatch) {
      const dayReference = dayTimeMatch[1].toLowerCase();

      let hour = Number(dayTimeMatch[2]);

      const minute = Number(dayTimeMatch[3] || 0);

      const meridiem = dayTimeMatch[4]?.toLowerCase();

      hour = this.convertTo24Hour(hour, meridiem);

      const targetDate = this.resolveDayReference(dayReference);

      if (!targetDate) {
        return null;
      }

      return this.createTimestamp({
        year: targetDate.getFullYear(),
        month: targetDate.getMonth(),
        day: targetDate.getDate(),
        hour,
        minute,
      });
    }

    /*
     * --------------------------------------------------
     * TIME ONLY
     * --------------------------------------------------
     *
     * "9 AM"
     * "10:00 AM"
     *
     * We do NOT guess the date.
     *
     * Date must come from the conversation or
     * appointment request.
     */

    const timeOnlyMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);

    if (timeOnlyMatch) {
      return null;
    }

    return null;
  }

  /*
   * ==================================================
   * EXTRACT DATE/TIME FROM CONVERSATION HISTORY
   * ==================================================
   */

  extractDateTimeFromHistory(conversationHistory = []) {
    /*
     * Search newest assistant messages first.
     */

    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];

      if (conversation.direction !== CHAT_DIRECTION.OUTGOING) {
        continue;
      }

      const message = conversation.message || "";

      const timestamp = this.extractDateTime(message);

      if (timestamp !== null && timestamp !== undefined) {
        return timestamp;
      }
    }

    return null;
  }

  /*
   * ==================================================
   * APPOINTMENT RELATED MESSAGE
   * ==================================================
   */

  isAppointmentRelatedMessage(message = "") {
    const text = message.toLowerCase();

    const keywords = [
      "appointment",
      "meeting",
      "call",
      "schedule",
      "book",
      "booking",
      "available",
      "availability",
      "slot",
      "would you like me to book",
      "which time works",
      "what time works",
    ];

    return keywords.some((keyword) => text.includes(keyword));
  }

  /*
   * ==================================================
   * LAST ASSISTANT MESSAGE
   * ==================================================
   */

  getLastAssistantMessage(conversationHistory = []) {
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];

      if (conversation.direction === CHAT_DIRECTION.OUTGOING) {
        return conversation.message || "";
      }
    }

    return null;
  }

  /*
   * ==================================================
   * RESOLVE DAY REFERENCE
   * ==================================================
   */

  resolveDayReference(reference) {
    const now = new Date();

    /*
     * TODAY
     */

    if (reference === "today") {
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    /*
     * TOMORROW
     */

    if (reference === "tomorrow") {
      const tomorrow = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );

      tomorrow.setDate(tomorrow.getDate() + 1);

      return tomorrow;
    }

    /*
     * WEEKDAY
     */

    const weekdays = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6,
    };

    if (weekdays[reference] === undefined) {
      return null;
    }

    const currentDay = now.getDay();

    const targetDay = weekdays[reference];

    let daysUntil = targetDay - currentDay;

    /*
     * If the weekday has already passed,
     * use the next occurrence.
     */

    if (daysUntil < 0) {
      daysUntil += 7;
    }

    const result = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    result.setDate(result.getDate() + daysUntil);

    return result;
  }

  /*
   * ==================================================
   * CREATE TIMESTAMP
   * ==================================================
   */

  createTimestamp({ year, month, day, hour, minute = 0 }) {
    /*
     * Validate hour.
     */

    if (hour < 0 || hour > 23) {
      return null;
    }

    /*
     * Validate minute.
     */

    if (minute < 0 || minute > 59) {
      return null;
    }

    const date = new Date(year, month, day, hour, minute, 0, 0);

    /*
     * Prevent JavaScript from silently
     * converting invalid dates.
     */

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date.getTime();
  }

  /*
   * ==================================================
   * CONVERT AM / PM TO 24 HOUR
   * ==================================================
   */

  convertTo24Hour(hour, meridiem) {
    if (!meridiem) {
      return hour;
    }

    /*
     * 12 AM → 00
     */

    if (meridiem === "am" && hour === 12) {
      return 0;
    }

    /*
     * 12 PM remains 12.
     */

    if (meridiem === "pm" && hour !== 12) {
      return hour + 12;
    }

    return hour;
  }

  /*
   * ==================================================
   * GET MONTH INDEX
   * ==================================================
   */

  getMonthIndex(monthName) {
    const months = {
      january: 0,
      february: 1,
      march: 2,
      april: 3,
      may: 4,
      june: 5,
      july: 6,
      august: 7,
      september: 8,
      october: 9,
      november: 10,
      december: 11,
    };

    return months[monthName.toLowerCase()];
  }
}

export default new AppointmentRequestService();
