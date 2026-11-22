import React, { useState } from "react";

import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  LogIn,
  ShieldCheck,
  Sparkles,
  Send,
  ChartNoAxesCombined,
  Trophy,
  UserRound,
  KeyRound,
} from "lucide-react";

import { supabase } from "./lib/supabaseClient";

import "./App.css";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [currentScreen, setCurrentScreen] = useState("login");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [loading, setLoading] = useState(false);

  // Supabase connection test
  console.log(
    "Supabase URL:",
    import.meta.env.VITE_SUPABASE_URL
  );

  console.log("Supabase connected:", !!supabase);

  // Email validation
  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  }

  // Actual Supabase Login
  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!email.trim() || !password) {
      setMessageType("error");
      setMessage("Please enter your email address and password.");
      return;
    }

    if (!isValidEmail(email)) {
      setMessageType("error");
      setMessage("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      setMessageType("info");
      setMessage("Logging in...");

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

      if (error) {
        throw error;
      }

      setMessageType("success");
      setMessage(
        `Login successful! Welcome ${data.user.email}`
      );

      console.log("Logged in user:", data.user);
      console.log("User session:", data.session);

    } catch (error) {
      setMessageType("error");
      setMessage(
        error.message || "Login failed. Please try again."
      );

      console.error("Login error:", error);

    } finally {
      setLoading(false);
    }
  }

  // Open Forgot Password screen
  function openForgotPassword() {
    setCurrentScreen("forgot");
    setMessage("");
  }

  // Return to Login screen
  function backToLogin() {
    setCurrentScreen("login");
    setMessage("");
  }

  // Forgot Password
  async function handleResetSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!email.trim()) {
      setMessageType("error");
      setMessage("Please enter your email address.");
      return;
    }

    if (!isValidEmail(email)) {
      setMessageType("error");
      setMessage("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      setMessageType("info");
      setMessage("Sending password reset email...");

      const { error } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: window.location.origin,
          }
        );

      if (error) {
        throw error;
      }

      setMessageType("success");

      setMessage(
        "Password reset instructions have been sent to your email."
      );

    } catch (error) {
      setMessageType("error");

      setMessage(
        error.message || "Unable to send password reset email."
      );

      console.error("Password reset error:", error);

    } finally {
      setLoading(false);
    }
  }

  // Registration navigation placeholder
  function handleRegisterClick(event) {
    event.preventDefault();

    setMessageType("info");

    setMessage(
      "Student Registration will be connected when the group project is integrated."
    );
  }

  return (
    <main className="login-page">

      {/* Left Brand Section */}

      <section
        className="brand-panel"
        aria-label="Smart CareerPath introduction"
      >

        <div className="brand-image"></div>
        <div className="brand-shade"></div>

        <div className="brand-content">

          <div className="brand-spacer"></div>

          <div className="journey-pill">
            <Sparkles size={17} strokeWidth={2.2} />

            <span>
              YOUR CAREER JOURNEY CONTINUES HERE
            </span>
          </div>

          <h1>
            Welcome Back to
            <br />
            Smart <span>CareerPath!</span>
          </h1>

          <p className="brand-description">
            Log in to access your personalized career guidance,
            skill tracking and internship opportunities.
          </p>

          <div className="feature-list">

            <div className="feature-item">
              <span className="feature-icon">
                <Send size={25} />
              </span>

              <span>
                Discover
                <br />
                Career Paths
              </span>
            </div>

            <div className="feature-item">
              <span className="feature-icon">
                <ChartNoAxesCombined size={26} />
              </span>

              <span>
                Improve
                <br />
                Your Skills
              </span>
            </div>

            <div className="feature-item">
              <span className="feature-icon">
                <Trophy size={27} />
              </span>

              <span>
                Prepare for
                <br />
                Internships
              </span>
            </div>

          </div>

        </div>

      </section>

      {/* Right Login Section */}

      <section className="form-panel">

        <div className="background-orb orb-one"></div>
        <div className="background-orb orb-two"></div>
        <div className="background-orb orb-three"></div>

        <div className="login-card">

          {currentScreen === "login" ? (

            <>

              <div className="login-badge">
                <UserRound size={19} fill="currentColor" />

                <span>
                  SECURE ACCOUNT ACCESS
                </span>
              </div>

              <header className="form-heading">

                <h2>
                  Welcome <span>Back!</span>
                </h2>

                <p>
                  Log in to your{" "}
                  <strong>Smart CareerPath</strong> account.
                </p>

              </header>

              {message && (
                <div
                  className={`form-message ${messageType}`}
                  role="status"
                >
                  {message}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>

                {/* Email Field */}

                <div className="field-group">

                  <label htmlFor="email">
                    Email Address
                  </label>

                  <div className="input-shell">

                    <span className="input-icon">
                      <Mail size={22} />
                    </span>

                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setMessage("");
                      }}
                      autoComplete="username"
                      required
                    />

                  </div>

                </div>

                {/* Password Field */}

                <div className="field-group">

                  <label htmlFor="password">
                    Password
                  </label>

                  <div className="input-shell">

                    <span className="input-icon">
                      <LockKeyhole size={22} />
                    </span>

                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setMessage("");
                      }}
                      autoComplete="current-password"
                      required
                    />

                    <button
                      className="password-toggle"
                      type="button"
                      onClick={() =>
                        setShowPassword((current) => !current)
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >

                      {showPassword ? (
                        <EyeOff size={22} />
                      ) : (
                        <Eye size={22} />
                      )}

                    </button>

                  </div>

                </div>

                {/* Remember Me and Forgot Password */}

                <div className="form-options">

                  <label className="remember-option">

                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) =>
                        setRememberMe(event.target.checked)
                      }
                    />

                    <span className="custom-checkbox"></span>

                    <span>
                      Remember Me
                    </span>

                  </label>

                  <button
                    type="button"
                    className="scope-note"
                    onClick={openForgotPassword}
                  >
                    Forgot Password?
                  </button>

                </div>

                {/* Login Button */}

                <button
                  className="sign-in-button"
                  type="submit"
                  disabled={loading}
                >

                  <LogIn size={22} strokeWidth={2.5} />

                  <span>
                    {loading ? "Please wait..." : "Login"}
                  </span>

                  <ArrowRight
                    className="button-arrow"
                    size={23}
                  />

                </button>

              </form>

              <div className="divider">
                <span></span>
                <b>OR</b>
                <span></span>
              </div>

              {/* Registration Link */}

              <p className="register-prompt">

                Don’t have an account?

                <a
                  href="#register"
                  onClick={handleRegisterClick}
                >
                  Register Now <ArrowRight size={20} />
                </a>

              </p>

            </>

          ) : (

            /* Forgot Password Screen */

            <div className="forgot-screen">

              <div className="forgot-icon">
                <KeyRound size={34} />
              </div>

              <header className="form-heading">

                <h2>
                  Forgot <span>Password?</span>
                </h2>

                <p>
                  Don't worry! Enter your registered email address
                  and we will help you reset your password.
                </p>

              </header>

              {message && (
                <div
                  className={`form-message ${messageType}`}
                  role="status"
                >
                  {message}
                </div>
              )}

              <form
                onSubmit={handleResetSubmit}
                noValidate
              >

                <div className="field-group">

                  <label htmlFor="reset-email">
                    Email Address
                  </label>

                  <div className="input-shell">

                    <span className="input-icon">
                      <Mail size={22} />
                    </span>

                    <input
                      id="reset-email"
                      type="email"
                      placeholder="Enter your registered email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setMessage("");
                      }}
                      autoComplete="email"
                      required
                    />

                  </div>

                </div>

                <button
                  className="sign-in-button"
                  type="submit"
                  disabled={loading}
                >

                  <Send size={21} />

                  <span>
                    {loading
                      ? "Please wait..."
                      : "Send Reset Link"}
                  </span>

                  <ArrowRight
                    className="button-arrow"
                    size={23}
                  />

                </button>

              </form>

              <button
                type="button"
                className="back-login-button"
                onClick={backToLogin}
              >

                <ArrowLeft size={19} />

                <span>
                  Back to Login
                </span>

              </button>

            </div>

          )}

          {/* Security Note */}

          <div className="security-note">

            <ShieldCheck
              size={23}
              fill="#10b981"
              color="#10b981"
            />

            <span>
              Your information is securely protected
            </span>

          </div>

        </div>

        {/* Footer */}

        <footer className="page-footer">
          © 2026 Smart CareerPath.{" "}
          <strong>Learn • Improve • Grow</strong>
        </footer>

      </section>

    </main>
  );
}

export default App;