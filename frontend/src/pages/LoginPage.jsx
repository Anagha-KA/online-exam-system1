import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import loginIllustration from "../assets/login-illustration.jpg";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/BrandLogo";

const REGISTER_FEATURES = [
  "Secure & Fair Exams",
  "Instant Results",
  "User-Friendly Platform"
];
const REGISTER_CHIPS = ["Get exam alerts", "Detailed reports"];

function getEmptyForm() {
  return {
    name: "",
    email: "",
    mobileNumber: "",
    password: "",
    confirmPassword: ""
  };
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(getEmptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [now, setNow] = useState(new Date());
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleMode() {
    setError("");
    setSuccess("");
    setForm(getEmptyForm());
    setMode((current) => (current === "login" ? "register" : "login"));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (mode === "register") {
        if (form.password !== form.confirmPassword) {
          setError("Password and confirm password must match.");
          return;
        }
        await api("/auth/register", { method: "POST", body: form });
        const registeredEmail = form.email;
        setForm({ ...getEmptyForm(), email: registeredEmail });
        setSuccess("Registration successful. Please sign in with your email and password.");
        setMode("login");
      } else {
        const data = await api("/auth/login", {
          method: "POST",
          body: { email: form.email, password: form.password }
        });
        login(data);
        navigate(`/${data.user.role}`);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className={`center-wrap login-page ${mode === "register" ? "register-mode" : ""}`.trim()}>
      <div className={`login-surface ${mode === "register" ? "is-register" : ""}`.trim()}>
        <aside className={`login-left ${mode === "register" ? "is-register" : ""}`.trim()}>
          {mode === "register" ? (
            <div className="register-showcase">
              <BrandLogo compact className="register-left-logo" />
              <div className="register-copy">
                <h1>Join Us Today!</h1>
                <p>Sign up to start taking secure online assessments.</p>
              </div>

              <div className="register-feature-list">
                {REGISTER_FEATURES.map((feature) => (
                  <div key={feature} className="register-feature">
                    <span className="register-feature-icon" aria-hidden />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <div className="register-visual-card">
                <img className="login-illustration register-illustration" src={loginIllustration} alt="Online examination illustration" />
              </div>

              <div className="register-chip-row">
                {REGISTER_CHIPS.map((chip) => (
                  <span key={chip} className="register-chip">{chip}</span>
                ))}
              </div>

              <div className="slide-dots register-dots">
                <span className="active" />
                <span />
                <span />
                <span />
              </div>
            </div>
          ) : (
            <>
              <BrandLogo compact className="login-left-logo" />
              <img className="login-illustration" src={loginIllustration} alt="Online examination illustration" />
              <p className="eyebrow login-eyebrow">Secure Online Exams</p>
              <h1>Welcome Back!</h1>
              <p>
                Unleash your academic success with a real-time online examination platform.
              </p>
              <div className="login-features">
                <span>Live timer</span>
                <span>Auto submit</span>
                <span>AI retake questions</span>
              </div>
              <div className="slide-dots">
                <span className="active" />
                <span />
                <span />
              </div>
            </>
          )}
        </aside>

        <form className={`login-right ${mode === "register" ? "is-register" : ""}`.trim()} onSubmit={handleSubmit}>
          <div className={`login-form-panel ${mode === "register" ? "is-register" : ""}`.trim()}>
            <h2 className="login-brand">{mode === "login" ? "Your Assessment Starts Here" : "Create Your Account"}</h2>
            <p className="login-sub">
              {mode === "login" ? "Securely sign in to access your online examination portal!" : "It's quick and easy. Get started now!"}
            </p>

            {mode === "register" ? (
              <div className="login-field-grid register-grid">
                <div className="login-field field-span-2">
                  <label>Full Name</label>
                  <input
                    required
                    placeholder="Full name"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                  />
                </div>
                <div className="login-field field-span-2">
                  <label>Email Address</label>
                  <input
                    required
                    type="email"
                    placeholder="Email address"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                </div>
                <div className="login-field field-span-2">
                  <label>Mobile Number</label>
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    placeholder="Mobile number"
                    value={form.mobileNumber}
                    onChange={(e) => updateField("mobileNumber", e.target.value)}
                  />
                </div>
                <div className="login-field field-span-2">
                  <label>Password</label>
                  <div className="password-wrap">
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      placeholder="Password"
                      value={form.password}
                      onChange={(e) => updateField("password", e.target.value)}
                    />
                    <button type="button" className="toggle-pass" onClick={() => setShowPassword((s) => !s)}>
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
                <div className="login-field field-span-2">
                  <label>Confirm Password</label>
                  <div className="password-wrap">
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      placeholder="Confirm password"
                      value={form.confirmPassword}
                      onChange={(e) => updateField("confirmPassword", e.target.value)}
                    />
                    <button type="button" className="toggle-pass" onClick={() => setShowPassword((s) => !s)}>
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <label>Email</label>
                <input
                  required
                  type="email"
                  placeholder="Email address"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                />

                <label>Password</label>
                <div className="password-wrap">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) => updateField("password", e.target.value)}
                  />
                  <button type="button" className="toggle-pass" onClick={() => setShowPassword((s) => !s)}>
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </>
            )}

            {mode === "login" && (
              <div className="login-meta-row">
                <small>Live: {now.toLocaleTimeString()}</small>
                <a href="#!" onClick={(e) => e.preventDefault()}>Forgot password?</a>
              </div>
            )}

            {error && <div className="error">{error}</div>}
            {success && <div className="success">{success}</div>}

            <button type="submit" className="login-submit">{mode === "login" ? "Sign in" : "Sign Up"}</button>

            <div className="login-divider"><span>or</span></div>
            <button type="button" className="google-btn">
              {mode === "login" ? "Sign in with Google" : "Sign up with Google"}
            </button>

            {mode === "register" ? (
              <>
                <small className="register-policy-note">By signing up, you agree to our Privacy Policy.</small>
                <div className="login-switch-inline">
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    className="text-link-button"
                    onClick={toggleMode}
                  >
                    Login
                  </button>
                </div>
              </>
            ) : (
              <small className="admin-hint">Admin demo: admin@exam.com / admin123</small>
            )}

            {mode === "login" && (
              <button
                type="button"
                className="ghost"
                onClick={toggleMode}
              >
                New user? Create account
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
