
import express from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

import Job from "../models/Job.js";
import Candidate from "../models/Candidate.js";

import { extractResumeText } from "../services/resumeParser.js";
import { extractCandidateInformation } from "../services/candidateExtractor.js";
import { matchCandidateToJob } from "../services/matchingEngine.js";
import { calculateCandidateScore } from "../services/scoringEngine.js";
import { rankCandidatesForJob } from "../services/rankingEngine.js";

const router = express.Router();

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
const backendDirectory = path.resolve(currentDirectory, "..");

const uploadDirectory = path.join(
  backendDirectory,
  "uploads",
  "resumes"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = {
  ".pdf": ["application/pdf"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
};

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 20,
  },
});

async function deleteStoredFile(filePath) {
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Unable to delete resume file:", error.message);
    }
  }
}

// ==========================================
// EXPERIENCE CALCULATION
// ==========================================

function parseEmploymentDate(value, isEndDate = false) {
  if (!value) return null;

  const text = value.trim();

  if (/^(present|current|till date|now)$/i.test(text)) {
    return new Date();
  }

  // Supports year-only values such as 2022.
  if (/^\d{4}$/.test(text)) {
    return isEndDate
      ? new Date(Number(text), 11, 31)
      : new Date(Number(text), 0, 1);
  }

  // Supports month and year, for example January 2022 or Jan 2022.
  const monthYearMatch = text.match(
    /^([a-zA-Z]+)\s+(\d{4})$/
  );

  if (monthYearMatch) {
    const monthNames = [
      "january", "february", "march", "april",
      "may", "june", "july", "august",
      "september", "october", "november", "december",
    ];

    const monthText = monthYearMatch[1].toLowerCase();

    const monthIndex = monthNames.findIndex(
      (month) =>
        month === monthText ||
        month.startsWith(monthText)
    );

    if (monthIndex === -1) return null;

    const year = Number(monthYearMatch[2]);

    return isEndDate
      ? new Date(year, monthIndex + 1, 0)
      : new Date(year, monthIndex, 1);
  }

  // Supports standard complete date formats.
  // Ambiguous date formats are not guessed.
  const isoMatch = text.match(
    /^(\d{4})-(\d{2})-(\d{2})$/
  );

  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  return null;
}

function calculateExperienceYears(workExperience = []) {
  const periods = [];

  for (const item of workExperience) {
    const duration = item.duration?.trim();

    if (!duration) continue;

    // Supports:
    // January 2022 - December 2023
    // Jan 2022 - Present
    // 2021 - 2023
    // 2022-01-15 - 2023-12-20

    const match = duration.match(
      /^(.+?)\s*(?:-|–|—|\bto\b)\s*(Present|Current|Till Date|Now|.+)$/i
    );

    if (!match) continue;

    const start = parseEmploymentDate(match[1]);
    const end = parseEmploymentDate(match[2], true);

    if (!start || !end || end < start) continue;

    periods.push({ start, end });
  }

  if (periods.length === 0) {
    return null;
  }

  // Sort employment periods by starting date.
  periods.sort((a, b) => a.start - b.start);

  // Merge overlapping periods to avoid double-counting.
  const mergedPeriods = [];

  for (const period of periods) {
    const lastPeriod =
      mergedPeriods[mergedPeriods.length - 1];

    if (
      lastPeriod &&
      period.start <= lastPeriod.end
    ) {
      if (period.end > lastPeriod.end) {
        lastPeriod.end = period.end;
      }
    } else {
      mergedPeriods.push({
        start: period.start,
        end: period.end,
      });
    }
  }

  const totalMilliseconds = mergedPeriods.reduce(
    (total, period) =>
      total + (period.end - period.start),
    0
  );

  const totalYears =
    totalMilliseconds /
    (365.25 * 24 * 60 * 60 * 1000);

  return Number(totalYears.toFixed(2));
}

// ==========================================
// PREPARE CANDIDATE PROFILE
// ==========================================

