
import express from "express";
import Prediction from "../models/Prediction.js";

const router = express.Router();

// Get match leaderboard
router.get("/:id/leaderboard", async (req, res) => {
  try {
    const { id } = req.params;

    const predictions = await Prediction.find({
      matchId: id,
      status: "scored"
    }).populate("userId", "name");

    const leaderboardMap = new Map();

    for (const prediction of predictions) {
      if (!prediction.userId) continue;

      const userId = prediction.userId._id.toString();

      if (!leaderboardMap.has(userId)) {
        leaderboardMap.set(userId, {
          userId,
          name: prediction.userId.name,
          points: 0,
          predictionsCount: 0
        });
      }

      const user = leaderboardMap.get(userId);

      user.points += prediction.points;
      user.predictionsCount += 1;
    }

    const leaderboard = Array.from(
      leaderboardMap.values()
    ).sort((a, b) => b.points - a.points);

    return res.status(200).json({
      matchId: id,
      leaderboard
    });

  } catch (error) {
    console.error("Leaderboard error:", error.message);

    return res.status(500).json({
      message: "Failed to load leaderboard"
    });
  }
});

export default router;
