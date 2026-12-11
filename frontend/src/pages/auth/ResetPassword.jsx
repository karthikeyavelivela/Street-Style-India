import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import Seo from "../../components/ui/Seo";
import cn from "../../lib/cn";
import api, { errorMessage } from "../../lib/api";
import { useToast } from "../../context/ToastContext";

const RULES = [
    { id: "len", label: "At least 8 characters", test: (v) => v.length >= 8 },
    { id: "upper", label: "One capital letter", test: (v) => /[A-Z]/.test(v) },
    { id: "lower", label: "One small letter", test: (v) => /[a-z]/.test(v) },
    { id: "num", label: "One number", test: (v) => /\d/.test(v) },
];

const ResetPassword = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const toast = useToast();

    const token = params.get("token") || "";
    const email = params.get("email") || "";

    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const checks = useMemo(() => RULES.map((r) => ({ ...r, ok: r.test(password) })), [password]);
    const passwordOk = checks.every((c) => c.ok);

    const submit = async (event) => {
        event.preventDefault();
        setError("");

        if (!passwordOk) return setError("Your new password does not meet all four rules below.");
        if (password !== confirm) return setError("The two passwords do not match.");

        setBusy(true);
        try {
            await api.post("/auth/reset-password", { token, email, password });
            toast.success("Password updated. Please sign in.");
            navigate("/login", { replace: true });
        } catch (err) {
            setError(errorMessage(err, "That reset link is invalid or has expired"));
        } finally {
            setBusy(false);
        }
    };

    if (!token || !email) {
        return (
            <>
                <Seo title="Reset password" noIndex />
                <div className="shell flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
                    <h1 className="font-display text-2xl">LINK NOT VALID</h1>
                    <p className="mt-2 max-w-sm text-sm text-muted">
                        This reset link is incomplete. Ask for a new one and open it straight from your email.
                    </p>
                    <Link to="/forgot-password" className="btn-primary mt-6">
                        Get a new link
                    </Link>
                </div>
            </>
        );
    }

    return (
        <>
            <Seo title="Reset password" noIndex />

            <div className="shell flex min-h-[70vh] items-center justify-center px-4 py-8 sm:px-6">
                <div className="w-full max-w-sm">
                    <div className="text-center">
                        <h1 className="font-display text-2xl">SET A NEW PASSWORD</h1>
                        <p className="mt-1 text-sm text-muted">For {email}</p>
                    </div>

                    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                        {error && (
                            <p role="alert" className="rounded-xl bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary">
                                {error}
                            </p>
                        )}

                        <div>
                            <label className="label" htmlFor="password">
                                New password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    className="field pr-12"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="new-password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>

                            <ul className="mt-2 grid grid-cols-2 gap-1">
                                {checks.map((c) => (
                                    <li
                                        key={c.id}
                                        className={cn(
                                            "flex items-center gap-1.5 text-[11px]",
                                            c.ok ? "text-primary" : "text-muted"
                                        )}
                                    >
                                        <Check size={12} className={c.ok ? "opacity-100" : "opacity-30"} />
                                        {c.label}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <label className="label" htmlFor="confirm">
                                Repeat new password
                            </label>
                            <input
                                id="confirm"
                                type={showPassword ? "text" : "password"}
                                className="field"
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </div>

                        <button type="submit" className="btn-primary w-full" disabled={busy}>
                            {busy ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" /> Saving…
                                </>
                            ) : (
                                "Save new password"
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
};

export default ResetPassword;
