import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();
    setError("");

    const v = email.trim().toLowerCase();
    if (!v) return setError("Enter your email.");
    if (!v.includes("@")) return setError("Enter a valid email.");

    localStorage.setItem("auth_user", v);
    navigate("/", { replace: true });
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 16 }}>
      <div style={{ width: 380, border: "1px solid #ddd", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Sign in</h2>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span>Email</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              style={{ padding: 10, border: "1px solid #ddd", borderRadius: 8 }}
            />
          </label>

          {error ? <div style={{ color: "crimson" }}>{error}</div> : null}

          <button style={{ padding: 10, borderRadius: 8 }} type="submit">
            Continue
          </button>

          <div style={{ fontSize: 12, opacity: 0.7 }}>
            Demo login — stored in localStorage.
          </div>
        </form>
      </div>
    </div>
  );
}
