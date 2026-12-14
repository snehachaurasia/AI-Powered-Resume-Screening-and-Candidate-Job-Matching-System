
function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsPhrase(text, phrase) {
  const normalizedText = normalize(text);
  const normalizedPhrase = normalize(phrase);

  if (!normalizedText || !normalizedPhrase) return false;

  return ` ${normalizedText} `.includes(
    ` ${normalizedPhrase} `
  );
}

function getCandidateText(candidate) {
  const skills = [
    ...(candidate.technical_skills || candidate.skills || []),
    ...(candidate.professional_skills || []),
  ];

  const projects = (candidate.projects || []).map((project) => ({
    name: project.project_name || "",
    technologies: project.technologies || [],
    description: project.description || "",
  }));

  const experience = (
    candidate.work_experience || candidate.workExperience || []
  ).map((item) => ({
    jobTitle: item.job_title || item.jobTitle || "",
    company: item.company || "",
    duration: item.duration || "",
    responsibilities: item.responsibilities || [],
  }));

  const education = (candidate.education || []).map((item) =>
    typeof item === "string"
      ? item
      : [
          item.qualification,
          item.institution,
          item.specialization,
        ]
          .filter(Boolean)
          .join(" ")
  );

  return {
    skills,
    projects,
    experience,
    education,
    certifications: candidate.certifications || [],
    experienceYears: candidate.experienceYears,
  };
}

// ==========================================
// EDUCATION MATCHING
// ==========================================

function findEducationEvidence(requirement, candidateData) {
  const normalizedRequirement = normalize(requirement);

  const degreePatterns = [
    {
      aliases: ["b e", "be", "bachelor of engineering"],
      candidateAliases: ["b e", "be", "bachelor of engineering"],
    },
    {
      aliases: ["b tech", "btech", "bachelor of technology"],
      candidateAliases: ["b tech", "btech", "bachelor of technology"],
    },
    {
      aliases: ["b sc", "bsc", "bachelor of science"],
      candidateAliases: ["b sc", "bsc", "bachelor of science"],
    },
    {
      aliases: ["bca", "bachelor of computer applications"],
      candidateAliases: ["bca", "bachelor of computer applications"],
    },
  ];

  const requiresCS =
    normalizedRequirement.includes("computer science") ||
    normalizedRequirement.includes(" cs ");

  const requiresIT =
    normalizedRequirement.includes("information technology") ||
    normalizedRequirement.includes(" it ");

  for (const qualification of candidateData.education) {
    const normalizedQualification = normalize(qualification);

    // Direct evidence
    if (containsPhrase(qualification, requirement)) {
      return {
        status: "Evidence Found",
        resumeEvidence: qualification,
        explanation:
          "The candidate's resume directly mentions the requested education qualification.",
      };
    }

    const degreeMatch = degreePatterns.some((degree) =>
      degree.candidateAliases.some((alias) =>
        containsPhrase(normalizedQualification, alias)
      )
    );

    const specializationMatch =
      (requiresCS &&
        (normalizedQualification.includes("computer science") ||
          normalizedQualification.includes(" cs "))) ||
      (requiresIT &&
        (normalizedQualification.includes("information technology") ||
          normalizedQualification.includes(" it ")));

    // Recognize a relevant degree and specialization.
    if (
      degreeMatch &&
      (specializationMatch ||
        (!requiresCS && !requiresIT))
    ) {
      return {
        status: "Evidence Found",
        resumeEvidence: qualification,
        explanation:
          "The resume lists a qualification that appears to match one of the education alternatives. Employer verification is recommended.",
      };
    }
  }

  return {
    status: "Needs Verification",
    resumeEvidence: "",
    explanation:
      "No sufficient evidence of the requested education qualification was found. This does not establish that the candidate lacks the qualification.",
  };
}

// ==========================================
// EXPERIENCE MATCHING
// ==========================================

function findExperienceEvidence(candidateData, minimumExperience) {
  const experienceYears = candidateData.experienceYears;

  if (
    typeof experienceYears !== "number" ||
    !Number.isFinite(experienceYears) ||
    experienceYears < 0
  ) {
    return {
      status: "Needs Verification",
      resumeEvidence: "",
      explanation:
        "The candidate's total professional experience could not be reliably calculated. Employer verification is required.",
    };
  }

  const meetsRequirement =
    experienceYears >= minimumExperience;

  if (meetsRequirement) {
    return {
      status: "Evidence Found",
      resumeEvidence:
        `Calculated professional experience: ${experienceYears} years`,
      explanation:
        `The available employment dates indicate approximately ${experienceYears} years of professional experience, meeting the minimum requirement of ${minimumExperience} years. Employer verification is recommended.`,
    };
  }

  return {
    status: "Needs Verification",
    resumeEvidence:
      `Calculated professional experience: ${experienceYears} years`,
    explanation:
      `The available employment dates indicate approximately ${experienceYears} years of professional experience, below the required ${minimumExperience} years. The employer should review the original resume.`,
  };
}

