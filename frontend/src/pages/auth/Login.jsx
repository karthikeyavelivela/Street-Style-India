import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Seo from "../../components/ui/Seo";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const toast = useToast();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const redirectTo = location.state?.from || "/";

    const submit = async (event) => {
        event.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Enter your email and password.");
            return;
        }

        setBusy(true);
        const result = await login(email.trim().toLowerCase(), password);
        setBusy(false);

        if (!result.ok) {
            setError(result.message);
            return;
        }

        toast.success(`Welcome back, ${result.user.name.split(" ")[0]}`);
        navigate(result.user.role === "admin" ? "/admin" : redirectTo, { replace: true });
    };

    return (
        <>
            <Seo title="Sign in" description="Sign in to your Street Style India account." noIndex />

            <div className="shell flex min-h-[70vh] items-center justify-center px-4 py-8 sm:px-6">
                <div className="w-full max-w-sm">
                    <div className="text-center">
                        <img src="/logo.png" alt="Street Style India" className="dark:invert mx-auto h-12 w-auto" />
                        <h1 className="mt-4 font-display text-2xl">WELCOME BACK</h1>
                        <p className="mt-1 text-sm text-muted">Sign in to track orders and save your favourites.</p>
                    </div>

                    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                        {error && (
                            <p role="alert" className="rounded-xl bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary">
                                {error}
                            </p>
                        )}

                        <div>
                            <label className="label" htmlFor="email">
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                className="field"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                inputMode="email"
                                autoCapitalize="none"
                                spellCheck="false"
                                placeholder="you@example.com"
                                required
                            />
                        </div>

                        <div>
                            <div className="flex items-baseline justify-between">
                                <label className="label" htmlFor="password">
                                    Password
                                </label>
                                <Link to="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                                    Forgot password?
                                </Link>
                            </div>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    className="field pr-12"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    placeholder="Your password"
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
                        </div>

                        <button type="submit" className="btn-primary w-full" disabled={busy}>
                            {busy ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" /> Signing in…
                                </>
                            ) : (
                                "Sign in"
                            )}
                        </button>
                    </form>

                    <p className="mt-5 text-center text-sm text-muted">
                        New here?{" "}
                        <Link to="/register" className="font-bold text-ink hover:text-primary">
                            Create an account
                        </Link>
                    </p>
                </div>
            </div>
        </>
    );
};

export default Login;
