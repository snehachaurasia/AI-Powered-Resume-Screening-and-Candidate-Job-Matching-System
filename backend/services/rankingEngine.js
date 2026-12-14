
import Candidate from "../models/Candidate.js";

export async function rankCandidatesForJob(jobId) {
  if (!jobId) {
    throw new Error("A valid job ID is required for ranking.");
  }

  // Get successfully processed candidates with calculated scores.
  const candidates = await Candidate.find({
    jobId,
    processingStatus: "Completed",
    matchScore: { $ne: null },
  }).sort({
    matchScore: -1,
    createdAt: 1,
    _id: 1,
  });

  // Assign ranks based on descending match scores.
  for (let index = 0; index < candidates.length; index++) {
    candidates[index].rank = index + 1;
  }

  if (candidates.length > 0) {
    await Candidate.bulkSave(candidates);
  }

  // Keep candidates without scores unranked.
  await Candidate.updateMany(
    {
      jobId,
      $or: [
        { matchScore: null },
        { matchScore: { $exists: false } },
      ],
    },
    {
      $set: { rank: null },
    }
  );

  return candidates.map((candidate) => ({
    candidateId: candidate._id,
    candidateName: candidate.candidateName,
    matchScore: candidate.matchScore,
    rank: candidate.rank,
  }));
}
