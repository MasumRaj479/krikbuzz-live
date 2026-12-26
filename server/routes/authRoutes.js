
import express from "express";

import {
  signup,
  login,
  forgotPassword,
  resetPassword
} from "../controllers/authController.js";
import {
    protect,
    authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.post("/signup", signup);
router.post("/login", login);

// Protected route: logged-in user
router.get("/me", protect, (req, res) => {
    res.status(200).json({
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
});

// Admin-only test route
router.get("/admin-test", protect, authorize("admin"), (req, res) => {
    res.status(200).json({
        message: "Welcome Admin! Access granted."
    });
});

router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

export default router;
