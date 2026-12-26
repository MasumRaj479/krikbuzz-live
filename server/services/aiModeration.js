
import { GoogleGenAI } from "@google/genai";

export const moderateMessage = async (message) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.error("GEMINI_API_KEY is missing from environment.");
      return "ERROR";
    }

    // Create the Gemini client when moderation is requested
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
You are a cricket fan chat moderator.

Decide whether this message contains threats, targeted harassment,
hate speech, or severe abusive language.

Return ONLY one word:
SAFE or BLOCK.

Message: ${JSON.stringify(message)}
`
    });

    const decision = response.text?.trim().toUpperCase();

    return decision === "SAFE" ? "SAFE" : "BLOCK";

  } catch (error) {
    console.error("AI moderation error:", error.message);
    return "ERROR";
  }
};
