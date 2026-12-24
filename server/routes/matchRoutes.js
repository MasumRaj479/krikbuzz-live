
import express from "express";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";

const router = express.Router();

// GET all matches
router.get("/", async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    res.status(200).json({ matches });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch matches",
      error: error.message
    });
  }
});

// GET ball history after a sequence number
router.get("/:id/balls", async (req, res) => {
  try {
    const { id } = req.params;

    const since = Number(req.query.since ?? 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        message: "since must be a non-negative integer"
      });
    }

    const match = await Match.findOne({ matchId: id });

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    const balls = await Ball.find({
      matchId: id,
      seq: { $gt: since }
    })
      .sort({ seq: 1 })
      .lean();

    res.status(200).json({ balls });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch ball history",
      error: error.message
    });
  }
});

export default router;
