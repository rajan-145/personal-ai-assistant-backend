import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import summaryService from "../services/summary.service.js";

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await summaryService.getSummary(req.user._id);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        summary
          ? "Conversation summary retrieved successfully"
          : "No summary found for this user",
        summary,
      ),
    );
});

export const generateOrUpdateSummary = asyncHandler(async (req, res) => {
  const summary = await summaryService.generateOrUpdateSummary(req.user);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Conversation summary generated and saved successfully",
        summary,
      ),
    );
});
