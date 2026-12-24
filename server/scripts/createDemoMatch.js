
import dotenv from "dotenv";
import connectDB from "../config/db.js";
import Match from "../models/Match.js";

dotenv.config();

const createDemoMatch = async () => {
  try {
    await connectDB();

    const match = await Match.findOneAndUpdate(
      { matchId: "demo" },
      {
        $setOnInsert: {
          matchId: "demo",
          teamA: "India",
          teamB: "Australia",
          status: "live",
          currentInnings: 1,
          runs: 0,
          wickets: 0,
          legalBalls: 0
        }
      },
      {
        new: true,
        upsert: true
      }
    );

    console.log("Demo match ready:");
    console.log(match);

    process.exit(0);
  } catch (error) {
    console.error("Demo match creation failed:", error.message);
    process.exit(1);
  }
};

createDemoMatch();
