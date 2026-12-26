
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { askMatchQuestion } from "../services/askMatch.js";

const router = express.Router();

// Ask questions about a cricket match
router.post("/:id/ask", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const question = req.body.question?.trim();

    if (!question || question.length > 500) {
      return res.status(400).json({
        message: "Question must contain 1-500 characters"
      });
    }

    const answer = await askMatchQuestion(id, question);

    return res.status(200).json({
      matchId: id,
      question,
      answer
    });

  } catch (error) {
    console.error("Ask Match route error:", error.message);

    return res.status(500).json({
      message: "Failed to answer match question"
    });
  }
});

export default router;
