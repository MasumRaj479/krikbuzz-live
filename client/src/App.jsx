import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Activity, Bell, ChevronRight, CircleUserRound,
  Clock3, LogOut, MessageCircle, Send, Shield,
  Sparkles, Target, Trophy, X
} from "lucide-react";
import "./App.css";
import ResetPassword from "./ResetPassword";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const WS = import.meta.env.VITE_WS_URL || "ws://localhost:5000/ws";
const MATCH_ID = "demo";

function MainApp() {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [chat, setChat] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [connection, setConnection] = useState("Connecting");
  const [modal, setModal] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [bucket, setBucket] = useState("6-10");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [initialSequence, setInitialSequence] = useState(null);

  const headers = token
    ? { Authorization: `Bearer ${token}` }
    : {};

  const notify = (text) => {
    setNotice(text);
    setTimeout(() => setNotice(""), 4000);
  };

  const loadMatch = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/matches`);
      const matches = Array.isArray(response.data)
        ? response.data
        : response.data.matches;

      const found = matches?.find((item) => item.matchId === MATCH_ID);

      if (!found) return;

      setMatch(found);
      setInitialSequence((previous) =>
        previous === null ? found.lastSeq || 0 : previous
      );

      const history = await axios.get(
        `${API}/matches/${MATCH_ID}/balls?since=${Math.max(
          0,
          found.lastSeq - 30
        )}`
      );

      setBalls(history.data.balls || []);
    } catch (error) {
      console.error("Match loading failed:", error);
    }
  }, []);

  const loadLeaderboard = useCallback(async () => {
    try {
      const response = await axios.get(
        `${API}/matches/${MATCH_ID}/leaderboard`
      );

      setLeaderboard(response.data.leaderboard || []);
    } catch (error) {
      console.error("Leaderboard loading failed:", error);
    }
  }, []);

  useEffect(() => {
    loadMatch();
    loadLeaderboard();
  }, [loadMatch, loadLeaderboard]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    axios.get(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => setUser(res.data.user || res.data))
      .catch(() => {
        localStorage.removeItem("token");
        setToken("");
        setUser(null);
      });
  }, [token]);

  // Connect once the initial match sequence has loaded.
  useEffect(() => {
    if (initialSequence === null) return;

    const socket = new WebSocket(
      `${WS}?matchId=${MATCH_ID}&since=${initialSequence}`
    );

    socket.onopen = () => setConnection("Live");
    socket.onclose = () => setConnection("Reconnecting");
    socket.onerror = () => setConnection("Connection error");

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);

        if (payload.type === "ball") {
          const ball = payload.data;

          setBalls((previous) => {
            if (previous.some((item) => item.seq === ball.seq)) {
              return previous;
            }
            return [ball, ...previous].slice(0, 40);
          });

          setMatch((previous) => {
            if (!previous || ball.seq <= (previous.lastSeq || 0)) {
              return previous;
            }

            return {
              ...previous,
              runs: (previous.runs || 0) +
                (ball.runs || 0) + (ball.extras || 0),
              wickets: (previous.wickets || 0) +
                (ball.wicket ? 1 : 0),
              legalBalls: (previous.legalBalls || 0) + (
                ball.extraType === "wide" ||
                ball.extraType === "no-ball" ? 0 : 1
              ),
              lastSeq: ball.seq
            };
          });

          loadLeaderboard();
        }

        if (payload.type === "chat") {
          setChat((previous) => {
            if (previous.some(
              (item) => item._id === payload.data._id
            )) {
              return previous;
            }

            return [...previous, payload.data].slice(-50);
          });
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    };

    return () => socket.close();
  }, [initialSequence, loadLeaderboard]);

  const login = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const endpoint =
        authMode === "login" ? "login" : "signup";

      const body = authMode === "login"
        ? { email, password }
        : { name, email, password };

      const response = await axios.post(
        `${API}/auth/${endpoint}`,
        body
      );

      localStorage.setItem("token", response.data.token);
      setToken(response.data.token);
      setUser(response.data.user);
      setModal("");
      setEmail("");
      setPassword("");
      setName("");

      notify("Welcome to Krikbuzz Live.");
    } catch (error) {
      notify(
        error.response?.data?.message ||
        "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Request a password-reset email.
  const requestPasswordReset = async (event) => {
    event.preventDefault();

    if (!email.trim()) {
      notify("Please enter your registered email address.");
      return;
    }

    setLoading(true);
    setResetEmailSent(false);

    try {
      await axios.post(`${API}/auth/forgot-password`, {
        email: email.trim()
      });

      setResetEmailSent(true);
    } catch (error) {
      notify(
        error.response?.data?.message ||
        "Unable to send reset email. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    notify("You have signed out.");
  };

  const sendChat = async (event) => {
    event.preventDefault();

    if (!message.trim()) return;
    if (!user) return setModal("auth");

    try {
      const response = await axios.post(
        `${API}/matches/${MATCH_ID}/chat`,
        { text: message },
        { headers }
      );

      const item = response.data.chat;

      setChat((previous) =>
        previous.some((x) => x._id === item._id)
          ? previous
          : [...previous, item]
      );

      setMessage("");
    } catch (error) {
      notify(
        error.response?.data?.message ||
        "Could not send message."
      );
    }
  };

  const submitPrediction = async () => {
    if (!user) return setModal("auth");
    if (!match) return;

    try {
      await axios.post(
        `${API}/matches/${MATCH_ID}/predictions`,
        {
          innings: match.currentInnings || 1,
          over: Math.ceil((match.legalBalls || 0) / 6),
          bucket
        },
        { headers }
      );

      notify("Prediction submitted successfully.");
      loadLeaderboard();
    } catch (error) {
      notify(
        error.response?.data?.message ||
        "Prediction could not be submitted."
      );
    }
  };

  const askAI = async (event) => {
    event.preventDefault();

    if (!user) return setModal("auth");
    if (!question.trim()) return;

    setLoading(true);

    try {
      const response = await axios.post(
        `${API}/matches/${MATCH_ID}/ask`,
        { question },
        { headers }
      );

      setAnswer(response.data.answer);
    } catch (error) {
      setAnswer(
        error.response?.data?.message ||
        "Unable to answer right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const legalBalls = match?.legalBalls || 0;
  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const runRate = legalBalls
    ? ((match?.runs || 0) / (legalBalls / 6)).toFixed(2)
    : "0.00";

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-mark">K</span>
          <span>
            KRIKBUZZ<span className="brand-light">LIVE</span>
          </span>
        </a>

        <nav className="main-nav">
          <a className="active" href="#match">Matches</a>
          <a href="#commentary">Commentary</a>
          <a href="#predictions">Predictions</a>
          <a href="#community">Community</a>
        </nav>

        <div className="header-actions">
          <span className="connection">
            <i className={
              connection === "Live"
                ? "online-dot"
                : "offline-dot"
            } />
            {connection}
          </span>

          {user ? (
            <button className="account-button" onClick={logout}>
              <CircleUserRound size={17} />
              <span>{user.name || "Account"}</span>
              <LogOut size={15} />
            </button>
          ) : (
            <button
              className="sign-in"
              onClick={() => {
                setAuthMode("login");
                setModal("auth");
              }}
            >
              Sign in <ChevronRight size={15} />
            </button>
          )}
        </div>
      </header>

      <main className="page">
        <div className="breadcrumb">
          <span>CRICKET</span>
          <ChevronRight size={13} />
          <span>INTERNATIONAL</span>
          <ChevronRight size={13} />
          <strong>MATCH CENTRE</strong>
        </div>

        {notice && <div className="notice">{notice}</div>}

        <section className="match-hero" id="match">
          <div className="hero-top">
            <div>
              <div className="live-label"><i /> LIVE MATCH</div>
              <p className="competition">
                INTERNATIONAL CRICKET · DEMO MATCH
              </p>
            </div>

            <button className="icon-button" title="Notifications">
              <Bell size={18} />
            </button>
          </div>

          <div className="scoreboard">
            <div className="team">
              <div className="team-emblem india">IND</div>
              <div className="team-name">India</div>
              <div className="team-country">HOME TEAM</div>
            </div>

            <div className="score-center">
              <div className="score">
                {match
                  ? `${match.runs}/${match.wickets}`
                  : "—"}
              </div>
              <div className="overs">OVERS {overs}</div>
              <div className="match-status">CURRENT SCORE</div>
            </div>

            <div className="team">
              <div className="team-emblem australia">AUS</div>
              <div className="team-name">Australia</div>
              <div className="team-country">AWAY TEAM</div>
            </div>
          </div>

          <div className="hero-bottom">
            <span>
              <Activity size={14} /> RUN RATE <strong>{runRate}</strong>
            </span>
            <span>
              <Clock3 size={14} /> LIVE BALL TRACKING
            </span>
            <span className="live-status">
              {connection.toUpperCase()}
            </span>
          </div>
        </section>

        <div className="match-tabs">
          <a className="selected" href="#match">Overview</a>
          <a href="#commentary">Commentary</a>
          <a href="#predictions">Predictions</a>
          <a href="#community">Fan zone</a>
        </div>

        <div className="content-grid">
          <div className="primary-column">
            <section className="panel" id="commentary">
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">THE ACTION</div>
                  <h2>Live commentary</h2>
                </div>
                <span className="live-pill"><i /> LIVE</span>
              </div>

              <div className="ball-list">
                {balls.length === 0 && (
                  <div className="empty-state">
                    Waiting for the first delivery...
                  </div>
                )}

                {balls.map((ball) => (
                  <div
                    className="ball-row"
                    key={ball._id || ball.seq}
                  >
                    <div className="ball-over">
                      {ball.over}.{ball.ball}
                    </div>

                    <div className={`ball-result ${
                      ball.wicket
                        ? "wicket"
                        : ball.runs === 4 || ball.runs === 6
                          ? "boundary"
                          : ""
                    }`}>
                      {ball.wicket
                        ? "W"
                        : ball.runs + (ball.extras || 0)}
                    </div>

                    <div className="ball-details">
                      <strong>
                        {ball.commentary || (
                          ball.wicket
                            ? "Wicket! The batter is dismissed."
                            : `${ball.runs + (ball.extras || 0)} run(s) from the delivery.`
                        )}
                      </strong>
                      <span>
                        {ball.batsman || "Batter"} · {ball.bowler || "Bowler"}
                      </span>
                    </div>

                    <ChevronRight
                      className="ball-chevron"
                      size={16}
                    />
                  </div>
                ))}
              </div>
            </section>

            <section className="panel" id="predictions">
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">MAKE YOUR CALL</div>
                  <h2>Over predictions</h2>
                </div>
                <Target size={21} />
              </div>

              <p className="panel-description">
                How many runs will India score in the upcoming over?
              </p>

              <div className="prediction-options">
                {["0-5", "6-10", "11+"].map((item) => (
                  <button
                    key={item}
                    className={
                      bucket === item
                        ? "prediction-option chosen"
                        : "prediction-option"
                    }
                    onClick={() => setBucket(item)}
                  >
                    {item}
                    <span>RUNS</span>
                  </button>
                ))}
              </div>

              <button
                className="primary-action"
                onClick={submitPrediction}
              >
                Submit prediction <ChevronRight size={16} />
              </button>
            </section>

            <section className="panel" id="community">
              <div className="panel-heading">
                <div>
                  <div className="eyebrow">THE STANDS</div>
                  <h2>Fan conversation</h2>
                </div>
                <MessageCircle size={21} />
              </div>

              <div className="chat-messages">
                {chat.length === 0 && (
                  <div className="empty-state">
                    Be the first to start the conversation.
                  </div>
                )}

                {chat.map((item) => (
                  <div className="chat-message" key={item._id}>
                    <div className="chat-avatar">
                      {(item.user || "F").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <strong>{item.user || "Fan"}</strong>
                      <p>{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form className="chat-form" onSubmit={sendChat}>
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    user
                      ? "Share your thoughts..."
                      : "Sign in to join the conversation"
                  }
                />
                <button type="submit" aria-label="Send message">
                  <Send size={17} />
                </button>
              </form>
            </section>
          </div>

          <aside className="side-column">
            <section className="panel stats-panel">
              <div className="eyebrow">MATCH SNAPSHOT</div>
              <h2>At a glance</h2>

              <div className="stat-line">
                <span>Current score</span>
                <strong>
                  {match
                    ? `${match.runs}/${match.wickets}`
                    : "—"}
                </strong>
              </div>

              <div className="stat-line">
                <span>Overs</span>
                <strong>{overs}</strong>
              </div>

              <div className="stat-line">
                <span>Run rate</span>
                <strong>{runRate}</strong>
              </div>

              <div className="stat-line">
                <span>Last delivery</span>
                <strong>
                  {balls[0]
                    ? balls[0].runs + (balls[0].extras || 0)
                    : "—"}
                </strong>
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading compact">
                <div>
                  <div className="eyebrow">FAN COMPETITION</div>
                  <h2>Leaderboard</h2>
                </div>
                <Trophy size={21} />
              </div>

              {leaderboard.length === 0 ? (
                <div className="empty-state">
                  Points will appear when predictions are scored.
                </div>
              ) : (
                leaderboard.slice(0, 8).map((person, index) => (
                  <div className="rank-row" key={person.userId}>
                    <span className="rank-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="rank-name">
                      {person.name}
                    </span>
                    <strong>{person.points} pts</strong>
                  </div>
                ))
              )}
            </section>

            <section className="ai-panel">
              <div className="ai-icon">
                <Sparkles size={20} />
              </div>
              <div className="eyebrow">POWERED BY AI</div>
              <h2>Ask Krikbuzz</h2>
              <p>
                Ask questions about the live match.
                Get answers from available match data.
              </p>

              <form onSubmit={askAI}>
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="What's the current run rate?"
                />
                <button type="submit" disabled={loading}>
                  {loading ? "Thinking..." : "Ask"}
                  <ChevronRight size={15} />
                </button>
              </form>

              {answer && (
                <div className="ai-answer">{answer}</div>
              )}
            </section>

            <div className="security-note">
              <Shield size={16} />
              <span>Built for cricket fans. One ball at a time.</span>
            </div>
          </aside>
        </div>

        <footer className="footer">
          <span>© 2026 KRIKBUZZ LIVE</span>
          <span>EVERY BALL MATTERS.</span>
        </footer>
      </main>

      {modal === "auth" && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setModal("");
            setResetEmailSent(false);
          }}
        >
          <div
            className="auth-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => {
                setModal("");
                setResetEmailSent(false);
              }}
            >
              <X size={19} />
            </button>

            <div className="brand-mark large">K</div>

            <div className="eyebrow">WELCOME TO THE STANDS</div>

            <h2>
              {authMode === "login"
                ? "Sign in"
                : authMode === "signup"
                  ? "Create your account"
                  : "Forgot password?"}
            </h2>

            <p>
              {authMode === "login"
                ? "Join the conversation. Make predictions. Follow every delivery."
                : authMode === "signup"
                  ? "Create your account and join the Krikbuzz community."
                  : "Enter your registered email address. We'll send you a secure password-reset link."}
            </p>

            {authMode === "forgot" ? (
              resetEmailSent ? (
                <div className="reset-email-success" role="status">
                  <div className="success-icon">✓</div>
                  <h3>Check your inbox</h3>
                  <p>
                    If an account exists for this email,
                    a password-reset link has been sent.
                    Please check your inbox and spam folder.
                  </p>
                  <button
                    className="primary-action"
                    onClick={() => {
                      setAuthMode("login");
                      setResetEmailSent(false);
                    }}
                  >
                    Back to sign in
                  </button>
                </div>
              ) : (
                <form onSubmit={requestPasswordReset}>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Registered email address"
                    required
                  />

                  <button
                    className="primary-action"
                    type="submit"
                    disabled={loading}
                  >
                    {loading
                      ? "Sending reset link..."
                      : "Send reset link"}
                  </button>
                </form>
              )
            ) : (
              <>
                <form onSubmit={login}>
                  {authMode === "signup" && (
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      required
                    />
                  )}

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    required
                  />

                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                  />

                  {authMode === "login" && (
                    <button
                      type="button"
                      className="forgot-password-link"
                      onClick={() => {
                        setAuthMode("forgot");
                        setResetEmailSent(false);
                      }}
                    >
                      Forgot password?
                    </button>
                  )}

                  <button
                    className="primary-action"
                    type="submit"
                    disabled={loading}
                  >
                    {loading
                      ? "Please wait..."
                      : authMode === "login"
                        ? "Sign in"
                        : "Create account"}
                  </button>
                </form>

                <button
                  className="switch-auth"
                  onClick={() => {
                    setAuthMode(
                      authMode === "login" ? "signup" : "login"
                    );
                  }}
                >
                  {authMode === "login"
                    ? "New here? Create an account"
                    : "Already registered? Sign in"}
                </button>
              </>
            )}

            {authMode === "forgot" && !resetEmailSent && (
              <button
                className="switch-auth"
                onClick={() => setAuthMode("login")}
              >
                Back to sign in
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Email reset links open this route directly.
export default function App() {
  const path = window.location.pathname;

  if (path.startsWith("/reset-password/")) {
    return <ResetPassword />;
  }

  return <MainApp />;
}