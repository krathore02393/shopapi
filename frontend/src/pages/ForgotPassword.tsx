import { useState } from "react";
import { Link } from "react-router-dom";
import { AuthAPI } from "../api/endpoints";
import { useToast } from "../components/Toast";

export default function ForgotPassword() {
  const notify = useToast();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await AuthAPI.requestPasswordReset(email);
      setSent(true);
    } catch {
      notify("Something went wrong", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative mx-auto flex max-w-md animate-fade-in flex-col px-4 py-14">
      <div className="pointer-events-none absolute -top-10 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full bg-brand-600/20 blur-[100px]" />
      <div className="card relative p-8">
        {sent ? (
          <div className="text-center">
            <div className="text-5xl">📬</div>
            <h1 className="mt-4 text-xl font-bold text-ink">Check your inbox</h1>
            <p className="mt-2 text-sm text-muted">
              If an account exists for <strong>{email}</strong>, we’ve sent a
              password-reset link. In dev mode, the email prints to the backend
              console.
            </p>
            <Link to="/login" className="btn-primary mt-6 inline-block">
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-ink">Forgot password?</h1>
            <p className="mt-1 text-sm text-muted">
              Enter your email and we’ll send you a reset link.
            </p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input"
              />
              <button disabled={submitting} className="btn-primary w-full">
                {submitting ? "Sending…" : "Send reset link"}
              </button>
            </form>
            <p className="mt-4 text-center text-sm text-muted">
              Remembered it?{" "}
              <Link to="/login" className="font-medium text-brand-300">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
