import Chat from "../models/chat.model.js";
import Profile from "../models/profile.model.js";

import ApiError from "../utils/ApiError.js";

import aiService from "./ai/ai.service.js";

import appointmentAvailabilityService from "./appointment/appointment-availability.service.js";

import appointmentRequestService from "./appointment/appointment-request.service.js";

import appointmentConfirmationService from "./appointment/appointment-confirmation.service.js";

import appointmentCreateService from "./appointment/appointment-create.service.js";

import promptBuilder from "../prompts/prompt.builder.js";

import detectContext from "../prompts/context/context.detector.js";

import { AI_NUMBER, CHAT_DIRECTION } from "../constants/chat.constants.js";

class ChatService {
  async sendMessage(user, payload) {
    const { message } = payload;

    const mainUserId = user._id;

    if (!message?.trim()) {
      throw new ApiError(400, "Message is required");
    }

    /*
     * ==========================================
     * 1. SAVE USER MESSAGE
     * ==========================================
     */

    const userMessage = await this.saveMessage(
      this.buildIncomingMessage(user.phoneNumber, message, mainUserId),
    );

    /*
     * ==========================================
     * 2. LOAD OWNER PROFILE
     * ==========================================
     */

    const profile = await Profile.findOne().lean();

    if (!profile) {
      throw new ApiError(404, "Profile not found");
    }

    /*
     * ==========================================
     * 3. LOAD PREVIOUS HISTORY
     * ==========================================
     */

    const conversationHistory = await this.getConversationHistory(
      mainUserId,
      userMessage._id,
    );

    /*
     * ==========================================
     * 4. DETECT CONTEXT
     * ==========================================
     */

    const context = detectContext({
      message,
      conversationHistory,
    });

    console.log("conversationContext ==> ", context);

    /*
     * ==========================================
     * 5. APPOINTMENT REQUEST
     * ==========================================
     */

    let appointmentRequest = null;

    if (context.appointment === true) {
      appointmentRequest = appointmentRequestService.extractRequest({
        message,
        conversationHistory,
      });

      console.log("appointmentRequest ==> ", appointmentRequest);
    }

    /*
     * ==========================================
     * 6. CHECK APPOINTMENT CONFIRMATION
     * ==========================================
     */

    let appointmentConfirmation = false;

    if (context.appointment === true) {
      appointmentConfirmation = appointmentConfirmationService.isConfirmation({
        message,
        conversationHistory,
      });

      console.log("appointmentConfirmation ==> ", appointmentConfirmation);
    }

    /*
     * ==========================================
     * 7. APPOINTMENT AVAILABILITY
     * ==========================================
     */

    let availableAppointmentSlots = [];

    /*
     * If this is a confirmation message,
     * we will use the appointment information
     * from the previous conversation.
     *
     * Otherwise use the current request.
     */

    let appointmentToBook = appointmentRequest;

    if (appointmentConfirmation === true && !appointmentToBook?.date) {
      appointmentToBook =
        this.getPreviousAppointmentRequest(conversationHistory);

      console.log("previous appointment request ==> ", appointmentToBook);
    }

    /*
     * ==========================================
     * 8. FINAL AVAILABILITY CHECK
     * ==========================================
     *
     * This check happens even when the client
     * confirms the appointment.
     *
     * This prevents double booking.
     */

    if (context.appointment === true) {
      if (appointmentToBook?.date) {
        availableAppointmentSlots =
          await appointmentAvailabilityService.getAvailableSlots({
            mainUserId,
            profile,
            date: appointmentToBook.date,
            slotDuration: 1,
          });
      } else {
        /*
         * Client has asked for suggestions
         * but has not provided a date.
         */

        availableAppointmentSlots =
          await appointmentAvailabilityService.getAvailableSlotsForRange({
            mainUserId,
            profile,
            startDate: new Date(),
            days: 7,
            slotDuration: 1,
          });

        /*
         * Don't send too many slots to AI.
         */

        availableAppointmentSlots = availableAppointmentSlots.slice(0, 5);
      }
    }

    /*
     * ==========================================
     * 9. CREATE APPOINTMENT AFTER CONFIRMATION
     * ==========================================
     */

    let appointmentResult = null;

    if (appointmentConfirmation === true) {
      /*
       * We need a valid appointment date
       * and time before creating anything.
       */

      if (
        !appointmentToBook?.date ||
        appointmentToBook.startTime === null ||
        appointmentToBook.startTime === undefined
      ) {
        appointmentResult = {
          success: false,
          reason: "APPOINTMENT_DETAILS_MISSING",
        };
      } else {
        /*
         * Check whether the exact requested
         * slot is still available.
         */

        const requestedSlot = availableAppointmentSlots.find(
          (slot) =>
            slot.startTime === appointmentToBook.startTime &&
            slot.endTime === appointmentToBook.endTime,
        );

        if (!requestedSlot) {
          appointmentResult = {
            success: false,
            reason: "SLOT_NO_LONGER_AVAILABLE",
          };
        } else {
          /*
           * Final database-level availability
           * check + creation.
           */

          appointmentResult = await appointmentCreateService.createAppointment({
            mainUserId,

            user,

            appointmentDate: appointmentToBook.date,

            startTime: appointmentToBook.startTime,

            endTime: appointmentToBook.endTime,

            name: "AI Consultation",
          });
        }
      }

      console.log("appointmentResult ==> ", appointmentResult);
    }

    /*
     * ==========================================
     * 10. BUILD DYNAMIC SYSTEM PROMPT
     * ==========================================
     */

    const systemPrompt = promptBuilder.build({
      profile,
      conversationHistory,
      currentMessage: message,
      context,
      appointmentRequest: appointmentToBook,
      availableAppointmentSlots,
      appointmentConfirmation,
      appointmentResult,
    });

    console.log("systemPrompt ====> ", systemPrompt);

    /*
     * ==========================================
     * 11. GENERATE AI RESPONSE
     * ==========================================
     */

    const reply = await aiService.generateResponse({
      systemPrompt,
      message,
    });

    /*
     * ==========================================
     * 12. SAVE AI RESPONSE
     * ==========================================
     */

    await this.saveMessage(
      this.buildOutgoingMessage(user.phoneNumber, reply, mainUserId),
    );

    /*
     * ==========================================
     * 13. RETURN RESPONSE
     * ==========================================
     */

    return {
      reply,
    };
  }

