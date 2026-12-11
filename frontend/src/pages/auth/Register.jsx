import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import Seo from "../../components/ui/Seo";
import cn from "../../lib/cn";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

const RULES = [
    { id: "len", label: "At least 8 characters", test: (v) => v.length >= 8 },
    { id: "upper", label: "One capital letter", test: (v) => /[A-Z]/.test(v) },
    { id: "lower", label: "One small letter", test: (v) => /[a-z]/.test(v) },
    { id: "num", label: "One number", test: (v) => /\d/.test(v) },
];

const Register = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const { register } = useAuth();

    const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const checks = useMemo(() => RULES.map((r) => ({ ...r, ok: r.test(form.password) })), [form.password]);
    const passwordOk = checks.every((c) => c.ok);

    const submit = async (event) => {
        event.preventDefault();
        setError("");

        if (form.name.trim().length < 2) return setError("Enter your name.");
        if (!form.email.trim()) return setError("Enter your email.");
        if (!passwordOk) return setError("Your password does not meet all four rules below.");
        if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) {
            return setError("Enter a valid 10-digit Indian mobile number, or leave it blank.");
        }

        setBusy(true);
        const result = await register({
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            password: form.password,
            ...(form.phone ? { phone: form.phone } : {}),
        });
        setBusy(false);

        if (!result.ok) return setError(result.message);

        toast.success("Account created. Welcome to Street Style India!");
        navigate("/", { replace: true });
    };

    return (
        <>
            <Seo title="Create an account" description="Create your Street Style India account." noIndex />

            <div className="shell flex min-h-[70vh] items-center justify-center px-4 py-8 sm:px-6">
                <div className="w-full max-w-sm">
                    <div className="text-center">
                        <img src="/logo.png" alt="Street Style India" className="dark:invert mx-auto h-12 w-auto" />
                        <h1 className="mt-4 font-display text-2xl">JOIN THE CREW</h1>
                        <p className="mt-1 text-sm text-muted">Faster checkout, order tracking and early drops.</p>
                    </div>

                    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                        {error && (
                            <p role="alert" className="rounded-xl bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary">
                                {error}
                            </p>
                        )}

                        <div>
                            <label className="label" htmlFor="name">
                                Full name
                            </label>
                            <input
                                id="name"
                                className="field"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                autoComplete="name"
                                required
                            />
                        </div>

                        <div>
                            <label className="label" htmlFor="email">
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                className="field"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                autoComplete="email"
                                inputMode="email"
                                autoCapitalize="none"
                                spellCheck="false"
                                required
                            />
                        </div>

                        <div>
                            <label className="label" htmlFor="phone">
                                Mobile number <span className="font-normal normal-case text-muted">(optional)</span>
                            </label>
                            <input
                                id="phone"
                                className="field"
                                value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                                inputMode="numeric"
                                autoComplete="tel-national"
                                placeholder="10-digit number"
                            />
                        </div>

                        <div>
                            <label className="label" htmlFor="password">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    className="field pr-12"
                                    value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })}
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

                        <button type="submit" className="btn-primary w-full" disabled={busy}>
                            {busy ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" /> Creating…
                                </>
                            ) : (
                                "Create account"
                            )}
                        </button>
                    </form>

                    <p className="mt-5 text-center text-sm text-muted">
                        Already have an account?{" "}
                        <Link to="/login" className="font-bold text-ink hover:text-primary">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </>
    );
};

export default Register;
