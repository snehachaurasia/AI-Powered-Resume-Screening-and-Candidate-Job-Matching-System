
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router = express.Router();

// Employer login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body ?? {};

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required."
      });
    }

    const {
      EMPLOYER_USERNAME,
      EMPLOYER_PASSWORD_HASH,
      JWT_SECRET,
      JWT_EXPIRES_IN
    } = process.env;

    if (!EMPLOYER_USERNAME || !EMPLOYER_PASSWORD_HASH || !JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication is not configured."
      });
    }

    const usernameMatches = username.trim() === EMPLOYER_USERNAME;
    const passwordMatches = await bcrypt.compare(
      password,
      EMPLOYER_PASSWORD_HASH
    );

    if (!usernameMatches || !passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password."
      });
    }

    const token = jwt.sign(
      { role: "employer" },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN || "8h" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: { username: EMPLOYER_USERNAME }
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to log in. Please try again."
    });
  }
});

export default router;
