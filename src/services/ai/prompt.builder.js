import SYSTEM_PROMPT from "../../prompts/system.prompt.js";

class PromptBuilder {
  build({ profile, conversationHistory, currentMessage }) {
    console.log("profile ==>",profile);
    
    const historyText = this.formatConversationHistory(conversationHistory);

    return SYSTEM_PROMPT.replace("{{currentMessage}}", currentMessage)
      .replace("{{conversationHistory}}", historyText)
      .replace("{{myName}}", profile.name || "")
      .replace("{{email}}", profile.email || "")
      .replace("{{phoneNumber}}", profile.phoneNumber || "")
      .replace("{{currentCompany}}", profile.currentCompany || "")
      .replace("{{designation}}", profile.designation || "")
      .replace("{{experienceYears}}", profile.experienceYears || "")
      .replace("{{profileSummary}}", profile.profileSummary || "")
      .replace("{{skills}}", profile.skills || "")
      .replace("{{specializations}}", profile.specializations || "")
      .replace("{{experience}}", profile.experience || "")
      .replace("{{achievements}}", profile.achievements || "")
      .replace("{{education}}", profile.education || "")
      .replace("{{institute}}", profile.institute || "")
      .replace("{{university}}", profile.university || "")
      .replace("{{cgpi}}", profile.cgpi || "")
      .replace(
        "{{thirdPartyIntegrations}}",
        profile.thirdPartyIntegrations || "",
      )
      .replace("{{currentGoals}}", profile.currentGoals || "")
      .replace(
        "{{communicationPreferences}}",
        profile.communicationPreferences || "",
      )
      .replace("{{linkedInProfile}}", profile.linkedInProfile || "")
      .replace("{{githubProfile}}", profile.githubProfile || "");
  }

  formatConversationHistory(messages) {
    if (!messages?.length) {
      return "No previous conversation history is available.";
    }

    return messages
      .map((chat) => {
        const speaker = chat.direction === "incoming" ? "Client" : "Sapiens";

        return `${speaker}: ${chat.message}`;
      })
      .join("\n\n");
  }
}

export default new PromptBuilder();
