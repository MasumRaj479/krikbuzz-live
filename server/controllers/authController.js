
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import crypto from "node:crypto";
import PasswordReset from "../models/PasswordReset.js";
import { sendPasswordResetEmail } from "../services/emailService.js";

// Generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );
};

// SIGNUP
export const signup = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters long"
            });
        }

        // Check whether user already exists
        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Always create public signups as fans
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: "fan"
        });

        const token = generateToken(user);

        return res.status(201).json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        console.error("Signup error:", error.message);

        return res.status(500).json({
            message: "Server error during signup"
        });
    }
};

// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Explicitly include password for comparison
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare entered password with stored hash
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user);

        return res.status(200).json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Server error during login"
        });
    }
};

export const forgotPassword = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        message: "Please provide your email address."
      });
    }

    const user = await User.findOne({ email });

    // Always return the same response to avoid revealing
    // whether an email address has an account.
    const successResponse = {
      message: "If an account exists, a password reset email will be sent."
    };

    if (!user) {
      return res.status(200).json(successResponse);
    }

    const rawToken = crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    await PasswordReset.deleteMany({ userId: user._id });

    await PasswordReset.create({
      userId: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    });

    const resetLink =
      `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

    const emailSent = await sendPasswordResetEmail(
      user.email,
      resetLink
    );

    if (!emailSent) {
      await PasswordReset.deleteOne({ tokenHash });
      return res.status(503).json({
        message: "Unable to send reset email. Please try again later."
      });
    }

    return res.status(200).json(successResponse);
  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      message: "Something went wrong. Please try again."
    });
  }
};


export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword || newPassword.length < 8) {
      return res.status(400).json({
        message: "Provide a valid token and a password of at least 8 characters."
      });
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const resetRequest = await PasswordReset.findOne({
      tokenHash,
      used: false,
      expiresAt: { $gt: new Date() }
    });

    if (!resetRequest) {
      return res.status(400).json({
        message: "This password reset link is invalid or expired."
      });
    }

    const user = await User.findById(resetRequest.userId);

    if (!user) {
      return res.status(400).json({
        message: "This password reset link is invalid or expired."
      });
    }

    // Use the same bcrypt import already used by your signup function.
    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    await PasswordReset.deleteMany({ userId: user._id });

    return res.status(200).json({
      message: "Password updated successfully. Please log in again."
    });
  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      message: "Unable to reset password. Please try again."
    });
  }
};
