class AppointmentRequestService {
  extractRequest({ message = "", conversationHistory = [] }) {
    const text = message.trim();

    if (!text) {
      return {
        hasDate: false,
        hasTime: false,
        date: null,
        startTime: null,
        endTime: null,
      };
    }

    const date = this.extractDate({
      text,
      conversationHistory,
    });

    const time = this.extractTime(text);

    return {
      hasDate: Boolean(date),
      hasTime: time !== null,

      date,

      startTime: time?.startTime ?? null,

      endTime: time?.endTime ?? null,
    };
  }

  extractDate({ text, conversationHistory = [] }) {
    const lowerText = text.toLowerCase();

    if (lowerText.includes("today")) {
      return this.startOfDay(new Date());
    }

    if (lowerText.includes("tomorrow")) {
      const tomorrow = new Date();

      tomorrow.setDate(tomorrow.getDate() + 1);

      return this.startOfDay(tomorrow);
    }

    const weekdayDate = this.extractWeekday(lowerText);

    if (weekdayDate) {
      return weekdayDate;
    }

    const explicitDate = this.extractExplicitDate(text);

    if (explicitDate) {
      return explicitDate;
    }

    return this.extractDateFromHistory(conversationHistory);
  }

  extractWeekday(text) {
    const weekdays = {
      sunday: 0,
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6,
    };

    let requestedDay = null;

    for (const day of Object.keys(weekdays)) {
      if (text.includes(day)) {
        requestedDay = weekdays[day];

        break;
      }
    }

    if (requestedDay === null) {
      return null;
    }

    const today = new Date();

    const currentDay = today.getDay();

    let difference = requestedDay - currentDay;

    if (difference <= 0) {
      difference += 7;
    }

    const result = new Date(today);

    result.setDate(today.getDate() + difference);

    return this.startOfDay(result);
  }

  extractExplicitDate(text) {
    const numericMatch = text.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/);

    if (numericMatch) {
      const day = Number(numericMatch[1]);

      const month = Number(numericMatch[2]) - 1;

      const year = Number(numericMatch[3]);

      return this.createDate(year, month, day);
    }

    const monthNames =
      "january|february|march|april|may|june|july|august|september|october|november|december";

    const monthMatch = text.match(
      new RegExp(`\\b(\\d{1,2})\\s+(${monthNames})(?:\\s+(\\d{4}))?\\b`, "i"),
    );

    if (!monthMatch) {
      return null;
    }

    const day = Number(monthMatch[1]);

    const month = this.getMonthNumber(monthMatch[2]);

    let year = monthMatch[3] ? Number(monthMatch[3]) : new Date().getFullYear();

    let result = this.createDate(year, month, day);

    if (!monthMatch[3] && result < this.startOfDay(new Date())) {
      year += 1;

      result = this.createDate(year, month, day);
    }

    return result;
  }

  extractTime(text) {
    const twelveHourMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);

    if (twelveHourMatch) {
      let hour = Number(twelveHourMatch[1]);

      const minute = Number(twelveHourMatch[2] || 0);

      const period = twelveHourMatch[3].toLowerCase();

      if (hour < 1 || hour > 12) {
        return null;
      }

      if (period === "am") {
        if (hour === 12) {
          hour = 0;
        }
      } else {
        if (hour !== 12) {
          hour += 12;
        }
      }

      /*
       * Current availability system is
       * hour-based, so minutes other than
       * 00 are not supported yet.
       */
      if (minute !== 0) {
        return null;
      }

      return {
        startTime: hour,
        endTime: hour + 1,
      };
    }

    const twentyFourHourMatch = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);

    if (twentyFourHourMatch) {
      const hour = Number(twentyFourHourMatch[1]);

      const minute = Number(twentyFourHourMatch[2]);

      if (minute !== 0) {
        return null;
      }

      return {
        startTime: hour,
        endTime: hour + 1,
      };
    }

    return null;
  }

  extractDateFromHistory(conversationHistory) {
    if (!conversationHistory.length) {
      return null;
    }

    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];

      if (!conversation.message) {
        continue;
      }

      const date = this.extractExplicitDate(conversation.message);

      if (date) {
        return date;
      }

      const weekdayDate = this.extractWeekday(
        conversation.message.toLowerCase(),
      );

      if (weekdayDate) {
        return weekdayDate;
      }
    }

    return null;
  }

  createDate(year, month, day) {
    const date = new Date(year, month, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month ||
      date.getDate() !== day
    ) {
      return null;
    }

    return this.startOfDay(date);
  }

  getMonthNumber(month) {
    const months = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ];

    return months.indexOf(month.toLowerCase());
  }

  startOfDay(date) {
    const result = new Date(date);

    result.setHours(0, 0, 0, 0);

    return result;
  }
}

export default new AppointmentRequestService();
