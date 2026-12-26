
import express from "express";
import ChatMessage from "../models/ChatMessage.js";
import { protect } from "../middleware/authMiddleware.js";
import { broadcastChat } from "../services/websocket.js";
import { moderateMessage } from "../services/aiModeration.js";

const router = express.Router();

// Store recent message timestamps for rate limiting
const messageTimestamps = new Map();

router.post("/:id/chat", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const text = req.body.text?.trim();

    if (!text || text.length > 500) {
      return res.status(400).json({
        message: "Message must contain 1-500 characters"
      });
    }

    // Gemini AI moderation
    const moderationResult = await moderateMessage(text);

    if (moderationResult === "BLOCK") {
      return res.status(422).json({
        message: "Message rejected by AI moderation"
      });
    }

    if (moderationResult === "ERROR") {
      return res.status(503).json({
        message: "AI moderation is temporarily unavailable. Please try again."
      });
    }

    // Limit each user to 5 messages in 10 seconds
    const userId = req.user._id.toString();
    const now = Date.now();

    const recentMessages = (
      messageTimestamps.get(userId) || []
    ).filter((time) => now - time < 10000);

    if (recentMessages.length >= 5) {
      return res.status(429).json({
        message: "Rate limit exceeded. Try again later."
      });
    }

    recentMessages.push(now);
    messageTimestamps.set(userId, recentMessages);

    // Save approved message
    const chatMessage = await ChatMessage.create({
      matchId: id,
      userId: req.user._id,
      text
    });

    const populatedMessage = await chatMessage.populate(
      "userId",
      "name"
    );

    // Broadcast approved message to connected fans
    broadcastChat(id, {
      _id: populatedMessage._id,
      user: populatedMessage.userId.name,
      text: populatedMessage.text,
      createdAt: populatedMessage.createdAt
    });

    return res.status(201).json({
      message: "Chat message sent successfully",
      chat: populatedMessage
    });

  } catch (error) {
    console.error("Chat error:", error.message);

    return res.status(500).json({
      message: "Failed to send chat message"
    });
  }
});

export default router;
