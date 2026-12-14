
import express from "express";
import { z } from "zod";

import { extractJobRequirements } from "../services/aiExtractor.js";
import Job from "../models/Job.js";

const router = express.Router();

console.log("JOB ROUTES MODULE LOADED");

// ==========================================
// STEP 1: VALIDATE JOB DESCRIPTION
// ==========================================

const jobDescriptionSchema = z.object({
  jobDescription: z
    .string()
    .trim()
    .min(30, "Please enter a job description of at least 30 characters.")
    .max(20000, "Job description cannot exceed 20,000 characters."),
});

// ==========================================
// STEP 2: VALIDATE CONFIRMED REQUIREMENTS
// ==========================================

const createJobSchema = z.object({
  jobDescription: z
    .string()
    .trim()
    .min(30, "Job description must contain at least 30 characters.")
    .max(20000, "Job description cannot exceed 20,000 characters."),

  requirements: z.object({
    job_title: z
      .string()
      .trim()
      .min(1, "Job title is required."),

    required_skills: z
      .array(z.string().trim())
      .default([]),

    preferred_skills: z
      .array(z.string().trim())
      .default([]),

    minimum_experience_years: z
      .number()
      .min(0)
      .nullable()
      .optional()
      .transform((value) => value ?? 0),

    experience_requirements: z
      .array(z.string().trim())
      .default([]),

    education_requirements: z
      .array(z.string().trim())
      .default([]),

    responsibilities: z
      .array(z.string().trim())
      .default([]),

    other_requirements: z
      .array(z.string().trim())
      .default([]),
  }),
});

// ==========================================
// STEP 3: EXTRACT JOB REQUIREMENTS USING GROQ
// POST /api/jobs/extract
// ==========================================

router.post("/extract", async (req, res) => {
  try {
    const validation = jobDescriptionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0].message,
      });
    }

    const { jobDescription } = validation.data;

    const extractedRequirements =
      await extractJobRequirements(jobDescription);

    return res.status(200).json({
      success: true,
      message: "Job requirements extracted successfully.",
      data: extractedRequirements,
      requiresEmployerReview: true,
    });
  } catch (error) {
    console.error("Job extraction error:", error);

    return res.status(502).json({
      success: false,
      message: "Unable to extract job requirements. Please try again.",
    });
  }
});

// ==========================================
// STEP 4: SAVE EMPLOYER-CONFIRMED JOB
// POST /api/jobs
// ==========================================

router.post("/", async (req, res) => {
  try {
    const validation = createJobSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0].message,
        errors: validation.error.issues,
      });
    }

    const { jobDescription, requirements } = validation.data;

    // Save all confirmed requirements in MongoDB
    const newJob = await Job.create({
      jobTitle: requirements.job_title,

      jobDescription,

      requiredSkills: requirements.required_skills,

      preferredSkills: requirements.preferred_skills,

      minimumExperience:
        requirements.minimum_experience_years,

      experienceRequirements:
        requirements.experience_requirements,

      educationRequirements:
        requirements.education_requirements,

      responsibilities:
        requirements.responsibilities,

      otherRequirements:
        requirements.other_requirements,

      status: "Ready",
    });

    return res.status(201).json({
      success: true,
      message: "Job created and saved successfully.",

      data: {
        jobId: newJob._id,
        jobTitle: newJob.jobTitle,
        jobDescription: newJob.jobDescription,

        requiredSkills: newJob.requiredSkills,
        preferredSkills: newJob.preferredSkills,

        minimumExperience: newJob.minimumExperience,
        experienceRequirements: newJob.experienceRequirements,

        educationRequirements: newJob.educationRequirements,
        responsibilities: newJob.responsibilities,
        otherRequirements: newJob.otherRequirements,

        scoringWeights: newJob.scoringWeights,
        status: newJob.status,
        createdAt: newJob.createdAt,
      },
    });
  } catch (error) {
    console.error("Job creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save the job. Please try again.",
    });
  }
});

export default router;