function prepareCandidateProfile(candidate) {
  const education = (candidate.education || []).map((item) =>
    [
      item.qualification,
      item.specialization,
      item.institution,
      item.graduation_year,
    ]
      .filter(Boolean)
      .join(" - ")
  );

  const projects = (candidate.projects || []).map((item) =>
    [
      item.project_name,
      item.technologies?.length
        ? `Technologies: ${item.technologies.join(", ")}`
        : "",
      item.description,
    ]
      .filter(Boolean)
      .join(" | ")
  );

  const workExperience = (
    candidate.work_experience || []
  ).map((item) => ({
    jobTitle: item.job_title || "",
    company: item.company || "",
    duration: item.duration || "",
    responsibilities: item.responsibilities || [],
  }));

  return {
    candidateName: candidate.candidate_name || "Unavailable",
    professionalSummary: candidate.professional_summary || "",
    email: "",

    skills: [
      ...new Set([
        ...(candidate.technical_skills || []),
        ...(candidate.professional_skills || []),
      ]),
    ],

    education,

    workExperience,

    experienceYears: calculateExperienceYears(
      workExperience
    ),

    projects,
    certifications: candidate.certifications || [],
  };
}

// ==========================================
// RESUME VALIDATION
// ==========================================

function isValidResume(file) {
  const extension = path.extname(file.originalname).toLowerCase();

  return (
    allowedTypes[extension] &&
    allowedTypes[extension].includes(file.mimetype)
  );
}

// ==========================================
// VIEW / DOWNLOAD ORIGINAL RESUME
// ==========================================

