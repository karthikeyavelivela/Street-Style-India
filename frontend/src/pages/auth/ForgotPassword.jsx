import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, MailCheck } from "lucide-react";
import Seo from "../../components/ui/Seo";
import api, { errorMessage } from "../../lib/api";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [devLink, setDevLink] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setError("");
        setBusy(true);
        try {
            const { data } = await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
            setSent(true);
            // Outside production the API hands back the link so the flow is testable without email.
            if (data.devResetLink) setDevLink(data.devResetLink);
        } catch (err) {
            setError(errorMessage(err, "Could not start the reset"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Seo title="Forgot password" noIndex />

            <div className="shell flex min-h-[70vh] items-center justify-center px-4 py-8 sm:px-6">
                <div className="w-full max-w-sm">
                    {sent ? (
                        <div className="text-center">
                            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary">
                                <MailCheck size={24} />
                            </span>
                            <h1 className="mt-4 font-display text-2xl">CHECK YOUR EMAIL</h1>
                            <p className="mt-2 text-sm leading-relaxed text-muted">
                                If <span className="font-semibold text-ink">{email}</span> is registered, a reset link is on
                                its way. The link works for 30 minutes.
                            </p>

                            {devLink && (
                                <p className="mt-4 break-all rounded-xl bg-surface-alt p-3 text-left text-[11px] text-muted">
                                    Development only — open this link to reset:
                                    <a href={devLink} className="mt-1 block font-semibold text-primary">
                                        {devLink}
                                    </a>
                                </p>
                            )}

                            <Link to="/login" className="btn-outline mt-6 w-full">
                                Back to sign in
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div className="text-center">
                                <h1 className="font-display text-2xl">RESET YOUR PASSWORD</h1>
                                <p className="mt-1 text-sm text-muted">We will email you a link to set a new one.</p>
                            </div>

                            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                                {error && (
                                    <p
                                        role="alert"
                                        className="rounded-xl bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary"
                                    >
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
                                        required
                                    />
                                </div>

                                <button type="submit" className="btn-primary w-full" disabled={busy}>
                                    {busy ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" /> Sending…
                                        </>
                                    ) : (
                                        "Send reset link"
                                    )}
                                </button>
                            </form>

                            <p className="mt-5 text-center text-sm text-muted">
                                <Link to="/login" className="font-bold text-ink hover:text-primary">
                                    Back to sign in
                                </Link>
                            </p>
                        </>
                    )}
                </div>
            </div>
        </>
    );
};

export default ForgotPassword;
