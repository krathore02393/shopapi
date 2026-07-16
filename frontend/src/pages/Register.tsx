import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { AxiosError } from "axios";

export default function Register() {
  const { register } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "customer",
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(form);
      notify("Account created — you're in! 🎉");
      navigate("/");
    } catch (err) {
      const data = (err as AxiosError<Record<string, string[]>>)?.response?.data;
      const firstError = data ? Object.values(data)[0]?.[0] : null;
      notify(firstError ?? "Registration failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative mx-auto flex max-w-md animate-fade-in flex-col px-4 py-14">
      <div className="pointer-events-none absolute -top-10 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full bg-brand-600/20 blur-[100px]" />
      <div className="card relative p-8">
        <h1 className="text-2xl font-bold text-ink">Create account</h1>
        <p className="mt-1 text-sm text-muted">
          Join as a customer to shop, or a seller to list products.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-ink">Username</label>
            <input
              value={form.username}
              onChange={(e) => update("username", e.target.value)}
              required
              className="input mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-ink">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              required
              className="input mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-ink">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              required
              className="input mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-ink">I want to</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(["customer", "seller"] as const).map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => update("role", r)}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-medium capitalize transition ${
                    form.role === r
                      ? "border-brand-500 bg-brand-500/10 text-brand-200"
                      : "border-line text-muted hover:border-brand-500/40 hover:text-ink"
                  }`}
                >
                  {r === "customer" ? "Shop" : "Sell"}
                </button>
              ))}
            </div>
          </div>
          <button disabled={submitting} className="btn-primary w-full">
            {submitting ? "Creating…" : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-brand-300">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
