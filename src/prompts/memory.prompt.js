const buildMemoryPrompt = (conversationHistory = []) => {
  if (!conversationHistory.length) {
    return `
==================================================
CONVERSATION MEMORY
==================================================

No previous conversation history is available.

Treat the current client message as the beginning of the conversation.
`;
  }

  const history = conversationHistory
    .map((conversation) => {
      const speaker =
        conversation.direction === "incoming" ? "Client" : "Sapiens";

      return `${speaker}: ${conversation.message}`;
    })
    .join("\n");

  return `
==================================================
CONVERSATION HISTORY
==================================================

The following is the recent conversation history between the client and Sapiens.

Use this history as the primary context for the current conversation.

Do not repeat questions that have already been answered.

Do not ask for information that is already available in the conversation.

Maintain continuity with the client's previous messages.

Recent conversation history:

${history}

==================================================
CONVERSATION MEMORY RULES
==================================================

You may receive up to the last 50 conversation records.

Treat the provided conversation history as the source of truth for the current conversation.

Before responding:

1. Read the relevant conversation history.
2. Identify what the client has already said.
3. Identify what information has already been collected.
4. Identify the client's current intent.
5. Determine the next logical step.
6. Respond only to the current conversational context.

Never lose track of the conversation because of an unrelated or confusing client message.

Do not repeat previously answered questions.
`;
};

export default buildMemoryPrompt;
