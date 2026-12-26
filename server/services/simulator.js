
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import Prediction from "../models/Prediction.js";
import { broadcastBall } from "./websocket.js";
import { generateCommentary } from "./aiCommentary.js";

const MATCH_ID = "demo";

// Restore to 3000 ms for the required one delivery every 3 seconds
const BALL_INTERVAL = 40000;

let simulatorTimer = null;
let isGenerating = false;

// Score predictions after an over is completed
const scoreCompletedOver = async (matchId, innings, over) => {
  const balls = await Ball.find({
    matchId,
    innings,
    over
  }).lean();

  const totalRuns = balls.reduce(
    (total, ball) => total + ball.runs + ball.extras,
    0
  );

  const actualBucket =
    totalRuns <= 5 ? "0-5" :
    totalRuns <= 10 ? "6-10" :
    "11+";

  const bucketOrder = ["0-5", "6-10", "11+"];

  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    status: "pending"
  });

  for (const prediction of predictions) {
    const difference = Math.abs(
      bucketOrder.indexOf(prediction.bucket) -
      bucketOrder.indexOf(actualBucket)
    );

    prediction.points =
      difference === 0 ? 10 :
      difference === 1 ? 3 : 0;

    prediction.status = "scored";

    await prediction.save();
  }

  console.log(
    `Over ${over} completed: ${totalRuns} runs. Actual bucket: ${actualBucket}`
  );
};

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

  // Save delivery to MongoDB
  const savedBall = await Ball.create(ballData);

  // Broadcast immediately without waiting for Gemini
  broadcastBall(savedBall);

  // Generate AI commentary independently in the background
  generateCommentary(ballData)
    .then(async (commentary) => {
      if (!commentary) return;

      await Ball.updateOne(
        { matchId: MATCH_ID, seq },
        { $set: { commentary } }
      );

      console.log(
        `AI Commentary for ball ${seq}: ${commentary}`
      );
    })
    .catch((error) => {
      console.error(
        "Background commentary error:",
        error.message
      );
    });

  // Score predictions after every six legal deliveries
  if (match.legalBalls % 6 === 0) {
    const completedOver = Math.floor(
      (match.legalBalls - 1) / 6
    );

    await scoreCompletedOver(
      MATCH_ID,
      match.currentInnings,
      completedOver
    );
  }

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
