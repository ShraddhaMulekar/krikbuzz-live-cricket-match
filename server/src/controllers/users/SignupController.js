import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { UserModel } from "../../models/userModel.js";

export const SignupController = async (req, res) => {
  const { name, email, password, role } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({
      message: "All fields are required",
      status: false,
    });
  }
  if (name.trim().length < 3) {
    return res.status(400).json({
      message: "Name Length at least 3 characters.",
      status: false,
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: "Password Length at least 6 characters.",
      status: false,
    });
  }
  try {
    const existingUser = await UserModel.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists with this email. Please login instead.",
        status: false,
      });
    }

    const saltRounds = Number(process.env.SALT_ROUNDS) || 10;
    const hash = await bcrypt.hash(password, saltRounds);
    const newUser = await UserModel.create({
      name: name.trim(),
      email,
      role: role === "admin" ? "admin" : "fan",
      password: hash,
    });

    const token = jwt.sign(
      { id: newUser._id, role: newUser.role, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(201).json({
      message: "Sign up Successful!",
      status: true,
      token,
      user: newUser,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error in signup Controller.",
      status: false,
    });
  }
};