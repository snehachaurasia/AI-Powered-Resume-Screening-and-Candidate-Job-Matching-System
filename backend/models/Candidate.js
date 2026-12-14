
import mongoose from "mongoose";

// Evidence for each job requirement
const evidenceSchema = new mongoose.Schema(
  {
    requirement: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "Evidence Found",
        "Partial Evidence",
        "Needs Verification",
      ],
      required: true,
    },

    resumeEvidence: {
      type: String,
      default: "",
    },

    explanation: {
      type: String,
      default: "",
    },
  },
  {
    _id: false,
  }
);

// Candidate work experience
const workExperienceSchema = new mongoose.Schema(
  {
    jobTitle: {
      type: String,
      default: "",
    },

    company: {
      type: String,
      default: "",
    },

    duration: {
      type: String,
      default: "",
    },

    responsibilities: {
      type: [String],
      default: [],
    },
  },
  {
    _id: false,
  }
);

// Main candidate schema
const candidateSchema = new mongoose.Schema(
  {
    // Job associated with this candidate
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    candidateName: {
      type: String,
      default: "Unavailable",
    },

    professionalSummary: {
      type: String,
      default: "",
    },

    email: {
      type: String,
      default: "",
    },

    skills: {
      type: [String],
      default: [],
    },

    education: {
      type: [String],
      default: [],
    },

    workExperience: {
      type: [workExperienceSchema],
      default: [],
    },

    experienceYears: {
      type: Number,
      default: null,
      min: 0,
    },

    projects: {
      type: [String],
      default: [],
    },

    certifications: {
      type: [String],
      default: [],
    },

    // Original resume storage details
    resumeFileName: {
      type: String,
      required: true,
    },

    resumeFilePath: {
      type: String,
      required: true,
    },

    // Matching results
    matchingSkills: {
      type: [String],
      default: [],
    },

    unverifiedSkills: {
      type: [String],
      default: [],
    },

    evidence: {
      type: [evidenceSchema],
      default: [],
    },

    // Screening score
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    scoreBreakdown: {
  skills: { type: Number, default: null },
  experience: { type: Number, default: null },
  education: { type: Number, default: null },
  preferred: { type: Number, default: null },
},

    rank: {
      type: Number,
      default: null,
    },

    // Processing information
    processingStatus: {
      type: String,
      enum: [
        "Uploaded",
        "Processing",
        "Completed",
        "Failed",
      ],
      default: "Uploaded",
    },

    processingError: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Efficient job-wise candidate retrieval and ranking
candidateSchema.index({
  jobId: 1,
  matchScore: -1,
});

const Candidate = mongoose.model(
  "Candidate",
  candidateSchema
);

export default Candidate;
