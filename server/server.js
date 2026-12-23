
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

dotenv.config();

const app = express();

// Security middleware
app.use(helmet());

// Frontend-backend communication
app.use(cors({
    origin: "http://localhost:5173"
}));

// Parse JSON requests
app.use(express.json());

// Health check API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Welcome route
app.get("/", (req, res) => {
    res.send("Welcome to Krikbuzz Live API!");
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Krikbuzz API running on port ${PORT}`);
});
