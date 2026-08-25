import { CHAT_DIRECTION } from "../../constants/chat.constants.js";

class AppointmentConfirmationService {
  isConfirmation({ message = "", conversationHistory = [] }) {
    const text = message.trim().toLowerCase();

    if (!text) {
      return false;
    }

    const confirmationPatterns = [
      "yes",
      "yes book it",
      "yes, book it",
      "book it",
      "please book it",
      "go ahead",
      "go ahead and book it",
      "confirm",
      "confirm it",
      "please confirm",
      "schedule it",
      "please schedule it",
      "book this",
      "book this time",
      "that works",
      "that works for me",
      "this works",
      "this time works",
      "sounds good",
      "perfect",
    ];

    const matched = confirmationPatterns.some(
      (pattern) => text === pattern || text.includes(pattern),
    );

    if (!matched) {
      return false;
    }

    /*
     * Confirmation is valid only if the
     * previous AI message was related
     * to booking/confirmation.
     */

    const lastAssistantMessage =
      this.getLastAssistantMessage(conversationHistory);

    if (!lastAssistantMessage) {
      return false;
    }

    const assistantText = lastAssistantMessage.toLowerCase();

    const bookingContextKeywords = [
      "book",
      "booking",
      "schedule",
      "confirm",
      "appointment",
      "slot",
      "would you like me",
    ];

    return bookingContextKeywords.some((keyword) =>
      assistantText.includes(keyword),
    );
  }

  getLastAssistantMessage(conversationHistory = []) {
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];

      if (conversation.direction === CHAT_DIRECTION.OUTGOING) {
        return conversation.message;
      }
    }

    return null;
  }
}

export default new AppointmentConfirmationService();
