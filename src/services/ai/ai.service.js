import geminiService from "./gemini.service.js";

class AIService {
  async generateResponse({ systemPrompt, message }) {
    return await geminiService.generateResponse(systemPrompt, message);
  }
}

export default new AIService();