  /*
   * ==========================================
   * FIND PREVIOUS APPOINTMENT REQUEST
   * ==========================================
   *
   * Used when user says:
   *
   * "Yes, book it"
   *
   * because the current message itself
   * contains no date/time.
   */

  getPreviousAppointmentRequest(conversationHistory) {
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];

      /*
       * Only inspect user messages.
       */

      if (conversation.direction !== CHAT_DIRECTION.INCOMING) {
        continue;
      }

      const request = appointmentRequestService.extractRequest({
        message: conversation.message,
        conversationHistory: [],
      });

      if (
        request?.date &&
        request?.startTime !== null &&
        request?.startTime !== undefined
      ) {
        return request;
      }
    }

    return null;
  }

  /*
   * ==========================================
   * GET CONVERSATION HISTORY
   * ==========================================
   */

  async getConversationHistory(mainUserId, currentMessageId) {
    const messages = await Chat.find({
      mainUserId,

      _id: {
        $ne: currentMessageId,
      },
    })
      .sort({
        createdAt: -1,
      })
      .limit(50)
      .lean();

    return messages.reverse();
  }

  /*
   * ==========================================
   * SAVE MESSAGE
   * ==========================================
   */

  async saveMessage(chatData) {
    const chat = new Chat(chatData);

    await chat.save();

    return chat;
  }

  /*
   * ==========================================
   * BUILD INCOMING MESSAGE
   * ==========================================
   */

  buildIncomingMessage(phoneNumber, message, mainUserId) {
    return {
      fromNumber: phoneNumber,

      toNumber: AI_NUMBER,

      direction: CHAT_DIRECTION.INCOMING,

      message,

      mainUserId,
    };
  }

  /*
   * ==========================================
   * BUILD OUTGOING MESSAGE
   * ==========================================
   */

  buildOutgoingMessage(phoneNumber, message, mainUserId) {
    return {
      fromNumber: AI_NUMBER,

      toNumber: phoneNumber,

      direction: CHAT_DIRECTION.OUTGOING,

      message,

      mainUserId,
    };
  }

  /*
   * ==========================================
   * GET COMPLETE CHAT HISTORY
   * ==========================================
   */

  async getChatHistory(mainUserId) {
    const chats = await Chat.find({
      mainUserId,
    })
      .sort({
        createdAt: 1,
      })
      .lean();

    return chats;
  }
}

export default new ChatService();
