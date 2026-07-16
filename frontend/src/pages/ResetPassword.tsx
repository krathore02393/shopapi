import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthAPI } from "../api/endpoints";
import { useToast } from "../components/Toast";
import { AxiosError } from "axios";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const validLink = uid && token;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await AuthAPI.confirmPasswordReset(uid, token, password);
      notify("Password reset! Please sign in.");
      navigate("/login");
    } catch (err) {
      const detail = (err as AxiosError<{ detail?: string; new_password?: string[] }>)
        ?.response?.data;
      notify(
        detail?.detail ?? detail?.new_password?.[0] ?? "Reset failed",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative mx-auto flex max-w-md animate-fade-in flex-col px-4 py-14">
      <div className="pointer-events-none absolute -top-10 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full bg-brand-600/20 blur-[100px]" />
      <div className="card relative p-8">
        <h1 className="text-2xl font-bold text-ink">Set a new password</h1>
        {validLink ? (
          <>
            <p className="mt-1 text-sm text-muted">
              Choose a strong password you haven’t used before.
            </p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
                className="input"
              />
              <button disabled={submitting} className="btn-primary w-full">
                {submitting ? "Saving…" : "Reset password"}
              </button>
            </form>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted">
            This reset link is invalid or incomplete.{" "}
            <Link to="/forgot-password" className="text-brand-300">
              Request a new one
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
