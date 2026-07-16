import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";

const demoAccounts = [
  { label: "Customer", username: "customer", password: "Customer1234!" },
  { label: "Seller", username: "seller", password: "Seller1234!" },
  { label: "Admin", username: "admin", password: "Admin1234!" },
];

export default function Login() {
  const { login } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (u = username, p = password) => {
    setSubmitting(true);
    try {
      await login(u, p);
      notify("Welcome back!");
      navigate("/");
    } catch {
      notify("Invalid username or password", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative mx-auto flex max-w-md animate-fade-in flex-col px-4 py-14">
      <div className="pointer-events-none absolute -top-10 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full bg-brand-600/20 blur-[100px]" />
      <div className="card relative p-8">
        <h1 className="text-2xl font-bold text-ink">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Welcome back to ShopAPI.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label className="text-sm font-medium text-ink">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="input mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-ink">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="input mt-1"
            />
          </div>
          <button disabled={submitting} className="btn-primary w-full">
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-3 text-center">
          <Link
            to="/forgot-password"
            className="text-sm text-muted transition hover:text-brand-300"
          >
            Forgot password?
          </Link>
        </div>

        <p className="mt-4 text-center text-sm text-muted">
          No account?{" "}
          <Link to="/register" className="font-medium text-brand-300">
            Create one
          </Link>
        </p>
      </div>

      {/* Demo quick-login — great for recruiters trying the app */}
      <div className="card relative mt-4 border-dashed p-4">
        <p className="text-center text-xs font-medium uppercase tracking-wider text-muted">
          Demo accounts — one-click login
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {demoAccounts.map((a) => (
            <button
              key={a.username}
              onClick={() => submit(a.username, a.password)}
              className="rounded-lg border border-line bg-surface-2 px-2 py-2 text-sm font-medium text-muted transition hover:border-brand-500/50 hover:text-ink"
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
