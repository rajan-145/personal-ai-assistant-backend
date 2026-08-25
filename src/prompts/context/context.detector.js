const detectContext = ({ message = "", conversationHistory = [] }) => {
  const text = message.toLowerCase();

  const appointmentKeywords = [
    "appointment",
    "meeting",
    "schedule",
    "scheduled",
    "book",
    "booking",
    "connect",
    "call",
    "meet",
    "available",
    "availability",
  ];

  const businessKeywords = [
    "project",
    "business",
    "service",
    "development",
    "website",
    "application",
    "crm",
    "software",
    "ai",
    "automation",
    "requirement",
    "solution",
  ];

  const appointment = appointmentKeywords.some((keyword) =>
    text.includes(keyword),
  );

  const business = businessKeywords.some((keyword) => text.includes(keyword));

  /*
   * If the current message itself does not
   * contain an appointment keyword, check
   * recent conversation context.
   *
   * Example:
   *
   * AI:
   * What day works for you?
   *
   * User:
   * Sunday at 9 AM.
   *
   * Current message doesn't contain
   * "appointment", but conversation is
   * still appointment-related.
   */

  let appointmentContext = appointment;

  if (!appointmentContext && conversationHistory.length > 0) {
    const recentMessages = conversationHistory.slice(-6);

    appointmentContext = recentMessages.some((conversation) => {
      const previousMessage = conversation.message?.toLowerCase() || "";

      return appointmentKeywords.some((keyword) =>
        previousMessage.includes(keyword),
      );
    });
  }

  return {
    business,
    appointment: appointmentContext,
  };
};

export default detectContext;
