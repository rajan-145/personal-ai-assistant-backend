import Summary from "../models/summary.model.js";
import Chat from "../models/chat.model.js";
import Profile from "../models/profile.model.js";
import Appointment from "../models/appointment.model.js";
import CONVERSATION_GRADE_PROMPT from "../prompts/conversation-grade.prompt.js";
import aiService from "./ai/ai.service.js";
import ApiError from "../utils/ApiError.js";

class SummaryService {
  /**
   * Fetch existing summary for user
   */
  async getSummary(mainUserId) {
    const summary = await Summary.findOne({ mainUserId }).lean();
    return summary;
  }

  /**
   * Generate or update summary for user (Upsert)
   */
  async generateOrUpdateSummary(user) {
    const mainUserId = user._id;

    // 1. Fetch conversation history
    const chats = await Chat.find({ mainUserId })
      .sort({ createdAt: 1 })
      .lean();

    if (!chats || chats.length === 0) {
      throw new ApiError(
        400,
        "No conversation history found to evaluate. Please interact in chat before generating a summary.",
      );
    }

    // 2. Fetch owner profile and appointments
    const profile = await Profile.findOne().lean();
    const appointments = await Appointment.find({ mainUserId })
      .sort({ startTime: 1 })
      .lean();

    // 3. Format context strings for the prompt
    const historyText = chats
      .map((c) => {
        const speaker = c.direction === "incoming" ? "Client" : "Sapiens";
        return `${speaker}: ${c.message}`;
      })
      .join("\n");

    const profileText = profile
      ? JSON.stringify(profile, null, 2)
      : "No owner profile available.";

    const appointmentText =
      appointments.length > 0
        ? JSON.stringify(appointments, null, 2)
        : "No appointments scheduled.";

    // 4. Interpolate prompt
    let prompt = CONVERSATION_GRADE_PROMPT.replace(
      "{{conversationHistory}}",
      historyText,
    )
      .replace("{{profile}}", profileText)
      .replace("{{appointmentInformation}}", appointmentText);

    // 5. Generate evaluation using Gemini AI
    console.log("[SummaryService] Requesting conversation evaluation from Gemini AI...");
    let rawEvaluationText;
    try {
      rawEvaluationText = await aiService.evaluateContent(prompt);
      console.log("[SummaryService] AI response received successfully.");
    } catch (err) {
      console.error("AI Evaluation failed:", err);
      throw new ApiError(
        500,
        "Failed to generate evaluation from AI model. Please try again.",
      );
    }

    // 6. Clean & parse JSON output
    let evaluationData = null;
    try {
      let cleaned = (rawEvaluationText || "").trim();
      if (cleaned.startsWith("```")) {
        cleaned = cleaned
          .replace(/^```(?:json)?\n?/, "")
          .replace(/\n?```$/, "")
          .trim();
      }
      evaluationData = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error("Failed to parse AI evaluation JSON:", parseErr, rawEvaluationText);
      throw new ApiError(
        500,
        "Received malformed evaluation from AI model. Please retry.",
      );
    }

    // 7. Upsert summary into MongoDB
    const payload = {
      mainUserId,
      overallScore:
        typeof evaluationData.overallScore === "number"
          ? Math.min(100, Math.max(0, Math.round(evaluationData.overallScore)))
          : 0,
      grade: evaluationData.grade || "N/A",
      clientGoal: {
        primaryGoal: evaluationData.clientGoal?.primaryGoal || "",
        secondaryGoals: Array.isArray(evaluationData.clientGoal?.secondaryGoals)
          ? evaluationData.clientGoal.secondaryGoals
          : [],
        goalCoverage:
          typeof evaluationData.clientGoal?.goalCoverage === "number"
            ? evaluationData.clientGoal.goalCoverage
            : 0,
        goalStatus: evaluationData.clientGoal?.goalStatus || "unknown",
        explanation: evaluationData.clientGoal?.explanation || "",
      },
      metrics: {
        responseQuality: evaluationData.metrics?.responseQuality ?? 0,
        accuracy: evaluationData.metrics?.accuracy ?? 0,
        relevance: evaluationData.metrics?.relevance ?? 0,
        satisfaction: evaluationData.metrics?.satisfaction ?? 0,
        frustration: evaluationData.metrics?.frustration ?? 0,
        naturalness: evaluationData.metrics?.naturalness ?? 0,
        engagement: evaluationData.metrics?.engagement ?? 0,
      },
      clientExperience: {
        satisfactionLevel:
          evaluationData.clientExperience?.satisfactionLevel || "unclear",
        frustrationLevel:
          evaluationData.clientExperience?.frustrationLevel || "none",
        boredomRisk: evaluationData.clientExperience?.boredomRisk || "low",
        explanation: evaluationData.clientExperience?.explanation || "",
      },
      appointment: {
        requested: Boolean(evaluationData.appointment?.requested),
        status: evaluationData.appointment?.status || "not_requested",
        score: evaluationData.appointment?.score || 0,
        explanation: evaluationData.appointment?.explanation || "",
      },
      businessOutcome: {
        score: evaluationData.businessOutcome?.score || 0,
        outcome: evaluationData.businessOutcome?.outcome || "",
        explanation: evaluationData.businessOutcome?.explanation || "",
      },
      accuracyDetails: {
        errorsFound: Boolean(evaluationData.accuracyDetails?.errorsFound),
        errors: Array.isArray(evaluationData.accuracyDetails?.errors)
          ? evaluationData.accuracyDetails.errors
          : [],
      },
      majorIssues: Array.isArray(evaluationData.majorIssues)
        ? evaluationData.majorIssues.map((item) => ({
            issue: item.issue || "",
            severity: item.severity || "low",
            evidence: item.evidence || "",
          }))
        : [],
      strengths: Array.isArray(evaluationData.strengths)
        ? evaluationData.strengths
        : [],
      improvements: Array.isArray(evaluationData.improvements)
        ? evaluationData.improvements
        : [],
      summary: Array.isArray(evaluationData.summary)
        ? evaluationData.summary
        : typeof evaluationData.summary === "string"
          ? [evaluationData.summary]
          : [],
    };

    const savedSummary = await Summary.findOneAndUpdate(
      { mainUserId },
      payload,
      {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
      },
    );

    console.log(`[SummaryService] Successfully saved summary for user ${mainUserId} (Grade: ${savedSummary.grade}, Score: ${savedSummary.overallScore})`);
    return savedSummary;
  }
}

export default new SummaryService();
