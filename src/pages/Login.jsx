
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Layers, LogIn } from "lucide-react";
import { supabase } from "../lib/supabase";
import "../styles/Login.css";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setMessage("");

    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) throw error;

      const user = data?.user;

      if (!user) {
        throw new Error("Unable to verify your login session.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile || String(profile.role).toLowerCase() !== "student") {
        await supabase.auth.signOut();
        throw new Error("Your account does not have student access.");
      }

      navigate("/recommendations", { replace: true });
    } catch (error) {
      setMessage(error.message || "Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon">
            <Layers size={30} />
          </div>
          <h2>SmartCareerPath</h2>
          <p>LEARN • IMPROVE • GROW</p>
        </div>

        <div className="login-heading">
          <h1>Welcome Back!</h1>
          <p>Sign in to continue your career journey.</p>
        </div>

        <form onSubmit={handleLogin}>
          <label htmlFor="login-email">Email Address</label>

          <div className="login-input-wrapper">
            <Mail size={19} />
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label htmlFor="login-password">Password</label>

          <div className="login-input-wrapper">
            <Lock size={19} />
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {message && (
            <p className="login-message" role="alert">
              {message}
            </p>
          )}

          <button className="login-button" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login to Account"}
            {!loading && <LogIn size={18} />}
          </button>
        </form>

        <p className="login-footer">
          SmartCareerPath | Student Portal
        </p>
      </div>
    </div>
  );
}
