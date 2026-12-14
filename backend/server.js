
import { setServers } from "node:dns";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import multer from "multer";

import jobRoutes from "./routes/jobRoutes.js";
import candidateRoutes from "./routes/candidateRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import authMiddleware from "./middleware/authMiddleware.js";

import Job from "./models/Job.js";
import Candidate from "./models/Candidate.js";



import {
  connectDB,
  getDatabaseStatus,
} from "./config/database.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.use(helmet());

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ],
  })
);

app.use(express.json({ limit: "1mb" }));

// ==========================================
// API RATE LIMITING
// ==========================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);

// ==========================================
// API ROUTES
// ==========================================
// ==========================================
// PUBLIC AUTHENTICATION ROUTE
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// PROTECTED APPLICATION ROUTES
// ==========================================

app.use("/api/jobs", authMiddleware, jobRoutes);
app.use("/api/candidates", authMiddleware, candidateRoutes);
app.use("/api/resumes", authMiddleware, resumeRoutes);

console.log("JOB ROUTES REGISTERED");

// ==========================================
// DASHBOARD STATISTICS API
// ==========================================

app.get("/api/dashboard/stats", authMiddleware, async (req, res) => {
  try {
    const [
      totalScreenings,
      totalCandidates,
      resumesProcessed,
      shortlistReviews,
    ] = await Promise.all([
      Job.countDocuments(),

      Candidate.countDocuments(),

      Candidate.countDocuments({
        processingStatus: "Completed",
      }),

      Candidate.countDocuments({
        processingStatus: "Completed",
        matchScore: { $ne: null },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics retrieved successfully.",
      data: {
        totalScreenings,
        totalCandidates,
        resumesProcessed,
        shortlistReviews,
      },
    });
  } catch (error) {
    console.error("Dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard statistics.",
    });
  }
});

// ==========================================
// SCREENING HISTORY API
// ==========================================

app.get("/api/dashboard/history", async (req, res) => {
  try {
    // Retrieve all saved jobs, newest first.
    const jobs = await Job.find()
      .sort({ createdAt: -1 })
      .select(
        "_id jobTitle status createdAt"
      )
      .lean();

    // Retrieve candidate counts for every job.
    const candidateCounts = await Candidate.aggregate([
      {
        $group: {
          _id: "$jobId",

          totalCandidates: {
            $sum: 1,
          },

          processedCandidates: {
            $sum: {
              $cond: [
                { $eq: ["$processingStatus", "Completed"] },
                1,
                0,
              ],
            },
          },

          failedCandidates: {
            $sum: {
              $cond: [
                { $eq: ["$processingStatus", "Failed"] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    // Create a lookup for candidate counts by job ID.
    const countMap = new Map(
      candidateCounts.map((item) => [
        item._id.toString(),
        {
          totalCandidates: item.totalCandidates,
          processedCandidates: item.processedCandidates,
          failedCandidates: item.failedCandidates,
        },
      ])
    );

    // Combine job details with their candidate counts.
    const history = jobs.map((job) => {
      const counts = countMap.get(job._id.toString()) || {
        totalCandidates: 0,
        processedCandidates: 0,
        failedCandidates: 0,
      };

      return {
        _id: job._id,
        jobTitle: job.jobTitle,
        status: job.status,
        createdAt: job.createdAt,
        ...counts,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Screening history retrieved successfully.",
      totalRecords: history.length,
      data: history,
    });
  } catch (error) {
    console.error("Screening history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve screening history.",
    });
  }
});

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "AI Resume Screening API is running",
  });
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is running",
    services: {
      backend: "Connected",
      database: getDatabaseStatus(),
      groqAI: process.env.GROQ_API_KEY
        ? "API key configured"
        : "Not configured",
    },
  });
});

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ==========================================
// ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "A resume exceeds the 10 MB file size limit."
          : err.code === "LIMIT_FILE_COUNT"
          ? "You can upload a maximum of 20 resumes at a time."
          : err.message,
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// ==========================================
// START SERVER
// ==========================================

async function startServer() {
  try {
    setServers(["8.8.8.8", "8.8.4.4"]);
    console.log("DNS configured successfully.");

    await connectDB();

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("AI RESUME SCREENING BACKEND");
      console.log("--------------------------------");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log(
        `Dashboard: http://localhost:${PORT}/api/dashboard/stats`
      );
      console.log(
        `History: http://localhost:${PORT}/api/dashboard/history`
      );
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error(
      "Application startup failed because MongoDB is unavailable."
    );

    process.exit(1);
  }
}

startServer();
