
import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },

    jobDescription: {
      type: String,
      required: true,
      trim: true,
    },

    requiredSkills: {
      type: [String],
      default: [],
    },

    preferredSkills: {
      type: [String],
      default: [],
    },

    minimumExperience: {
      type: Number,
      default: 0,
      min: 0,
    },

    experienceRequirements: {
      type: [String],
      default: [],
    },

    educationRequirements: {
      type: [String],
      default: [],
    },

    responsibilities: {
      type: [String],
      default: [],
    },

    otherRequirements: {
      type: [String],
      default: [],
    },

    scoringWeights: {
      skills: {
        type: Number,
        default: 50,
      },
      experience: {
        type: Number,
        default: 25,
      },
      education: {
        type: Number,
        default: 15,
      },
      preferred: {
        type: Number,
        default: 10,
      },
    },

    status: {
      type: String,
      enum: ["Draft", "Ready", "Screening"],
      default: "Draft",
    },
  },
  {
    timestamps: true,
  }
);

const Job = mongoose.model("Job", jobSchema);

export default Job;
