import React, { useState } from "react";
import { supabase } from "./lib/supabaseClient";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setMessage("");

    if (!email.trim() || !password) {
      setMessage("Please enter your email address and password.");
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
        password
      });

      if (error) throw error;

      const user = data?.user;
      if (!user) throw new Error("Unable to verify your login session.");

      setMessage("Login successful! Loading your profile...");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile || String(profile.role).toLowerCase() !== "student") {
        await supabase.auth.signOut();
        setMessage("Your account does not have student access.");
        return;
      }

      setAuthenticated(true);
      setMessage("Login successful!");
    } catch (error) {
      setMessage(error?.message || "Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setAuthenticated(false);
      setEmail("");
      setPassword("");
      setMessage("You have been logged out successfully.");
    } catch (error) {
      setMessage(error?.message || "Unable to logout.");
    } finally {
      setLoading(false);
    }
  }

  if (authenticated) {
    return (
      <main style={styles.page}>
        <section style={styles.card}>
          <h1>Smart CareerPath</h1>
          <p>Welcome! Your student account is authenticated.</p>
          <button style={styles.button} onClick={handleLogout} disabled={loading}>
            Logout
          </button>
          <p role="status">{message}</p>
          <a href="/career-goal">Choose Career Goal</a>
        </section>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <form style={styles.card} onSubmit={handleLogin}>
        <h1>Smart CareerPath</h1>
        <p>Sign in to continue your career journey.</p>

        <label htmlFor="login-email">Email Address</label>
        <input
          id="login-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Enter your email"
        />

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        <button style={styles.button} type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        {message && <p role="status" aria-live="polite">{message}</p>}

        <p>
          Don't have an account? <a href="/register">Register</a>
        </p>
      </form>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: "24px",
    background: "#f4f7fb",
    fontFamily: "Inter, Segoe UI, sans-serif"
  },
  card: {
    width: "100%",
    maxWidth: "430px",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    padding: "36px",
    background: "#ffffff",
    borderRadius: "16px",
    boxShadow: "0 12px 40px rgba(15, 23, 42, .09)"
  },
  button: {
    padding: "13px",
    border: 0,
    borderRadius: "8px",
    color: "white",
    background: "#2563eb",
    cursor: "pointer",
    fontWeight: 600
  }
};
