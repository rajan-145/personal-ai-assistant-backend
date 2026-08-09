import { GoogleGenAI } from "@google/genai";
import env from "../../config/env.js";

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

class GeminiService {
  async generateResponse(systemPrompt, message) {
    console.log("systemPrompt ==>", systemPrompt);
    console.log("message ==>", message);

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${systemPrompt}\n\nUser: ${message}`,
            },
          ],
        },
      ],
    });

    console.log("response ===>", response);

    return response.text;
  }
}

export default new GeminiService();
