
# 🏏 Krikbuzz Live

### Your Real-Time Cricket Match Centre

Krikbuzz Live is a real-time cricket match platform that brings live scores, ball-by-ball commentary, match predictions, leaderboards, fan interaction, and AI-powered match insights together in one place.

**Live Website:** https://krikbuzz-live-xi-seven.vercel.app/

**Backend API:** https://krikbuzz-live-cgci.onrender.com/

---

## ✨ Features

- **Live Scoreboard:** Follow the live India vs Australia demo match with continuously updated scores.
- **Ball-by-Ball Feed:** Track deliveries, runs, wickets, overs, and commentary in real time.
- **Live WebSocket Updates:** Receive match updates without refreshing the page.
- **User Authentication:** Secure signup and login using password hashing and JWT authentication.
- **Match Predictions:** Predict the scoring range for upcoming overs and earn points.
- **Leaderboard:** Compete with other users based on prediction accuracy.
- **Fan Chat:** Interact with other fans through match-based chat.
- **AI Match Assistant:** Ask questions about the ongoing match using Gemini AI.
- **AI Commentary:** Generate contextual commentary based on match events.
- **Content Moderation:** AI-assisted moderation for fan chat.
- **Forgot Password:** Reset account passwords using email-based reset links.
- **Responsive Interface:** Designed for desktop and mobile devices.

---

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Axios
- Lucide React

### Backend
- Node.js
- Express.js
- REST APIs
- WebSockets
- JWT Authentication
- bcrypt

### Database
- MongoDB Atlas
- Mongoose

### Artificial Intelligence
- Google Gemini API
- AI-generated match commentary
- AI-powered match question answering
- AI-assisted chat moderation

### Deployment
- Vercel – Frontend
- Render – Backend
- MongoDB Atlas – Database

---

## 🏗️ Application Architecture

The application follows a client-server architecture.

1. The React frontend communicates with the Express backend through REST APIs.
2. MongoDB stores users, matches, deliveries, predictions, and chat messages.
3. WebSockets provide real-time match and chat updates.
4. The cricket simulator generates match events and updates the database.
5. Gemini AI provides match insights, commentary, and chat moderation.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for further details.

---

## 🚀 Getting Started

### Prerequisites

Install the following:

- Node.js
- npm
- Git
- MongoDB Atlas account
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/MasumRaj479/krikbuzz-live.git
```

### 2. Navigate to the project

```bash
cd krikbuzz-live
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure backend environment variables

Create a `.env` file inside the `server` directory.

Add the following variables with your own credentials:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=1d
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
RESEND_API_KEY=your_resend_api_key
```

Never commit your `.env` file or expose your credentials publicly.

### 5. Start the backend

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 6. Install frontend dependencies

Open another terminal:

```bash
cd client
npm install
```

### 7. Configure frontend environment variables

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
VITE_WS_URL=ws://localhost:5000/ws
```

### 8. Start the frontend

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

---

## 🔌 API Overview

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/matches` | Retrieve matches |
| GET | `/api/matches/:id/balls` | Retrieve ball history |
| POST | `/api/matches/:id/predictions` | Submit a prediction |
| GET | `/api/matches/:id/leaderboard` | Retrieve leaderboard |
| POST | `/api/matches/:id/chat` | Send a chat message |
| POST | `/api/matches/:id/ask` | Ask the AI match assistant |
| POST | `/api/matches/:id/simulate` | Trigger match simulation (admin) |

### WebSocket

Connect to:

```text
/ws?matchId=demo&since=0
```

The WebSocket connection delivers real-time match events and supports replay from a previous sequence number.

---

## 🎯 Prediction System

Users predict the scoring range for an upcoming over.

Available prediction buckets:

- 0–5 runs
- 6–10 runs
- 11+ runs

Points are awarded based on prediction accuracy:

- Exact prediction: 10 points
- Adjacent prediction: 3 points
- Incorrect prediction: 0 points

The leaderboard ranks participants according to their accumulated prediction points.

---

## 🤖 AI Integration

Google Gemini powers several intelligent features:

- Context-aware match commentary.
- Match-related question answering using available match information.
- AI-assisted moderation of fan messages.

AI responses are generated using relevant match data and user input.

---

## 🌐 Production Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

Production URLs:

- Website: https://krikbuzz-live-xi-seven.vercel.app/
- Backend: https://krikbuzz-live-cgci.onrender.com/
- Health Check: https://krikbuzz-live-cgci.onrender.com/api/health

---

## 🔐 Security

- Password hashing with bcrypt.
- JWT-based authentication.
- Protected routes for authenticated actions.
- Environment variables for sensitive credentials.
- Helmet security middleware.
- CORS configuration for authorized frontend origins.
- Chat validation, rate limiting, and AI-assisted moderation.

---

## 👨‍💻 Author

**Masum Raj**

B.Tech – Computer Science and Engineering  
Sikkim Manipal Institute of Technology

GitHub: https://github.com/MasumRaj479

---

## 📄 License

This project is developed as a software engineering project. Add an explicit open-source license before permitting reuse or redistribution.
