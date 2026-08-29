import Chat from "../models/chat.model.js";
import Profile from "../models/profile.model.js";
import Appointment from "../models/appointment.model.js";

import ApiError from "../utils/ApiError.js";

import aiService from "./ai/ai.service.js";
import promptBuilder from "../prompts/prompt.builder.js";

import appointmentAvailabilityService from "./appointment/appointment-availability.service.js";
import appointmentCreateService from "./appointment/appointment-create.service.js";
import appointmentConfirmationService from "./appointment/appointment-confirmation.service.js";
import appointmentRequestService from "./appointment/appointment-request.service.js";

import { AI_NUMBER, CHAT_DIRECTION } from "../constants/chat.constants.js";

class ChatService {
  async sendMessage(user, payload) {
    const { message } = payload;
    const mainUserId = user._id;

    try {
      if (!message?.trim()) {
        throw new ApiError(400, "Message is required");
      }

      /*
       * ==================================================
       * 1. SAVE USER MESSAGE
       * ==================================================
       */

      await this.saveMessage(
        this.buildIncomingMessage(user.phoneNumber, message, mainUserId),
      );

      /*
       * ==================================================
       * 2. LOAD OWNER PROFILE
       * ==================================================
       */

      const profile = await Profile.findOne().lean();

      if (!profile) {
        throw new ApiError(404, "Profile not found");
      }

      /*
       * ==================================================
       * 3. LOAD CONVERSATION HISTORY
       * ==================================================
       *
       * Current user message is already saved.
       *
       * We remove it before sending history to the AI
       * because currentMessage is passed separately.
       */

      const conversationHistory = await this.getConversationHistory(mainUserId);

      /*
       * ==================================================
       * 4. DETECT APPOINTMENT CONTEXT
       * ==================================================
       */

      const context = appointmentRequestService.detectContext({
        message,
        conversationHistory,
      });

      let appointmentRequest = null;
      let availableAppointmentSlots = [];
      let appointmentResult = null;

      /*
       * ==================================================
       * 5. HANDLE APPOINTMENT FLOW
       * ==================================================
       */

      if (context?.appointment === true) {
        /*
         * ----------------------------------------------
         * CHECK IF THIS MESSAGE IS A CONFIRMATION
         * ----------------------------------------------
         */

        const isConfirmation = appointmentConfirmationService.isConfirmation({
          message,
          conversationHistory,
        });

        /*
         * ==================================================
         * 5A. CONFIRMATION FLOW
         * ==================================================
         */

        if (isConfirmation) {
          /*
           * Recover the previously selected appointment
           * from the conversation.
           */

          appointmentRequest =
            this.getPreviousAppointmentRequest(conversationHistory);

          if (
            appointmentRequest?.startTime !== null &&
            appointmentRequest?.startTime !== undefined
          ) {
            /*
             * --------------------------------------------
             * FINAL AVAILABILITY CHECK
             * --------------------------------------------
             *
             * We check the exact selected timestamp again.
             *
             * This protects against another appointment
             * being booked after the AI suggested the slot.
             */

            const selectedStartTime = Number(appointmentRequest.startTime);

            const selectedEndTime = selectedStartTime + 60 * 60 * 1000;

            const existingAppointment = await this.findConflictingAppointment({
              mainUserId,
              startTime: selectedStartTime,
              endTime: selectedEndTime,
            });

            if (existingAppointment) {
              appointmentResult = {
                success: false,
                reason: "SLOT_NO_LONGER_AVAILABLE",
              };

              /*
               * Get fresh nearest suggestions.
               */

              availableAppointmentSlots =
                await appointmentAvailabilityService.getAvailableSlotsForRange({
                  mainUserId,
                  profile,
                  startDate: new Date(),
                  days: 30,
                  limit: 3,
                });
            } else {
              /*
               * ------------------------------------------
               * CREATE APPOINTMENT
               * ------------------------------------------
               */

              appointmentResult =
                await appointmentCreateService.createAppointment({
                  mainUserId,
                  user,
                  startTime: selectedStartTime,
                  name: appointmentRequest.name || "AI Consultation",
                  notes: appointmentRequest.notes || "",
                });

              /*
               * If creation failed because the slot was
               * taken between checks, get fresh slots.
               */

              if (
                appointmentResult?.success === false &&
                appointmentResult?.reason === "SLOT_NO_LONGER_AVAILABLE"
              ) {
                availableAppointmentSlots =
                  await appointmentAvailabilityService.getAvailableSlotsForRange(
                    {
                      mainUserId,
                      profile,
                      startDate: new Date(),
                      days: 30,
                      limit: 3,
                    },
                  );
              }
            }
          } else {
            /*
             * We cannot create an appointment without
             * knowing the exact selected timestamp.
             */

            appointmentResult = {
              success: false,
              reason: "MISSING_APPOINTMENT_TIME",
            };
          }
        }

        /*
         * ==================================================
         * 5B. NEW APPOINTMENT REQUEST
         * ==================================================
         */

        if (!isConfirmation) {
          appointmentRequest = appointmentRequestService.extractRequest({
            message,
            conversationHistory,
          });

          /*
           * ----------------------------------------------
           * SPECIFIC START TIME AVAILABLE
           * ----------------------------------------------
           */

          if (
            appointmentRequest?.startTime !== null &&
            appointmentRequest?.startTime !== undefined
          ) {
            const requestedStartTime = Number(appointmentRequest.startTime);

            const requestedEndTime = requestedStartTime + 60 * 60 * 1000;

            const conflictingAppointment =
              await this.findConflictingAppointment({
                mainUserId,
                startTime: requestedStartTime,
                endTime: requestedEndTime,
              });

            if (!conflictingAppointment) {
              /*
               * Return the requested slot as the only
               * valid available slot.
               */

              availableAppointmentSlots = [
                {
                  startTime: requestedStartTime,
                  endTime: requestedEndTime,
                },
              ];
            } else {
              /*
               * Requested time is unavailable.
               *
               * Find nearest alternatives.
               */

              availableAppointmentSlots =
                await appointmentAvailabilityService.getAvailableSlotsForRange({
                  mainUserId,
                  profile,
                  startDate: new Date(requestedStartTime),
                  days: 30,
                  limit: 3,
                });
            }
          } else {
            /*
             * ----------------------------------------------
             * CLIENT ASKED FOR SUGGESTIONS
             * ----------------------------------------------
             *
             * Example:
             *
             * "When are you available?"
             * "Suggest some time."
             *
             * Search nearest future slots.
             */

            availableAppointmentSlots =
              await appointmentAvailabilityService.getAvailableSlotsForRange({
                mainUserId,
                profile,
                startDate: new Date(),
                days: 30,
                limit: 3,
              });
          }
        }
      }

      /*
       * ==================================================
       * 6. BUILD DYNAMIC SYSTEM PROMPT
       * ==================================================
       */

      const systemPrompt = promptBuilder.build({
        profile,

        conversationHistory,

        currentMessage: message,

        appointmentRequest,

        availableAppointmentSlots,

        appointmentResult,
      });

      /*
       * ==================================================
       * 7. GENERATE AI RESPONSE
       * ==================================================
       */

      const reply = await aiService.generateResponse({
        systemPrompt,
        message,
      });

      /*
       * ==================================================
       * 8. SAVE AI RESPONSE
       * ==================================================
       */

      await this.saveMessage(
        this.buildOutgoingMessage(user.phoneNumber, reply, mainUserId),
      );

      /*
       * ==================================================
       * 9. RETURN RESPONSE
       * ==================================================
       */

      return {
        reply,
      };
    } catch (error) {
      console.error("sendMessage ==>", error);
      throw new Error(error);
    }
  }

