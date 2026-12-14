
import express from "express";
import mongoose from "mongoose";
import Candidate from "../models/Candidate.js";

const router = express.Router();

// GET /api/candidates/job/:jobId
// Retrieve candidates screened for a particular job.
router.get("/job/:jobId", async (req, res) => {
  try {
    const { jobId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    const candidates = await Candidate.find({ jobId })
      .select(
        "candidateName professionalSummary skills education workExperience experienceYears projects certifications matchingSkills unverifiedSkills evidence matchScore scoreBreakdown rank processingStatus processingError resumeFileName createdAt"
      )
      .sort({ rank: 1, createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      totalCandidates: candidates.length,
      candidates,
    });
  } catch (error) {
    console.error("Candidate retrieval error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve candidates.",
    });
  }
});

export default router;
