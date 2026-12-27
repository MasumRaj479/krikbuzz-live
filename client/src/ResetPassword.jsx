import { useState } from "react";
import "./ResetPassword.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  // Get the reset token from the email link.
  const token = window.location.pathname.split("/").pop();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          token,
          newPassword: password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed.");
      }

      setSuccess(true);
      setMessage("Your password has been updated successfully.");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="reset-page">
      <div className="reset-card">
        <div className="reset-brand">
          <span className="reset-brand-icon">K</span>
          <span>KRIKBUZZ <strong>LIVE</strong></span>
        </div>

        <div className="reset-icon">
          {success ? "✓" : "🔒"}
        </div>

        <p className="reset-eyebrow">ACCOUNT SECURITY</p>

        <h1>
          {success ? "Password updated" : "Create a new password"}
        </h1>

        <p className="reset-description">
          {success
            ? "Your account password has been changed. You can now sign in with your new password."
            : "Choose a strong password to secure your Krikbuzz Live account."}
        </p>

        {!success && (
          <form onSubmit={handleSubmit}>
            <label htmlFor="new-password">New password</label>
            <div className="reset-input-wrap">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
              />
            </div>

            <label htmlFor="confirm-password">Confirm password</label>
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
              autoComplete="new-password"
            />

            <label className="reset-show-password">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show passwords
            </label>

            <p className="reset-hint">
              Use at least 8 characters.
            </p>

            <button
              className="reset-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Updating password..." : "Update password"}
            </button>
          </form>
        )}

        {message && (
          <p
            className={`reset-message ${success ? "success" : "error"}`}
            role="status"
          >
            {message}
          </p>
        )}

        {success && (
          <a className="reset-login-link" href="/">
            Return to Krikbuzz Live
          </a>
        )}

        <p className="reset-footer">
          KRIKBUZZ LIVE · YOUR MATCH. YOUR MOMENT.
        </p>
      </div>
    </main>
  );
}