router.get("/:candidateId/resume", async (req, res) => {
  try {
    const { candidateId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(candidateId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid candidate ID.",
      });
    }

    const candidate = await Candidate.findById(candidateId).select(
      "resumeFileName resumeFilePath"
    );

    if (!candidate || !candidate.resumeFilePath) {
      return res.status(404).json({
        success: false,
        message: "Original resume was not found.",
      });
    }

    const resolvedFilePath = path.resolve(
      backendDirectory,
      candidate.resumeFilePath
    );

    const relativePath = path.relative(
      uploadDirectory,
      resolvedFilePath
    );

    if (
      !relativePath ||
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid resume file location.",
      });
    }

    try {
      await fs.promises.access(
        resolvedFilePath,
        fs.constants.R_OK
      );
    } catch {
      return res.status(404).json({
        success: false,
        message: "Original resume file is missing from storage.",
      });
    }

    const extension = path.extname(
      candidate.resumeFileName || resolvedFilePath
    ).toLowerCase();

    const contentTypes = {
      ".pdf": "application/pdf",
      ".docx":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };

    if (!contentTypes[extension]) {
      return res.status(400).json({
        success: false,
        message: "Unsupported resume format.",
      });
    }

    res.setHeader("Content-Type", contentTypes[extension]);

    const disposition =
      extension === ".pdf" ? "inline" : "attachment";

    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename*=UTF-8''${encodeURIComponent(
        candidate.resumeFileName || `resume${extension}`
      )}`
    );

    return res.sendFile(resolvedFilePath, (error) => {
      if (error && !res.headersSent) {
        console.error("Resume delivery error:", error.message);

        res.status(500).json({
          success: false,
          message: "Unable to open the original resume.",
        });
      }
    });
  } catch (error) {
    console.error(
      "Original resume retrieval error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve the original resume.",
    });
  }
});

// ==========================================
// UPLOAD AND SCREEN MULTIPLE RESUMES
// ==========================================

router.post(
  "/upload",
  upload.array("resumes", 20),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please select at least one resume.",
        });
      }

      const { jobId } = req.body;

      if (!jobId || !mongoose.Types.ObjectId.isValid(jobId)) {
        await Promise.all(
          req.files.map((file) => deleteStoredFile(file.path))
        );

        return res.status(400).json({
          success: false,
          message: "A valid jobId is required.",
        });
      }

      const job = await Job.findById(jobId);

      if (!job) {
        await Promise.all(
          req.files.map((file) => deleteStoredFile(file.path))
        );

        return res.status(404).json({
          success: false,
          message: "The selected job was not found.",
        });
      }

      const results = [];

      for (const file of req.files) {
        const resumeFileName = file.originalname;

        const resumeFilePath = path.posix.join(
          "uploads",
          "resumes",
          file.filename
        );

        try {
          if (!isValidResume(file)) {
            await deleteStoredFile(file.path);

            results.push({
              filename: resumeFileName,
              success: false,
              message: "Only valid PDF and DOCX files are supported.",
            });

            continue;
          }

          const extractedText = await extractResumeText(file);

          const extractedCandidate =
            await extractCandidateInformation(extractedText);

          const candidateProfile =
            prepareCandidateProfile(extractedCandidate);

          const matchResult = matchCandidateToJob(
            {
              ...extractedCandidate,
              experienceYears: candidateProfile.experienceYears,
            },
            job
          );

          // Pass the actual calculated experience to the scoring engine.
          const scoreResult = calculateCandidateScore(
            matchResult,
            job,
            candidateProfile
          );

          const savedCandidate = await Candidate.create({
            jobId: job._id,

            ...candidateProfile,

            resumeFileName,
            resumeFilePath,

            matchingSkills: matchResult.matchingSkills,
            unverifiedSkills: matchResult.unverifiedSkills,
            evidence: matchResult.evidence,

            matchScore: scoreResult.matchScore,
            scoreBreakdown: scoreResult.scoreBreakdown,

            processingStatus: "Completed",
            processingError: "",
          });

          results.push({
            filename: resumeFileName,
            success: true,
            message: "Resume screened and candidate saved successfully.",

            candidate: {
              id: savedCandidate._id,
              candidateName: savedCandidate.candidateName,
              experienceYears: savedCandidate.experienceYears,
              matchScore: savedCandidate.matchScore,
              scoreBreakdown: savedCandidate.scoreBreakdown,
              matchingSkills: savedCandidate.matchingSkills,
              unverifiedSkills: savedCandidate.unverifiedSkills,
              processingStatus: savedCandidate.processingStatus,
            },
          });
        } catch (error) {
          console.error(
            `Processing failed for ${resumeFileName}:`,
            error.message
          );

          try {
            const failedCandidate = await Candidate.create({
              jobId: job._id,
              resumeFileName,
              resumeFilePath,
              processingStatus: "Failed",
              processingError: "Unable to process this resume.",
            });

            results.push({
              filename: resumeFileName,
              success: false,
              candidateId: failedCandidate._id,
              message: "Resume stored, but processing failed.",
            });
          } catch (saveError) {
            console.error(
              "Unable to save failed candidate record:",
              saveError.message
            );

            results.push({
              filename: resumeFileName,
              success: false,
              message: "Resume processing and candidate saving failed.",
            });
          }
        }
      }

      // Automatically rank completed candidates.
      const rankings = await rankCandidatesForJob(job._id);

      const rankById = new Map(
        rankings.map((item) => [
          String(item.candidateId),
          item.rank,
        ])
      );

      for (const result of results) {
        if (result.success && result.candidate?.id) {
          result.candidate.rank =
            rankById.get(String(result.candidate.id)) ?? null;
        }
      }

      const successfulFiles = results.filter(
        (item) => item.success
      ).length;

      return res.status(200).json({
        success: true,
        message: "Resume screening process completed.",

        jobId: job._id,
        jobTitle: job.jobTitle,

        summary: {
          totalFiles: results.length,
          successfulFiles,
          failedFiles: results.length - successfulFiles,
        },

        results,
      });
    } catch (error) {
      console.error("Resume upload error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to process uploaded resumes.",
      });
    }
  }
);

export default router;
