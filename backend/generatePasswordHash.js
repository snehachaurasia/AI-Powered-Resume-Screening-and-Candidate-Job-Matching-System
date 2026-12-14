
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import readline from "node:readline";

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Enter your employer password: ", async (password) => {
  try {
    const hash = await bcrypt.hash(password, 12);

    console.log("\nGenerated hash:");
    console.log(hash);

    const isValid = await bcrypt.compare(password, hash);

    console.log("\nPassword verification:", isValid);
    console.log("Hash length:", hash.length);

    console.log("\nCopy the generated hash into your .env file.");
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    rl.close();
  }
});
