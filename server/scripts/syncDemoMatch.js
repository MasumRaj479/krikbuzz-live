
import dotenv from "dotenv";
import connectDB from "../config/db.js";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";

dotenv.config();

const syncDemoMatch = async () => {
  try {
    await connectDB();

    const stats = await Ball.aggregate([
      { $match: { matchId: "demo" } },
      {
        $group: {
          _id: null,
          lastSeq: { $max: "$seq" },
          runs: { $sum: "$runs" },
          wickets: {
            $sum: { $cond: ["$wicket", 1, 0] }
          },
          legalBalls: { $sum: 1 },
          totalBalls: { $sum: 1 }
        }
      }
    ]);

    if (stats.length === 0) {
      console.log("No existing demo balls found.");
      process.exit(0);
    }

    const result = stats[0];

    await Match.updateOne(
      { matchId: "demo" },
      {
        $set: {
          lastSeq: result.lastSeq,
          runs: result.runs,
          wickets: result.wickets,
          legalBalls: result.legalBalls
        }
      }
    );

    console.log("Demo match synchronized successfully:");
    console.log({
      lastSeq: result.lastSeq,
      runs: result.runs,
      wickets: result.wickets,
      legalBalls: result.legalBalls
    });

    process.exit(0);
  } catch (error) {
    console.error("Synchronization failed:", error.message);
    process.exit(1);
  }
};

syncDemoMatch();