// ==========================================
// SKILL MATCHING
// ==========================================

function findRequirementEvidence(requirement, candidateData, type) {
  const normalizedRequirement = normalize(requirement);

  if (!normalizedRequirement) {
    return {
      status: "Needs Verification",
      resumeEvidence: "",
      explanation: "The requirement could not be evaluated.",
    };
  }

  if (type === "Education") {
    return findEducationEvidence(requirement, candidateData);
  }

  // Exact skill match
  const exactSkill = candidateData.skills.find(
    (skill) => normalize(skill) === normalizedRequirement
  );

  if (exactSkill) {
    return {
      status: "Evidence Found",
      resumeEvidence: exactSkill,
      explanation:
        "This skill is explicitly listed in the candidate's resume.",
    };
  }

  // Check certifications
  const certification = candidateData.certifications.find(
    (item) => containsPhrase(item, requirement)
  );

  if (certification) {
    return {
      status: "Evidence Found",
      resumeEvidence: certification,
      explanation:
        "This requirement is supported by information in the candidate's certifications.",
    };
  }

  // Check projects
  for (const project of candidateData.projects) {
    const projectText = [
      project.name,
      ...project.technologies,
      project.description,
    ]
      .filter(Boolean)
      .join(" ");

    if (
      normalizedRequirement === "sql" &&
      containsPhrase(projectText, "sqlite")
    ) {
      return {
        status: "Partial Evidence",
        resumeEvidence: projectText,
        explanation:
          "SQLite is mentioned in project information. This is related to SQL, but does not establish broader SQL proficiency. Employer verification is recommended.",
      };
    }

    if (containsPhrase(projectText, requirement)) {
      return {
        status: "Partial Evidence",
        resumeEvidence: projectText,
        explanation:
          "The requirement appears in project information, but is not explicitly listed as a skill. Employer review is recommended.",
      };
    }
  }

  // Check employment responsibilities
  for (const item of candidateData.experience) {
    const experienceText = [
      item.jobTitle,
      item.company,
      ...item.responsibilities,
    ]
      .filter(Boolean)
      .join(" ");

    if (containsPhrase(experienceText, requirement)) {
      return {
        status: "Partial Evidence",
        resumeEvidence: experienceText,
        explanation:
          "The requirement appears in work experience information and may need further review.",
      };
    }
  }

  return {
    status: "Needs Verification",
    resumeEvidence: "",
    explanation:
      "No direct evidence was found in the extracted resume information. This does not establish that the candidate lacks this skill.",
  };
}

// ==========================================
// MAIN MATCHING FUNCTION
// ==========================================

export function matchCandidateToJob(candidate, job) {
  if (!candidate || !job) {
    throw new Error(
      "Candidate information and job requirements are required."
    );
  }

  const candidateData = getCandidateText(candidate);

  const requiredSkills = job.requiredSkills || [];
  const preferredSkills = job.preferredSkills || [];
  const educationRequirements = job.educationRequirements || [];

  const evidence = [];

  // Required skills
  for (const skill of requiredSkills) {
    evidence.push({
      requirement: skill,
      type: "Required Skill",
      ...findRequirementEvidence(skill, candidateData, "Skill"),
    });
  }

  // Preferred skills
  for (const skill of preferredSkills) {
    evidence.push({
      requirement: skill,
      type: "Preferred Skill",
      ...findRequirementEvidence(skill, candidateData, "Skill"),
    });
  }

  // Education
  for (const requirement of educationRequirements) {
    evidence.push({
      requirement,
      type: "Education",
      ...findRequirementEvidence(
        requirement,
        candidateData,
        "Education"
      ),
    });
  }

  // Experience: only evaluate when a positive minimum is specified.
  const minimumExperience = Number(job.minimumExperience ?? 0);

  if (
    Number.isFinite(minimumExperience) &&
    minimumExperience > 0
  ) {
    evidence.push({
      requirement: `${minimumExperience} years of experience`,
      type: "Experience",
      ...findExperienceEvidence(
        candidateData,
        minimumExperience
      ),
    });
  }

  const matchingSkills = evidence
    .filter(
      (item) =>
        item.type === "Required Skill" &&
        item.status === "Evidence Found"
    )
    .map((item) => item.requirement);

  const unverifiedSkills = evidence
    .filter(
      (item) =>
        item.type === "Required Skill" &&
        item.status !== "Evidence Found"
    )
    .map((item) => item.requirement);

  return {
    evidence,
    matchingSkills,
    unverifiedSkills,
  };
}
