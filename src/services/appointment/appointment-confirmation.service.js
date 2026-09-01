import { CHAT_DIRECTION } from "../../constants/chat.constants.js";

class AppointmentConfirmationService {
  isConfirmation({ message = "", conversationHistory = [] }) {
    const text = message.trim().toLowerCase();

    if (!text) {
      return false;
    }

    const confirmationKeywords = [
      // English explicit confirmations
      "yes",
      "yes please",
      "yes book it",
      "yes, book it",
      "yes do it",
      "yes confirm",
      "yes confirm it",
      "book it",
      "please book it",
      "please book",
      "book this",
      "book this time",
      "book this slot",
      "book that slot",
      "book the slot",
      "go ahead",
      "go ahead and book it",
      "go for it",
      "confirm",
      "confirm it",
      "please confirm",
      "confirm please",
      "schedule it",
      "please schedule it",
      "that works",
      "that works for me",
      "this works",
      "this time works",
      "that time works",
      "this slot works",
      "that slot works",
      "sounds good",
      "sounds great",
      "perfect",
      "done",
      "lock it",
      "proceed",
      "please proceed",
      "sure",
      "sure thing",
      "sure please",
      "why not",
      "definitely",
      "absolutely",
      "ok",
      "okay",
      "ok book it",
      "okay book it",
      "ok please",
      "okay please",
      "let's do it",
      "let's do this",

      // Hindi / Hinglish confirmations
      "haan",
      "ha",
      "haanji",
      "hanji",
      "haa",
      "hnn",
      "han",
      "haanjii",
      "haan book kardo",
      "haan book kar do",
      "book kar do",
      "book kardo",
      "book kar dijiye",
      "book karo",
      "book karlo",
      "kar do",
      "kardo",
      "kar dijiye",
      "kardijiye",
      "theek hai",
      "thik hai",
      "sahi hai",
      "chalega",
      "done hai",
      "confirm kar do",
      "confirm kardo",
      "confirm kar dijiye",
      "pehle wala",
      "pehla wala",
      "dusra wala",
      "first one",
      "second one",
    ];

    // Check exact or substring match
    const matchedKeyword = confirmationKeywords.some((pattern) => {
      if (text === pattern) return true;
      // Word boundary regex for short words like "yes", "ha", "ok" to avoid accidental substring matches
      const regex = new RegExp(`\\b${pattern}\\b`, "i");
      return regex.test(text);
    });

    if (!matchedKeyword) {
      return false;
    }

    /*
     * Confirmation is valid only if the
     * previous AI message was related
     * to booking/confirmation/slots.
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
      "appitment",
      "slot",
      "slots",
      "available",
      "availability",
      "would you like me",
      "which works",
      "works best for you",
      "option",
    ];

    return bookingContextKeywords.some((keyword) =>
      assistantText.includes(keyword),
    );
  }

  getLastAssistantMessage(conversationHistory = []) {
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];

      if (conversation.direction === CHAT_DIRECTION.OUTGOING) {
        return conversation.message || "";
      }
    }

    return null;
  }
}

export default new AppointmentConfirmationService();
