
import mammoth from "mammoth";
import path from "node:path";
import fs from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse/lib/pdf-parse.js");

export async function extractResumeText(file) {
  const extension = path.extname(file.originalname).toLowerCase();

  // Read the uploaded file from disk
  const fileBuffer = file.buffer
    ? file.buffer
    : await fs.readFile(file.path);

  let extractedText = "";

  if (extension === ".pdf") {
    const result = await pdf(fileBuffer);
    extractedText = result.text;
  } else if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      buffer: fileBuffer,
    });

    extractedText = result.value;
  } else {
    throw new Error("Unsupported resume format.");
  }

  extractedText = extractedText.trim();

  if (!extractedText) {
    throw new Error(
      "No readable text found. This may be a scanned PDF or an empty document."
    );
  }

  return extractedText;
}
