import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"
import { UserModel } from "../../models/userModel.js";

export const LogInController = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      message: "email & password both are required!",
      status: false,
    });
  }

  try {
    const user = await UserModel.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "You are not registered. Please Sign in now!",
        status: false,
      });
    }

    bcrypt.compare(password, user.password, function (err, result) {
      if (err) {
        return res.status(500).json({
          message: "Password is required.",
          status: false,
          err,
        });
      }

      if (!result) {
        return res.status(401).json({
          message: "Invalid password!",
          status: false,
        });
      }

      const payload = {
        id: user._id,
        role: user.role,
        email: user.email
      };

      let token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: "7d",
      });

      return res.status(200).json({
        message: "Log in successful!",
        status: true,
        user,
        token,
      });
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error in Log in Controller.",
      status: false,
      error: error,
    });
  }
};