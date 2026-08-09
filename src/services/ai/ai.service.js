import SYSTEM_PROMPT from "../../prompts/system.prompt.js";
import geminiService from "./gemini.service.js";

class AIService {
  async generateResponse({ user, conversationId, message }) {
    return await geminiService.generateResponse(SYSTEM_PROMPT, message);
  }
}

export default new AIService();
