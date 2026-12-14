
import mongoose from "mongoose";

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function connectDB() {
  const mongoURI = process.env.MONGODB_URI;

  if (!mongoURI) {
    throw new Error("MONGODB_URI is missing from environment variables.");
  }

  let retryDelay = 5000;

  // Listen for MongoDB connection events
  mongoose.connection.on("connected", () => {
    console.log("MongoDB connected successfully.");
  });

  mongoose.connection.on("disconnected", () => {
    console.log("MongoDB disconnected. Attempting reconnection...");
  });

  mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected successfully.");
  });

  mongoose.connection.on("error", (error) => {
    console.error("MongoDB connection error:", error.message);
  });

  // Keep retrying until MongoDB becomes available
  while (mongoose.connection.readyState !== 1) {
    try {
      console.log("Connecting to MongoDB Atlas...");

      await mongoose.connect(mongoURI, {
        serverSelectionTimeoutMS: 15000,
        connectTimeoutMS: 15000,
      });

      console.log("--------------------------------");
      console.log("MONGODB DATABASE CONNECTED");
      console.log("--------------------------------");
      console.log(`Database: ${mongoose.connection.name}`);
      console.log("--------------------------------");

      return;
    } catch (error) {
      console.error("MongoDB connection failed:", error.message);

      console.log(
        `Retrying MongoDB connection in ${retryDelay / 1000} seconds...`
      );

      await delay(retryDelay);

      // Increase retry delay, maximum 30 seconds
      retryDelay = Math.min(retryDelay * 2, 30000);
    }
  }
}

export function getDatabaseStatus() {
  return mongoose.connection.readyState === 1
    ? "Connected"
    : "Disconnected";
}
