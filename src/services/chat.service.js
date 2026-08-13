import Chat from "../models/chat.model.js";
import Profile from "../models/profile.model.js";

import ApiError from "../utils/ApiError.js";

import aiService from "./ai/ai.service.js";
import promptBuilder from "./ai/prompt.builder.js";

import { AI_NUMBER, CHAT_DIRECTION } from "../constants/chat.constants.js";

class ChatService {
  async sendMessage(user, payload) {
    const { message } = payload;
    const mainUserId = user._id;

    if (!message?.trim()) {
      throw new ApiError(400, "Message is required");
    }

    /*
     * 1. Save user message
     */
    await this.saveMessage(
      this.buildIncomingMessage(user.phoneNumber, message, mainUserId),
    );

    /*
     * 2. Load owner profile
     */
    const profile = await Profile.findOne().lean();

    if (!profile) {
      throw new ApiError(404, "Profile not found");
    }

    /*
     * 3. Load previous conversation history
     *
     * Current message is intentionally NOT saved yet.
     * This prevents the current message from being duplicated
     * inside the AI context.
     */

    const conversationHistory = await this.getConversationHistory(mainUserId);

    console.log("conversationHistory ==>", conversationHistory);

    /*
     * 4. Build complete AI prompt
     *
     * Profile + previous 50 messages + current message
     */
    const systemPrompt = promptBuilder.build({
      profile,
      conversationHistory,
      currentMessage: message,
    });

    /*
     * 5. Generate AI response
     */
    const reply = await aiService.generateResponse({
      systemPrompt,
      message,
    });

    /*
     * 6. Save AI response
     */
    await this.saveMessage(
      this.buildOutgoingMessage(user.phoneNumber, reply, mainUserId),
    );

    /*
     * 7. Return response
     */
    return {
      reply,
    };
  }

  async getConversationHistory(mainUserId) {
    const messages = await Chat.find({
      mainUserId,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    /*
     * MongoDB gives newest first.
     * Gemini should receive oldest → newest.
     */
    return messages.reverse();
  }

  async saveMessage(chatData) {
    const chat = new Chat(chatData);

    await chat.save();

    return chat;
  }

  buildIncomingMessage(phoneNumber, message, mainUserId) {
    return {
      fromNumber: phoneNumber,
      toNumber: AI_NUMBER,
      direction: CHAT_DIRECTION.INCOMING,
      message,
      mainUserId,
    };
  }

  buildOutgoingMessage(phoneNumber, message, mainUserId) {
    return {
      fromNumber: AI_NUMBER,
      toNumber: phoneNumber,
      direction: CHAT_DIRECTION.OUTGOING,
      message,
      mainUserId,
    };
  }

  async getChatHistory(mainUserId) {
    const chats = await Chat.find({
      mainUserId,
    })
      .sort({ createdAt: 1 })
      .lean();

    return chats;
  }
}

export default new ChatService();
