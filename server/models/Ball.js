
import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true
    },

    innings: {
      type: Number,
      required: true,
      default: 1
    },

    seq: {
      type: Number,
      required: true
    },

    over: {
      type: Number,
      required: true
    },

    ball: {
      type: Number,
      required: true
    },

    runs: {
      type: Number,
      default: 0
    },

    extras: {
      type: Number,
      default: 0
    },

    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
      default: "none"
    },

    wicket: {
      type: Boolean,
      default: false
    },

    batsman: {
      type: String,
      default: "Batter"
    },

    bowler: {
      type: String,
      default: "Bowler"
    },

    commentary: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

// Every sequence number must be unique within a match.
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

const Ball = mongoose.model("Ball", ballSchema);

export default Ball;
