
# Krikbuzz Live – System Architecture

## 1. Overview

Krikbuzz Live is a real-time cricket match platform built using a client-server architecture.

It combines a React frontend, Node.js and Express backend, MongoDB database, WebSocket communication, and Google Gemini AI integration.

The system provides live match updates, ball-by-ball commentary, predictions, leaderboard functionality, fan chat, and AI-powered match assistance.

## 2. High-Level Architecture

```text
                 USERS
                   |
                   v
          REACT FRONTEND
              (Vercel)
                   |
          HTTPS REST APIs
                   |
          WebSocket Connection
                   |
                   v
          EXPRESS BACKEND
              (Render)
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
   AUTHENTICATION MATCH APIs  AI SERVICES
       |           |           |
       |           v           v
       |       SIMULATOR    GOOGLE GEMINI
       |           |
       +-----------+
                   |
                   v
              MONGODB
            (Atlas Cloud)
```

## 3. Frontend Architecture

The frontend is developed using React and Vite.

Responsibilities:

- Display the live cricket scoreboard.
- Render ball-by-ball match information.
- Handle user signup and login.
- Submit match predictions.
- Display leaderboard rankings.
- Provide fan chat functionality.
- Communicate with the AI match assistant.
- Maintain real-time updates through WebSockets.
- Provide a responsive interface for desktop and mobile users.

The frontend communicates with the backend through Axios-based HTTP requests and WebSocket connections.

Production frontend:

https://krikbuzz-live-xi-seven.vercel.app/

## 4. Backend Architecture

The backend is built using Node.js and Express.js.

It manages:

- Authentication and authorization.
- Match information and cricket simulation.
- Ball event storage.
- Prediction submission and scoring.
- Leaderboard generation.
- Fan chat and message moderation.
- AI match question answering.
- WebSocket communication.

The backend is divided into routes, controllers, models, middleware, configuration, and services.

## 5. Database Design

MongoDB Atlas is used for persistent storage.

### User

Stores user account information, including:

- Name
- Email
- Hashed password
- Role

Passwords are hashed before storage.

### Match

Stores match information:

- Match ID
- Team A
- Team B
- Current innings
- Runs
- Wickets
- Legal balls
- Last event sequence
- Match status

### Ball

Stores individual delivery events:

- Match ID
- Innings
- Sequence number
- Over and ball number
- Runs
- Extras
- Wicket information
- Batsman and bowler
- Commentary

Each match event has a sequence number to support ordered updates and replay.

### Prediction

Stores user predictions:

- Match ID
- User ID
- Innings
- Over
- Predicted scoring bucket
- Points
- Prediction status

A unique constraint prevents duplicate predictions for the same user, match, innings, and over.

### ChatMessage

Stores fan chat messages with:

- Match ID
- User ID
- Message text
- Creation timestamp

### PasswordReset

Stores hashed password-reset tokens, expiry information, and token usage status.

## 6. Real-Time Match Engine

The cricket simulator runs as a backend service.

Its responsibilities include:

1. Generate a delivery event.
2. Calculate runs, extras, and wickets.
3. Update the match score.
4. Persist the ball event in MongoDB.
5. Update the match's sequence number.
6. Broadcast the event through WebSockets.
7. Generate contextual AI commentary where applicable.
8. Score completed-over predictions.

The simulator uses a timed execution mechanism to generate events continuously.

The demo match uses the match ID:

`demo`

The event sequence allows clients to reconnect and retrieve missed deliveries.

## 7. WebSocket Architecture

WebSockets provide real-time communication between the backend and frontend.

Connection format:

```text
/ws?matchId=demo&since=0
```

The system supports:

- Live ball event broadcasting.
- Match-specific connections.
- Sequence-based event replay.
- Reconnection after temporary network interruptions.
- Fan chat broadcasting.

The sequence-based mechanism helps prevent missed or duplicated match events when reconnecting.

## 8. Prediction and Scoring System

Users predict the total runs expected in an upcoming over.

Available buckets:

- 0–5 runs
- 6–10 runs
- 11+ runs

After an over is completed, the system compares the actual runs against submitted predictions.

Scoring:

| Prediction Result | Points |
|---|---:|
| Exact bucket | 10 |
| Adjacent bucket | 3 |
| Incorrect bucket | 0 |

The leaderboard aggregates prediction points by user and ranks participants.

## 9. AI Integration

Google Gemini is integrated into the backend through dedicated AI services.

### AI Commentary

Generates short contextual commentary based on match events.

### Ask Match

Provides answers to match-related questions using available match information, including recent deliveries and current score context.

### Chat Moderation

Evaluates submitted fan messages for inappropriate content before allowing them into the chat system.

The backend handles AI failures and validation to prevent unsupported responses from being treated as verified match facts.

## 10. Authentication and Security

The authentication system uses:

- bcrypt for password hashing.
- JSON Web Tokens for authentication.
- Protected backend routes.
- Role-based authorization for administrative operations.
- Password-reset tokens with expiration.
- Helmet security middleware.
- Environment-based configuration.
- CORS restrictions for authorized frontend origins.
- Request validation and chat rate limiting.

Sensitive values such as database credentials and API keys are stored in environment variables rather than source code.

## 11. Deployment Architecture

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| AI | Google Gemini |

Production frontend:

https://krikbuzz-live-xi-seven.vercel.app/

Production backend:

https://krikbuzz-live-cgci.onrender.com/

Health endpoint:

https://krikbuzz-live-cgci.onrender.com/api/health

## 12. Application Workflow

### User Authentication

1. User opens the application.
2. User registers or logs in.
3. Backend validates credentials.
4. JWT is issued after successful authentication.
5. Protected operations use the authentication token.

### Live Match Updates

1. The simulator generates a delivery.
2. Match statistics are updated.
3. The event is stored in MongoDB.
4. The backend broadcasts the event.
5. Connected frontend clients update their scoreboard and ball feed.

### Match Predictions

1. Authenticated users submit predictions.
2. Backend validates the prediction.
3. The prediction is stored in MongoDB.
4. Completed-over results are evaluated.
5. Points are calculated.
6. The leaderboard reflects updated scores.

### AI Match Assistance

1. User submits a match-related question.
2. Backend retrieves relevant match context.
3. Gemini generates an answer.
4. Backend returns the response to the frontend.

## 13. Future Improvements

Potential future enhancements include:

- Integration with official live cricket data providers.
- Multiple simultaneous live matches.
- Persistent chat history retrieval.
- Advanced player and team statistics.
- Improved prediction analytics.
- Notifications for important match events.
- Production email-domain verification.
- Automated testing and monitoring.
