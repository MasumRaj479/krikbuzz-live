
import { GoogleGenAI } from "@google/genai";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";

export const askMatchQuestion = async (matchId, question) => {
  try {
    // Get current match information from MongoDB
    const match = await Match.findOne({ matchId }).lean();

    if (!match) {
      return "Match data is not available.";
    }

    // Get the latest saved deliveries
    const balls = await Ball.find({ matchId })
      .sort({ seq: -1 })
      .limit(30)
      .lean();

    const recentBalls = balls.reverse().map((ball) => ({
      seq: ball.seq,
      over: ball.over,
      ball: ball.ball,
      runs: ball.runs,
      extras: ball.extras,
      wicket: ball.wicket
    }));

    // Calculate run rate using legal deliveries
    const oversCompleted = Math.floor(match.legalBalls / 6);
    const ballsRemaining = match.legalBalls % 6;

    const oversText = `${oversCompleted}.${ballsRemaining}`;

    const runRate = match.legalBalls > 0
      ? (match.runs / (match.legalBalls / 6)).toFixed(2)
      : "0.00";

    const matchContext = {
      teamA: match.teamA,
      teamB: match.teamB,
      runs: match.runs,
      wickets: match.wickets,
      overs: oversText,
      runRate,
      recentBalls
    };

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return "AI service is currently unavailable.";
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
You are an AI cricket match assistant.

Answer the fan's question using ONLY the match data below.

Rules:
1. Never invent scores, statistics, players, or events.
2. If the requested information is missing, clearly say it is unavailable.
3. Keep answers short and easy to understand.
4. Do not use outside cricket knowledge as match facts.

MATCH DATA:
${JSON.stringify(matchContext)}

FAN QUESTION:
${question}

Answer:
`
    });

    return response.text?.trim() ||
      "Sorry, I could not generate an answer.";

  } catch (error) {
    console.error("Ask Match error:", error.message);
    return "Sorry, the AI match assistant is temporarily unavailable.";
  }
};
