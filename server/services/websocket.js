
import { WebSocketServer, WebSocket } from "ws";
import Ball from "../models/Ball.js";

let wss;

const clients = new Map();

const sendBall = (ws, ball) => {
  if (ws.readyState !== WebSocket.OPEN) return;

  ws.send(
    JSON.stringify({
      type: "ball",
      seq: ball.seq,
      data: ball
    })
  );
};

export const initializeWebSocket = (server) => {
  wss = new WebSocketServer({
    server,
    path: "/ws"
  });

  console.log("WebSocket server initialized at /ws");

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url, "http://localhost");

    const matchId = url.searchParams.get("matchId") || "demo";

    const sinceValue = Number.parseInt(
      url.searchParams.get("since") || "0",
      10
    );

    const since = Number.isSafeInteger(sinceValue)
      ? Math.max(0, sinceValue)
      : 0;

    const clientState = {
      matchId,
      lastSentSeq: since,
      pending: true,
      queue: []
    };

    clients.set(ws, clientState);

    console.log(`Fan connected to match ${matchId}, since seq ${since}`);

    ws.on("close", () => {
      clients.delete(ws);
      console.log(`Fan disconnected from match ${matchId}`);
    });

    ws.on("error", (error) => {
      console.error("WebSocket client error:", error.message);
      clients.delete(ws);
    });

    try {
      // Load missed balls in increasing sequence order.
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since }
      })
        .sort({ seq: 1 })
        .lean();

      for (const ball of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) return;

        if (ball.seq > clientState.lastSentSeq) {
          sendBall(ws, ball);
          clientState.lastSentSeq = ball.seq;
        }
      }

      // Send live balls that arrived while history was loading.
      clientState.queue.sort((a, b) => a.seq - b.seq);

      for (const ball of clientState.queue) {
        if (ws.readyState !== WebSocket.OPEN) return;

        if (ball.seq > clientState.lastSentSeq) {
          sendBall(ws, ball);
          clientState.lastSentSeq = ball.seq;
        }
      }

      clientState.queue = [];
      clientState.pending = false;

    } catch (error) {
      console.error("WebSocket replay error:", error.message);

      clients.delete(ws);

      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, "Unable to load match data");
      }
    }
  });

  return wss;
};

export const broadcastBall = (ball) => {
  if (!wss) return;

  clients.forEach((clientState, ws) => {
    if (clientState.matchId !== ball.matchId) return;

    if (clientState.pending) {
      clientState.queue.push(ball);
      return;
    }

    if (ball.seq > clientState.lastSentSeq) {
      sendBall(ws, ball);
      clientState.lastSentSeq = ball.seq;
    }
  });
};

export const broadcastChat = (matchId, chatMessage) => {
  if (!wss) return;

  clients.forEach((clientState, ws) => {
    if (
      clientState.matchId === matchId &&
      ws.readyState === WebSocket.OPEN
    ) {
      ws.send(
        JSON.stringify({
          type: "chat",
          data: chatMessage
        })
      );
    }
  });
};
