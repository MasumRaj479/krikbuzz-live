
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import { broadcastBall } from "./websocket.js";

const MATCH_ID = "demo";
const BALL_INTERVAL = 3000;

let simulatorTimer = null;
let isGenerating = false;

// Generate a random delivery
const generateDelivery = () => {
  const outcomes = [
    { runs: 0, wicket: false },
    { runs: 1, wicket: false },
    { runs: 2, wicket: false },
    { runs: 3, wicket: false },
    { runs: 4, wicket: false },
    { runs: 6, wicket: false },
    { runs: 0, wicket: true }
  ];

  return outcomes[Math.floor(Math.random() * outcomes.length)];
};

// Generate and save one delivery
export const generateBall = async () => {
  const outcome = generateDelivery();

  const match = await Match.findOneAndUpdate(
    { matchId: MATCH_ID, status: "live" },
    {
      $inc: {
        lastSeq: 1,
        runs: outcome.runs,
        wickets: outcome.wicket ? 1 : 0,
        legalBalls: 1
      }
    },
    { returnDocument: "after" }
  );

  if (!match) {
    console.log("No live demo match found.");
    return null;
  }

  const seq = match.lastSeq;
  const legalBallsBefore = match.legalBalls - 1;

  const currentOver = Math.floor(legalBallsBefore / 6);
  const currentBall = (legalBallsBefore % 6) + 1;

  const ballData = {
    matchId: MATCH_ID,
    innings: match.currentInnings,
    seq,
    over: currentOver,
    ball: currentBall,
    runs: outcome.runs,
    extras: 0,
    extraType: "none",
    wicket: outcome.wicket,
    batsman: "Indian Batter",
    bowler: "Australian Bowler",
    commentary: outcome.wicket
      ? "OUT! The batter has been dismissed."
      : `${outcome.runs} run(s) scored.`
  };

  const savedBall = await Ball.create(ballData);

  // Send the saved delivery to connected fans
  broadcastBall(savedBall);

  console.log(
    `Ball ${seq}: ${outcome.runs} run(s), Wicket: ${outcome.wicket}`
  );

  return savedBall;
};

// Schedule the next delivery
const scheduleNextBall = () => {
  simulatorTimer = setTimeout(async () => {
    if (isGenerating) {
      scheduleNextBall();
      return;
    }

    isGenerating = true;

    try {
      await generateBall();
    } catch (error) {
      console.error("Simulator error:", error.message);
    } finally {
      isGenerating = false;

      if (simulatorTimer !== null) {
        scheduleNextBall();
      }
    }
  }, BALL_INTERVAL);
};

// Start simulator
export const startSimulator = () => {
  if (simulatorTimer !== null) {
    console.log("Simulator is already running.");
    return;
  }

  console.log("Cricket simulator started.");
  scheduleNextBall();
};

// Stop simulator
export const stopSimulator = () => {
  if (simulatorTimer !== null) {
    clearTimeout(simulatorTimer);
    simulatorTimer = null;
    console.log("Cricket simulator stopped.");
  }
};
