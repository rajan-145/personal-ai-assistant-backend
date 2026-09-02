import geminiService from "./gemini.service.js";

class AIService {
  async generateResponse({ systemPrompt, message }) {
    return await geminiService.generateResponse(systemPrompt, message);
  }

  async evaluateContent(prompt) {
    return await geminiService.evaluateContent(prompt);
  }
}

export default new AIService();
