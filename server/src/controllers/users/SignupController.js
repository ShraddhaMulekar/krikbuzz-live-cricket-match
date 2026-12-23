import bcrypt from "bcrypt";
import { UserModel } from "../../models/userModel.js";
import jwt from "jsonwebtoken"

export const SignupController = async (req, res) => {
  const { name, email, password } = req.body||{};

  if (!name || !email || !password) {
    return res.status(400).json({
      message: "All fields are required",
      status: false,
    });
  }
  if(name.trim().length < 3){
    return res.status(400).json({
        message:"Name Length at least 3 characters.",
        status: false
    })
  }

  if(password.length < 6){
    return res.status(400).json({
        message:"Password Length at least 6 characters.",
        status: false
    })
  }
  try {
    const existingUser = await UserModel.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists with this email. Please login instead.",
        status: false,
      });
    }

    bcrypt.hash(password, Number(process.env.SALT_ROUNDS), function (err, hash) {
      if (err) {
        console.log({err})
        return res.status(500).json({
          message: "Error hashing password",
          status: false,
          error: err,
        });
      }

      const newUser = new UserModel({
        name,
        email,
        password: hash,
      });
      newUser.save()

      const token = jwt.sign(
        { id: newUser._id, role: newUser.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      )

      return res.status(201).json({
        message: "Sign up Successful!",
        status: true,
        user: newUser,
        token
      });
    });
  } catch (error) {
    res.status(500).json({
      message: "Error in signup Controller.",
      status: false,
      error: error,
    });
  }
};
