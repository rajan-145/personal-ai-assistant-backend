import CORE_PROMPT from "./core.prompt.js";
import buildOwnerPrompt from "./owner.prompt.js";
import CONVERSATION_PROMPT from "./conversation.prompt.js";
import PROFESSIONAL_PROMPT from "./professional.prompt.js";
import SAFETY_PROMPT from "./safety.prompt.js";
import BUSINESS_PROMPT from "./business.prompt.js";
import buildMemoryPrompt from "./memory.prompt.js";
import RESPONSE_PROMPT from "./response.prompt.js";
import APPOINTMENT_PROMPT from "./appointment.prompt.js";

const build = ({
  profile,
  conversationHistory = [],
  currentMessage = "",
  context = {},
  appointmentRequest = null,
  availableAppointmentSlots = [],
  appointmentConfirmation = false,
  appointmentResult = null,
}) => {
  const promptSections = [];

  /*
   * ==========================================
   * ALWAYS ACTIVE
   * ==========================================
   */

  promptSections.push(CORE_PROMPT);

  promptSections.push(CONVERSATION_PROMPT);

  promptSections.push(PROFESSIONAL_PROMPT);

  promptSections.push(SAFETY_PROMPT);

  promptSections.push(RESPONSE_PROMPT);

  /*
   * ==========================================
   * OWNER CONTEXT
   * ==========================================
   */

  if (profile) {
    promptSections.push(buildOwnerPrompt(profile));
  }

  /*
   * ==========================================
   * MEMORY
   * ==========================================
   */

  if (conversationHistory.length > 0) {
    promptSections.push(buildMemoryPrompt(conversationHistory));
  }

  /*
   * ==========================================
   * BUSINESS CONTEXT
   * ==========================================
   */

  if (context.business === true) {
    promptSections.push(BUSINESS_PROMPT);
  }

  /*
   * ==========================================
   * APPOINTMENT CONTEXT
   * ==========================================
   */

  if (context.appointment === true) {
    const appointmentPrompt = APPOINTMENT_PROMPT.replace(
      "{{appointmentRequest}}",
      JSON.stringify(appointmentRequest, null, 2),
    )
      .replace(
        "{{availableAppointmentSlots}}",
        JSON.stringify(availableAppointmentSlots, null, 2),
      )
      .replace(
        "{{appointmentResult}}",
        JSON.stringify(appointmentResult, null, 2),
      );

    promptSections.push(appointmentPrompt);
  }

  /*
   * ==========================================
   * CURRENT MESSAGE
   * ==========================================
   */

  promptSections.push(`
==================================================
CURRENT MESSAGE
==================================================

${currentMessage}
`);

  return promptSections.filter(Boolean).join("\n\n");
};

export default {
  build,
};
