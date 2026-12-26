import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import { createServer } from "http";
import predictionRoutes from "./routes/predictionRoutes.js";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import { startSimulator } from "./services/simulator.js";
import { initializeWebSocket } from "./services/websocket.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import askRoutes from "./routes/askRoutes.js";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
// Security middleware
app.use(helmet());

// CORS configuration
app.use(
    cors({
        origin: "http://localhost:5173"
    })
);

// Body parser
app.use(express.json({ limit: "10kb" }));

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", leaderboardRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/matches", askRoutes);
// Health check API
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

// Home route
app.get("/", (req, res) => {
    res.send("Welcome to Krikbuzz Live API!");
});

const PORT = process.env.PORT || 5000;

// Create HTTP server
const httpServer = createServer(app);

// Start server after MongoDB connects
const startServer = async () => {
    await connectDB();

    // Initialize WebSocket
    initializeWebSocket(httpServer);

    httpServer.listen(PORT, () => {
        console.log(`Krikbuzz API running on port ${PORT}`);
        startSimulator();
    });
};

startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
});
