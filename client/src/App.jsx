
import { useEffect, useState } from "react";

function App() {
  const [match, setMatch] = useState(null);
  const [recentBalls, setRecentBalls] = useState([]);
  const [connection, setConnection] = useState("Connecting...");
  const [error, setError] = useState("");

  useEffect(() => {
    let socket;
    let reconnectTimer;
    let stopped = false;
    let lastSeq = 0;

    const connectWebSocket = () => {
      if (stopped) return;

      setConnection("Connecting...");

      socket = new WebSocket(
        `ws://localhost:5000/ws?matchId=demo&since=${lastSeq}`
      );

      socket.onopen = () => {
        setConnection("Live");
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          if (message.type !== "ball") return;

          const ball = message.data;

          if (ball.seq <= lastSeq) return;

          lastSeq = ball.seq;

          setMatch((previous) => {
            if (!previous) return previous;

            return {
              ...previous,
              runs: previous.runs + ball.runs + ball.extras,
              wickets: previous.wickets + (ball.wicket ? 1 : 0),
              legalBalls: previous.legalBalls + 1,
              lastSeq: ball.seq
            };
          });

          setRecentBalls((previous) =>
            [ball, ...previous].slice(0, 10)
          );
        } catch (err) {
          console.error("Invalid WebSocket message:", err);
        }
      };

      socket.onclose = () => {
        if (!stopped) {
          setConnection("Reconnecting...");
          reconnectTimer = setTimeout(connectWebSocket, 2000);
        }
      };

      socket.onerror = () => {
        setConnection("Connection error");
      };
    };

    const start = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/matches"
        );

        if (!response.ok) {
          throw new Error("Unable to fetch match");
        }

        const data = await response.json();

        const demoMatch = data.matches.find(
          (item) => item.matchId === "demo"
        );

        if (!demoMatch) {
          throw new Error("Demo match not found");
        }

        lastSeq = demoMatch.lastSeq;
        setMatch(demoMatch);
        setError("");

        connectWebSocket();
      } catch (err) {
        setError(err.message);
      }
    };

    start();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.close();
      }
    };
  }, []);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#101820",
      color: "white",
      padding: "30px",
      fontFamily: "Arial"
    }}>
      <h1>Krikbuzz Live</h1>
      <p>Live Cricket Match Centre</p>

      <p>
        Connection:{" "}
        <strong style={{
          color: connection === "Live" ? "#22c55e" : "#facc15"
        }}>
          {connection}
        </strong>
      </p>

      {error && <p>{error}</p>}

      {!match && !error && <p>Loading match...</p>}

      {match && (
        <>
          <div style={{
            background: "#1e293b",
            padding: "25px",
            borderRadius: "12px",
            maxWidth: "500px"
          }}>
            <p>LIVE MATCH</p>
            <h2>{match.teamA} vs {match.teamB}</h2>

            <h1>{match.runs}/{match.wickets}</h1>

            <h3>
              Overs: {Math.floor(match.legalBalls / 6)}.
              {match.legalBalls % 6}
            </h3>

            <p>Latest sequence: {match.lastSeq}</p>
          </div>

          <div style={{
            marginTop: "25px",
            maxWidth: "500px"
          }}>
            <h2>Live Ball-by-Ball</h2>

            {recentBalls.length === 0 && (
              <p>Waiting for the next delivery...</p>
            )}

            {recentBalls.map((ball) => (
              <div
                key={ball.seq}
                style={{
                  background: "#1e293b",
                  padding: "12px",
                  marginBottom: "8px",
                  borderRadius: "8px"
                }}
              >
                <strong>
                  Over {ball.over}.{ball.ball}
                </strong>
                {" — "}
                {ball.wicket
                  ? "WICKET!"
                  : `${ball.runs + ball.extras} run(s)`}
                <small style={{ display: "block", color: "#94a3b8" }}>
                  {ball.commentary} | Seq: {ball.seq}
                </small>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default App;
