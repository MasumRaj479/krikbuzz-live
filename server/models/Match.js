
import mongoose from "mongoose";

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      default: "demo"
    },
    teamA: {
      type: String,
      required: true,
      default: "India"
    },
    teamB: {
      type: String,
      required: true,
      default: "Australia"
    },
    status: {
      type: String,
      enum: ["scheduled", "live", "completed"],
      default: "live"
    },
    currentInnings: {
      type: Number,
      default: 1
    },
    runs: {
      type: Number,
      default: 0
    },
    wickets: {
      type: Number,
      default: 0
    },
    legalBalls: {
      type: Number,
      default: 0
    },
    lastSeq: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

const Match = mongoose.model("Match", matchSchema);

export default Match;
