
import { Resend } from "resend";

export const sendPasswordResetEmail = async (email, resetLink) => {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);

    const { data, error } = await resend.emails.send({
      from: "Krikbuzz Live <onboarding@resend.dev>",
      to: [email],
      subject: "Reset your Krikbuzz Live password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 30px; color: #172033;">
          <h2>Krikbuzz Live</h2>
          <h3>Password reset request</h3>
          <p>We received a request to reset your account password.</p>
          <p>Click the button below to create a new password.</p>
          <a href="${resetLink}"
             style="display:inline-block; padding:14px 22px; background:#16a36a; color:white; text-decoration:none; border-radius:6px;">
            Reset Password
          </a>
          <p>This link expires in 15 minutes and can only be used once.</p>
          <p>If you did not request this, you can ignore this email.</p>
          <p>— Krikbuzz Live Team</p>
        </div>
      `
    });

    if (error) {
      console.error("Email delivery failed:", error.message);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Email service error:", error.message);
    return false;
  }
};
