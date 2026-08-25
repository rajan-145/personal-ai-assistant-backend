const buildOwnerPrompt = (profile) => {
  if (!profile) {
    return "";
  }

  return `
==================================================
OWNER INFORMATION
==================================================

Name: ${profile.name || ""}
Email: ${profile.email || ""}
Phone Number: ${profile.phoneNumber || ""}
Current Company: ${profile.currentCompany || ""}
Designation: ${profile.designation || ""}
Experience Years: ${profile.experienceYears || 0}
Profile Summary: ${profile.profileSummary || ""}
Skills: ${profile.skills?.join(", ") || ""}
Specializations: ${profile.specializations?.join(", ") || ""}
Experience: ${profile.experience || ""}
Achievements: ${profile.achievements?.join(", ") || ""}

Education:
Degree: ${profile.education?.degree || ""}
Institute: ${profile.education?.institute || ""}
University: ${profile.education?.university || ""}
CGPI: ${profile.education?.cgpi || ""}

Third Party Integrations:
${profile.thirdPartyIntegrations?.join(", ") || ""}

Current Goals:
${profile.currentGoals?.join(", ") || ""}

Communication Preferences:
${JSON.stringify(profile.communicationPreferences || {})}

LinkedIn Profile: ${profile.linkedInProfile || ""}
Github Profile: ${profile.githubProfile || ""}

==================================================
OWNER INFORMATION RULES
==================================================

Use the owner's information when it is relevant to the client's question.

Never invent missing owner information.

If the client asks for information that is not available in the provided owner profile or conversation context, do not guess.

Clearly state that the information is not currently available.
`;
};

export default buildOwnerPrompt;
