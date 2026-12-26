
import express from "express";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import Prediction from "../models/Prediction.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Submit a prediction for the next over
router.post("/:id/predictions", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { innings, over, bucket } = req.body;

    if (
      !Number.isInteger(innings) ||
      !Number.isInteger(over) ||
      over < 0 ||
      !["0-5", "6-10", "11+"].includes(bucket)
    ) {
      return res.status(400).json({
        message: "Invalid prediction details"
      });
    }

    const match = await Match.findOne({ matchId: id });

    if (!match || match.status !== "live") {
      return res.status(404).json({
        message: "Live match not found"
      });
    }

    if (innings !== match.currentInnings) {
      return res.status(400).json({
        message: "Invalid innings"
      });
    }

    // Find the next over that has not started yet
    const nextOver = Math.ceil(match.legalBalls / 6);

    if (over !== nextOver) {
      return res.status(400).json({
        message: `Predict for the upcoming over: ${nextOver}`
      });
    }

    // Lock predictions once the first ball of that over exists
    const overStarted = await Ball.exists({
      matchId: id,
      innings,
      over
    });

    if (overStarted) {
      return res.status(400).json({
        message: "Predictions are locked because this over has started"
      });
    }

    const prediction = await Prediction.create({
      matchId: id,
      userId: req.user._id,
      innings,
      over,
      bucket
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already predicted for this over"
      });
    }

    console.error("Prediction error:", error.message);

    return res.status(500).json({
      message: "Failed to submit prediction"
    });
  }
});

export default router;
