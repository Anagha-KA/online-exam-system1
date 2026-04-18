import express from "express";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { User } from "../models/User.js";
import { signToken } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const confirmPassword = String(req.body.confirmPassword || "");
  const mobileNumber = String(req.body.mobileNumber || "").replace(/\D/g, "");

  if (!name || !email || !mobileNumber || !password || !confirmPassword) {
    return res.status(400).json({
      message: "name, email, mobileNumber, password, and confirmPassword are required"
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ message: "Password and confirm password must match" });
  }

  if (mobileNumber.length < 10 || mobileNumber.length > 15) {
    return res.status(400).json({ message: "Please enter a valid mobile number" });
  }

  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ message: "Email already registered" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: uuidv4(),
    name,
    email,
    passwordHash,
    role: "student",
    mobileNumber,
    createdAt: new Date().toISOString()
  };
  await User.create(user);

  res.status(201).json({ message: "Registered successfully" });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).lean();

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signToken(user);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

export default router;