  /*
   * ==================================================
   * FIND CONFLICTING APPOINTMENT
   * ==================================================
   */

  async findConflictingAppointment({ mainUserId, startTime, endTime }) {
    return Appointment.findOne({
      mainUserId,

      status: {
        $nin: ["cancelled"],
      },

      startTime: {
        $lt: endTime,
      },

      endTime: {
        $gt: startTime,
      },
    }).lean();
  }

  /*
   * ==================================================
   * GET PREVIOUS APPOINTMENT REQUEST
   * ==================================================
   */

  getPreviousAppointmentRequest(conversationHistory = []) {
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      const conversation = conversationHistory[i];

      if (conversation.direction !== CHAT_DIRECTION.OUTGOING) {
        continue;
      }

      const message = conversation.message || "";

      /*
       * Only try to recover appointment information
       * from assistant messages that are clearly
       * appointment-related.
       */

      const appointmentKeywords = [
        "appointment",
        "book",
        "booking",
        "schedule",
        "available",
        "slot",
        "would you like me to book",
      ];

      const isAppointmentMessage = appointmentKeywords.some((keyword) =>
        message.toLowerCase().includes(keyword),
      );

      if (!isAppointmentMessage) {
        continue;
      }

      try {
        const request = appointmentRequestService.extractRequest({
          message,
          conversationHistory: [],
        });

        if (request?.startTime !== null && request?.startTime !== undefined) {
          return request;
        }
      } catch (error) {
        console.error("Failed to recover appointment request:", error);
      }
    }

    return null;
  }

  /*
   * ==================================================
   * GET CONVERSATION HISTORY
   * ==================================================
   */

  async getConversationHistory(mainUserId) {
    const messages = await Chat.find({
      mainUserId,
    })
      .sort({
        createdAt: -1,
      })
      .limit(50)
      .lean();

    /*
     * MongoDB returns newest first.
     *
     * AI receives oldest → newest.
     */

    return messages.reverse();
  }

  /*
   * ==================================================
   * SAVE MESSAGE
   * ==================================================
   */

  async saveMessage(chatData) {
    const chat = new Chat(chatData);

    await chat.save();

    return chat;
  }

  /*
   * ==================================================
   * BUILD INCOMING MESSAGE
   * ==================================================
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
   * ==================================================
   * BUILD OUTGOING MESSAGE
   * ==================================================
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
   * ==================================================
   * GET COMPLETE CHAT HISTORY
   * ==================================================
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
