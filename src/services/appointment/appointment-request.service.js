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
      "appitment",
      "appoinment",
      "apointment",
      "appoint",
      "meeting",
      "meet",
      "call",
      "schedule",
      "scheduled",
      "scheduling",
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
      "consult",
      "slot",
      "slots",
      "time",
      "timing",
      "timings",
      "samay",
      "milna",
      "mulaqat",
      "baat",
      "interview",
      "session",
    ];

    const hasAppointmentKeyword = appointmentKeywords.some((keyword) =>
      text.includes(keyword),
    );

    /*
     * Check if previous conversation was appointment-related.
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
    if (!message || typeof message !== "string") {
      return null;
    }

    const text = message.trim();

    /*
     * --------------------------------------------------
     * 1. ISO DATE + TIME
     * --------------------------------------------------
     * 2026-08-30 09:00, 2026-08-30T09:00, 2026-08-30 09:00 AM
     */
    const isoMatch = text.match(
      /(\d{4})-(\d{1,2})-(\d{1,2})[T\s]+(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i,
    );

    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]) - 1;
      const day = Number(isoMatch[3]);
      let hour = Number(isoMatch[4]);
      const minute = Number(isoMatch[5] || 0);
      const meridiem = this.cleanMeridiem(isoMatch[6]);
      hour = this.convertTo24Hour(hour, meridiem);

      return this.createTimestamp({ year, month, day, hour, minute });
    }

    /*
     * --------------------------------------------------
     * 2. MONTH NAME + DAY + (YEAR) + TIME
     * --------------------------------------------------
     * August 30, 2026 at 9:00 AM
     * August 30th, 9 AM
     * Aug 30 from 10:00 AM
     * August 30 between 2 PM and 3 PM
     */
    const monthFirstMatch = text.match(
      /(?:on\s+)?(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?(?:\s*,?\s*(?:at|@|from|between)\s*)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i,
    );

    if (monthFirstMatch) {
      const month = this.getMonthIndex(monthFirstMatch[1]);
      const day = Number(monthFirstMatch[2]);
      const year = Number(monthFirstMatch[3] || new Date().getFullYear());
      let hour = Number(monthFirstMatch[4]);
      const minute = Number(monthFirstMatch[5] || 0);
      const meridiem = this.cleanMeridiem(monthFirstMatch[6]);
      hour = this.convertTo24Hour(hour, meridiem);

      if (month !== null && !Number.isNaN(day) && !Number.isNaN(hour)) {
        return this.createTimestamp({ year, month, day, hour, minute });
      }
    }

    /*
     * --------------------------------------------------
     * 3. DAY + MONTH NAME + (YEAR) + TIME
     * --------------------------------------------------
     * 30 August 2026 at 9:00 AM
     * 30th August 9 AM
     * 30 Aug 10:00 AM
     * 30th of August at 10 AM
     */
    const dayFirstMatch = text.match(
      /(\d{1,2})(?:st|nd|rd|th)?(?:\s+of)?\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)(?:,?\s*(\d{4}))?(?:\s*,?\s*(?:at|@|from|between)\s*)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i,
    );

    if (dayFirstMatch) {
      const day = Number(dayFirstMatch[1]);
      const month = this.getMonthIndex(dayFirstMatch[2]);
      const year = Number(dayFirstMatch[3] || new Date().getFullYear());
      let hour = Number(dayFirstMatch[4]);
      const minute = Number(dayFirstMatch[5] || 0);
      const meridiem = this.cleanMeridiem(dayFirstMatch[6]);
      hour = this.convertTo24Hour(hour, meridiem);

      if (month !== null && !Number.isNaN(day) && !Number.isNaN(hour)) {
        return this.createTimestamp({ year, month, day, hour, minute });
      }
    }

    /*
     * --------------------------------------------------
     * 4. TIME + ON + DATE / DAY
     * --------------------------------------------------
     * 9:00 AM on August 30
     * 10 AM on 30th August
     * 10:00 AM, August 30
     * 2 PM on Sunday
     */
    const timeFirstDateMatch = text.match(
      /(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)\s*(?:on|,)?\s*(?:the\s+)?(?:(\d{1,2})(?:st|nd|rd|th)?\s+)?(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec|today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday|aaj|kal|parso|somwar|mangalwar|budhwar|guruwar|veervar|shukrawar|shaniwar|ravivar|itwar)(?:\s+(\d{1,2})(?:st|nd|rd|th)?)?(?:,?\s*(\d{4}))?/i,
    );

    if (timeFirstDateMatch) {
      let hour = Number(timeFirstDateMatch[1]);
      const minute = Number(timeFirstDateMatch[2] || 0);
      const meridiem = this.cleanMeridiem(timeFirstDateMatch[3]);
      hour = this.convertTo24Hour(hour, meridiem);

      const dayPre = timeFirstDateMatch[4] ? Number(timeFirstDateMatch[4]) : null;
      const refOrMonth = timeFirstDateMatch[5]?.toLowerCase();
      const dayPost = timeFirstDateMatch[6] ? Number(timeFirstDateMatch[6]) : null;
      const year = Number(timeFirstDateMatch[7] || new Date().getFullYear());

      const monthIndex = this.getMonthIndex(refOrMonth);
      if (monthIndex !== null) {
        const day = dayPre || dayPost || 1;
        return this.createTimestamp({ year, month: monthIndex, day, hour, minute });
      }

      const targetDate = this.resolveDayReference(refOrMonth);
      if (targetDate) {
        return this.createTimestamp({
          year: targetDate.getFullYear(),
          month: targetDate.getMonth(),
          day: targetDate.getDate(),
          hour,
          minute,
        });
      }
    }

    /*
     * --------------------------------------------------
     * 5. HINDI / HINGLISH RELATIVE DAY + TIME (BAJE)
     * --------------------------------------------------
     * kal subah 10 baje
     * aaj shaam 4 baje
     * parso 2 baje dopahar
     * kal 11 baje
     * subah 9 baje kal
     */
    const hindiDayTimeMatch = text.match(
      /\b(aaj|kal|parso|somwar|mangalwar|budhwar|guruwar|veervar|shukrawar|shaniwar|ravivar|itwar|today|tomorrow)\b.*?(?:(subah|dopahar|shaam|raat)\s+)?(\d{1,2})(?::(\d{2}))?\s*(?:baje|am|pm)?(?:\s*(subah|dopahar|shaam|raat|am|pm))?/i,
    );

    if (hindiDayTimeMatch && (text.includes("baje") || hindiDayTimeMatch[2] || hindiDayTimeMatch[5])) {
      const dayRef = hindiDayTimeMatch[1].toLowerCase();
      const timeModifier = (hindiDayTimeMatch[2] || hindiDayTimeMatch[5] || "").toLowerCase();
      let hour = Number(hindiDayTimeMatch[3]);
      const minute = Number(hindiDayTimeMatch[4] || 0);

      if (timeModifier === "shaam" || timeModifier === "raat" || timeModifier === "pm") {
        if (hour < 12) hour += 12;
      } else if (timeModifier === "dopahar") {
        if (hour >= 1 && hour <= 5) hour += 12;
      } else if (timeModifier === "subah" || timeModifier === "am") {
        if (hour === 12) hour = 0;
      }

      const targetDate = this.resolveDayReference(dayRef);
      if (targetDate) {
        return this.createTimestamp({
          year: targetDate.getFullYear(),
          month: targetDate.getMonth(),
          day: targetDate.getDate(),
          hour,
          minute,
        });
      }
    }

    /*
     * --------------------------------------------------
     * 6. TODAY / TOMORROW / WEEKDAY + TIME
     * --------------------------------------------------
     * today at 9 AM, tomorrow 10:00 AM, Sunday at 10 AM, Monday 11am
     */
    const dayTimeMatch = text.match(
      /\b(today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday|aaj|kal|parso|somwar|mangalwar|budhwar|guruwar|veervar|shukrawar|shaniwar|ravivar|itwar)\b(?:\s+(?:at|@|from|between))?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i,
    );

    if (dayTimeMatch) {
      const dayReference = dayTimeMatch[1].toLowerCase();
      let hour = Number(dayTimeMatch[2]);
      const minute = Number(dayTimeMatch[3] || 0);
      const meridiem = this.cleanMeridiem(dayTimeMatch[4]);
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

    return null;
  }

  /*
   * ==================================================
   * EXTRACT DATE/TIME FROM CONVERSATION HISTORY
   * ==================================================
   */

  extractDateTimeFromHistory(conversationHistory = []) {
    /*
     * Search newest messages first.
     */
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];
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
      "appitment",
      "appoinment",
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
      "confirm",
      "milna",
      "mulaqat",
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
    if (!reference) return null;
    const ref = reference.toLowerCase();
    const now = new Date();

    /*
     * TODAY / AAJ
     */
    if (ref === "today" || ref === "aaj") {
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    /*
     * TOMORROW / KAL
     */
    if (ref === "tomorrow" || ref === "kal") {
      const tomorrow = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow;
    }

    /*
     * PARSO (Day after tomorrow)
     */
    if (ref === "parso") {
      const parso = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      parso.setDate(parso.getDate() + 2);
      return parso;
    }

    /*
     * WEEKDAYS
     */
    const weekdays = {
      sunday: 0,
      ravivar: 0,
      itwar: 0,
      monday: 1,
      somwar: 1,
      tuesday: 2,
      mangalwar: 2,
      wednesday: 3,
      budhwar: 3,
      thursday: 4,
      guruwar: 4,
      veervar: 4,
      friday: 5,
      shukrawar: 5,
      saturday: 6,
      shaniwar: 6,
    };

    if (weekdays[ref] === undefined) {
      return null;
    }

    const currentDay = now.getDay();
    const targetDay = weekdays[ref];
    let daysUntil = targetDay - currentDay;

    /*
     * If the weekday has already passed today,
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
    if (hour < 0 || hour > 23) {
      return null;
    }

    if (minute < 0 || minute > 59) {
      return null;
    }

    const date = new Date(year, month, day, hour, minute, 0, 0);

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
   * CLEAN MERIDIEM
   * ==================================================
   */

  cleanMeridiem(meridiem) {
    if (!meridiem) return null;
    const clean = meridiem.toLowerCase().replace(/\./g, "").trim();
    if (clean === "am" || clean === "pm") return clean;
    return null;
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

    if (meridiem === "am" && hour === 12) {
      return 0;
    }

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
    if (!monthName) return null;
    const months = {
      january: 0,
      jan: 0,
      february: 1,
      feb: 1,
      march: 2,
      mar: 2,
      april: 3,
      apr: 3,
      may: 4,
      june: 5,
      jun: 5,
      july: 6,
      jul: 6,
      august: 7,
      aug: 7,
      september: 8,
      sep: 8,
      sept: 8,
      october: 9,
      oct: 9,
      november: 10,
      nov: 10,
      december: 11,
      dec: 11,
    };

    const index = months[monthName.toLowerCase()];
    return index !== undefined ? index : null;
  }
}

export default new AppointmentRequestService();
