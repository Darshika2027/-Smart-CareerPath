import React, { useState, useEffect } from "react";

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
import Registration from "./Registration";
import StudentProfile from "./pages/StudentProfile";
import AdminSkills from "./pages/AdminSkills";
const InternshipManagement = React.lazy(() => import("./features/internships/InternshipManagement"));
const InternshipBrowsing = React.lazy(() => import("./InternshipBrowsing"));
const RoadmapManagement = React.lazy(() => import("./features/roadmaps/RoadmapManagement"));

import "./App.css";
import AccessDenied from "./pages/AccessDenied";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [currentScreen, setCurrentScreen] = useState("login");
  const [adminSection, setAdminSection] = useState("skills");
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [loading, setLoading] = useState(false);

  // RESTORE AND MONITOR SUPABASE AUTHENTICATION SESSION
  useEffect(() => {
    let isMounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (isMounted) {
        setSession(nextSession);
        setAuthReady(true);

        if (event === "SIGNED_OUT") {
          setAdminSection("skills");
          setCurrentScreen("login");
        }

        if (event === "PASSWORD_RECOVERY") {
          setCurrentScreen("reset");
          setMessage("");
          setMessageType("info");
          setPassword("");
          setConfirmPassword("");
        }
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;

      if (error) {
        setMessageType("error");
        setMessage("Unable to restore your login session.");
      }

      setSession(data?.session ?? null);
      setAuthReady(true);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // CHECK AUTHENTICATED USER ROLE
  useEffect(() => {
    if (!authReady || !session) return;

    // Do not redirect while resetting the password
    if (currentScreen === "reset") return;

    let isActive = true;

    async function verifyUserRole() {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle();

        if (!isActive) return;

        if (error) {
          console.error("Role verification failed:", error);
          await supabase.auth.signOut();

          if (isActive) {
            setCurrentScreen("login");
            setMessageType("error");
            setMessage("Unable to verify your account role. Please try again.");
          }
          return;
        }

        const role = String(data?.role || "").trim().toLowerCase();

        if (role === "admin" || role === "administrator") {
          if (isActive) {
            setCurrentScreen("admin-skills");
            setMessage("");
          }
          return;
        }

        if (role === "student") {
          if (isActive) {
            setCurrentScreen("profile");
            setMessage("");
          }
          return;
        }

        await supabase.auth.signOut();

        if (isActive) {
          setCurrentScreen("login");
          setMessageType("error");
          setMessage("Your account does not have access.");
        }
      } catch (error) {
        console.error("Role verification error:", error);

        if (!isActive) return;

        await supabase.auth.signOut();

        if (isActive) {
          setCurrentScreen("login");
          setMessageType("error");
          setMessage("Unable to verify your account role. Please try again.");
        }
      }
    }

    verifyUserRole();

    return () => {
      isActive = false;
    };
  }, [session, authReady, currentScreen]);
  // LOGOUT
  async function handleLogout() {
    setLoading(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessageType("error");
      setMessage(error.message || "Unable to logout.");
      setLoading(false);
      return;
    }

    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setCurrentScreen("login");
    setMessageType("success");
    setMessage("You have been logged out successfully.");
    setLoading(false);
  }

  // EMAIL VALIDATION
  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  }

  // ACTUAL SUPABASE LOGIN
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

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) {
        throw error;
      }

      setMessageType("success");
      setMessage("Login successful! Loading your profile...");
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

  // OPEN FORGOT PASSWORD SCREEN
  function openForgotPassword() {
    setCurrentScreen("forgot");
    setMessage("");
  }

  // RETURN TO LOGIN SCREEN
  function backToLogin() {
    setCurrentScreen("login");
    setMessage("");
    setPassword("");
    setConfirmPassword("");
  }

  // SEND PASSWORD RESET EMAIL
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

      const { error } = await supabase.auth.resetPasswordForEmail(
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

  // UPDATE PASSWORD
  async function handleUpdatePassword(event) {
    event.preventDefault();
    setMessage("");

    if (!password || !confirmPassword) {
      setMessageType("error");
      setMessage("Please enter and confirm your new password.");
      return;
    }

    if (password.length < 6) {
      setMessageType("error");
      setMessage("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessageType("error");
      setMessage("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      setMessageType("info");
      setMessage("Updating your password...");

      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        throw error;
      }

      // Sign out after successfully updating the password
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        throw signOutError;
      }

      setPassword("");
      setConfirmPassword("");
      setCurrentScreen("login");
      setMessageType("success");
      setMessage(
        "Your password has been updated successfully. Please log in with your new password."
      );
    } catch (error) {
      setMessageType("error");
      setMessage(
        error.message || "Unable to update your password."
      );

      console.error("Update password error:", error);
    } finally {
      setLoading(false);
    }
  }

  // NAVIGATE TO STUDENT REGISTRATION
  function handleRegisterClick(event) {
    event.preventDefault();
    setMessage("");
    setCurrentScreen("register");
  }
  // SCP-17 Internship UI Preview (development only)
  const isInternshipsPreview =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("preview") ===
    "internships";

  if (isInternshipsPreview) {
    return (
      <React.Suspense fallback={<div>Loading internships...</div>}>
        <InternshipBrowsing />
      </React.Suspense>
    );
  }
  // SCP-26 Access Denied UI Preview (development only)
  const isAccessDeniedPreview =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("preview") ===
    "access-denied";

  if (isAccessDeniedPreview) {
    return (
      <AccessDenied
        onBackToDashboard={() => {
          window.location.href = "/";
        }}
        onBackToInternships={() => {
          window.location.href = "/?preview=internships";
        }}
        onLogout={handleLogout}
      />
    );
  }
  if (currentScreen === "admin-skills") {
    if (adminSection === "roadmaps") {
      return (
        <React.Suspense fallback={<div>Loading career roadmaps...</div>}>
          <RoadmapManagement
            onLogout={handleLogout}
            onOpenSkills={() => setAdminSection("skills")}
            onOpenInternships={() => setAdminSection("internships")}
          />
        </React.Suspense>
      );
    }
    return adminSection === "internships" ? (
      <React.Suspense fallback={<div>Loading internship management...</div>}>
        <InternshipManagement
          onLogout={handleLogout}
          onOpenSkills={() => setAdminSection("skills")}
          onOpenRoadmaps={() => setAdminSection("roadmaps")}
        />
      </React.Suspense>
    ) : (
      <AdminSkills
        onLogout={handleLogout}
        onOpenInternships={() => setAdminSection("internships")}
        onOpenRoadmaps={() => setAdminSection("roadmaps")}
      />
    );
  }
  if (currentScreen === "profile") {
    return <StudentProfile onLogout={handleLogout} />;
  }

  if (currentScreen === "register") {
    return <Registration onBackToLogin={backToLogin} />;
  }

  return (
    <main className="login-page">
      {/* LEFT BRAND SECTION */}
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
            <span>YOUR CAREER JOURNEY CONTINUES HERE</span>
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

      {/* RIGHT FORM SECTION */}
      <section className="form-panel">
        <div className="background-orb orb-one"></div>
        <div className="background-orb orb-two"></div>
        <div className="background-orb orb-three"></div>

        <div className="login-card">
          {/* LOGIN SCREEN */}
          {currentScreen === "login" ? (
            <>
              <div className="login-badge">
                <UserRound size={19} fill="currentColor" />
                <span>SECURE ACCOUNT ACCESS</span>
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
                <div className="field-group">
                  <label htmlFor="email">Email Address</label>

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

                <div className="field-group">
                  <label htmlFor="password">Password</label>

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
                    <span>Remember Me</span>
                  </label>

                  <button
                    type="button"
                    className="scope-note"
                    onClick={openForgotPassword}
                  >
                    Forgot Password?
                  </button>
                </div>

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

              <p className="register-prompt">
                Don't have an account?

                <a
                  href="#register"
                  onClick={handleRegisterClick}
                >
                  Register Now <ArrowRight size={20} />
                </a>
              </p>
            </>
          ) : currentScreen === "forgot" ? (
            /* FORGOT PASSWORD SCREEN */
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

              <form onSubmit={handleResetSubmit} noValidate>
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
                    {loading ? "Please wait..." : "Send Reset Link"}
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
                <span>Back to Login</span>
              </button>
            </div>
          ) : (
            /* RESET PASSWORD SCREEN */
            <div className="forgot-screen">
              <div className="forgot-icon">
                <LockKeyhole size={34} />
              </div>

              <header className="form-heading">
                <h2>
                  Reset <span>Password</span>
                </h2>

                <p>
                  Enter your new password and confirm it to update
                  your account password.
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
                onSubmit={handleUpdatePassword}
                noValidate
              >
                <div className="field-group">
                  <label htmlFor="new-password">
                    New Password
                  </label>

                  <div className="input-shell">
                    <span className="input-icon">
                      <LockKeyhole size={22} />
                    </span>

                    <input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your new password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setMessage("");
                      }}
                      autoComplete="new-password"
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

                <div className="field-group">
                  <label htmlFor="confirm-password">
                    Confirm New Password
                  </label>

                  <div className="input-shell">
                    <span className="input-icon">
                      <LockKeyhole size={22} />
                    </span>

                    <input
                      id="confirm-password"
                      type={
                        showConfirmPassword ? "text" : "password"
                      }
                      placeholder="Confirm your new password"
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setMessage("");
                      }}
                      autoComplete="new-password"
                      required
                    />

                    <button
                      className="password-toggle"
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword((current) => !current)
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={22} />
                      ) : (
                        <Eye size={22} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  className="sign-in-button"
                  type="submit"
                  disabled={loading}
                >
                  <LockKeyhole size={21} />

                  <span>
                    {loading ? "Please wait..." : "Update Password"}
                  </span>

                  <ArrowRight
                    className="button-arrow"
                    size={23}
                  />
                </button>
              </form>
            </div>
          )}

          {/* SECURITY NOTE */}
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

        {/* FOOTER */}
        <footer className="page-footer">
          {"\u00A9"} 2026 Smart CareerPath.{" "}
          <strong>
            Learn {"\u2022"} Improve {"\u2022"} Grow
          </strong>
        </footer>
      </section>
    </main>
  );
}

export default App;
