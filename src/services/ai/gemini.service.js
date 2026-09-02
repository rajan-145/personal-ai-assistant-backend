import { GoogleGenAI } from "@google/genai";
import env from "../../config/env.js";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

class GeminiService {
  async generateResponse(systemPrompt, message) {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${systemPrompt}\n\nClient: ${message}`,
            },
          ],
        },
      ],
    });

    return response.text;
  }

  async evaluateContent(prompt) {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
    });

    return response.text;
  }
}

export default new GeminiService();
