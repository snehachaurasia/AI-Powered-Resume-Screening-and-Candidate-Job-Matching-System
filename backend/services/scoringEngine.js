
const STATUS_POINTS = {
  "Evidence Found": 1,
  "Partial Evidence": 0.5,
  "Needs Verification": 0,
};

function calculateCategoryScore(evidenceItems, weight) {
  if (!evidenceItems || evidenceItems.length === 0) {
    return null;
  }

  const totalPoints = evidenceItems.reduce((total, item) => {
    return total + (STATUS_POINTS[item.status] ?? 0);
  }, 0);

  const evidencePercentage =
    (totalPoints / evidenceItems.length) * 100;

  return Number(((evidencePercentage * weight) / 100).toFixed(2));
}

export function calculateCandidateScore(matchResult, job, candidate) {
  if (!matchResult || !job || !candidate) {
    throw new Error(
      "Matching results, job details, and candidate information are required."
    );
  }

  const evidence = matchResult.evidence || [];
  const weights = job.scoringWeights || {};

  const categoryEvidence = {
    skills: evidence.filter(
      (item) => item.type === "Required Skill"
    ),
    experience: evidence.filter(
      (item) => item.type === "Experience"
    ),
    education: evidence.filter(
      (item) => item.type === "Education"
    ),
    preferred: evidence.filter(
      (item) => item.type === "Preferred Skill"
    ),
  };

  const scoreBreakdown = {
    skills: null,
    experience: null,
    education: null,
    preferred: null,
  };

  const applicableWeights = [];

  // Required skills
  if (categoryEvidence.skills.length > 0) {
    const weight = weights.skills ?? 50;

    scoreBreakdown.skills =
      calculateCategoryScore(categoryEvidence.skills, weight);

    applicableWeights.push(weight);
  }

  // Experience: only applicable when the job specifies
  // a positive minimum and candidate experience is available.
  const minimumExperience = Number(job.minimumExperience);

  if (
    categoryEvidence.experience.length > 0 &&
    Number.isFinite(minimumExperience) &&
    minimumExperience > 0 &&
    typeof candidate.experienceYears === "number" &&
    Number.isFinite(candidate.experienceYears)
  ) {
    const weight = weights.experience ?? 25;

    scoreBreakdown.experience =
      calculateCategoryScore(categoryEvidence.experience, weight);

    applicableWeights.push(weight);
  }

  // Education
  if (categoryEvidence.education.length > 0) {
    const weight = weights.education ?? 15;

    scoreBreakdown.education =
      calculateCategoryScore(categoryEvidence.education, weight);

    applicableWeights.push(weight);
  }

  // Preferred skills
  if (categoryEvidence.preferred.length > 0) {
    const weight = weights.preferred ?? 10;

    scoreBreakdown.preferred =
      calculateCategoryScore(categoryEvidence.preferred, weight);

    applicableWeights.push(weight);
  }

  const totalApplicableWeight = applicableWeights.reduce(
    (total, weight) => total + weight,
    0
  );

  const totalEarnedPoints = Object.values(scoreBreakdown).reduce(
    (total, score) =>
      total + (typeof score === "number" ? score : 0),
    0
  );

  if (totalApplicableWeight === 0) {
    return {
      matchScore: null,
      scoreBreakdown,
      scoreStatus: "Needs Verification",
      explanation:
        "A reliable match score cannot be calculated because no screening category has enough information to evaluate.",
    };
  }

  const matchScore = Number(
    ((totalEarnedPoints / totalApplicableWeight) * 100).toFixed(2)
  );

  return {
    matchScore,
    scoreBreakdown,
    scoreStatus: "Calculated",
    explanation:
      "This score represents the candidate's available resume evidence against the evaluated job requirements. Categories without applicable or reliable information were excluded, and the remaining weights were adjusted proportionally.",
  };
}
