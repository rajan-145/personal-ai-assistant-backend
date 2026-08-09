import Chat from "../models/chat.model.js";

import ApiError from "../utils/ApiError.js";

import aiService from "./ai/ai.service.js";

import { AI_NUMBER, CHAT_DIRECTION } from "../constants/chat.constants.js";

class ChatService {
  async sendMessage(user, payload) {
    const { message, conversationId } = payload;

    if (!message?.trim()) {
      throw new ApiError(400, "Message is required");
    }

    // Save User Message
    await this.saveMessage(
      this.buildIncomingMessage(user.phoneNumber, message),
    );

    // Generate AI Response
    const reply = await aiService.generateResponse({
      user,
      conversationId,
      message,
    });

    // Save AI Response
    await this.saveMessage(this.buildOutgoingMessage(user.phoneNumber, reply));

    return this.buildResponse(reply, conversationId);
  }

  async saveMessage(chatData) {
    return await Chat.create(chatData);
  }

  buildIncomingMessage(phoneNumber, message) {
    return {
      fromNumber: phoneNumber,
      toNumber: AI_NUMBER,
      direction: CHAT_DIRECTION.INCOMING,
      message,
    };
  }

  buildOutgoingMessage(phoneNumber, message) {
    return {
      fromNumber: AI_NUMBER,
      toNumber: phoneNumber,
      direction: CHAT_DIRECTION.OUTGOING,
      message,
    };
  }

  buildResponse(reply, conversationId) {
    return {
      conversationId: conversationId || null,
      reply,
    };
  }
}

export default new ChatService();
