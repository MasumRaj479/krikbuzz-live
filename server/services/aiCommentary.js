
import { GoogleGenAI } from "@google/genai";

export const generateCommentary = async (ball) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.error("Gemini API key missing for commentary.");
      return null;
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
You are a professional cricket commentator.

Generate exactly ONE short, exciting commentary sentence
for this delivery.

Use ONLY the facts provided below.
Do not invent player names, match situations, statistics,
or events that are not included in the data.

Delivery data:
Runs: ${ball.runs}
Wicket: ${ball.wicket}
Over: ${ball.over}
Ball: ${ball.ball}
Batsman: ${ball.batsman}
Bowler: ${ball.bowler}
Extras: ${ball.extras}

Return only the commentary sentence.
`
    });

    const commentary = response.text?.trim();

    return commentary || null;

  } catch (error) {
    console.error("AI commentary error:", error.message);
    return null;
  }
};
