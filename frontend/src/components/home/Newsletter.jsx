import { useState } from "react";
import { useToast } from "../../context/ToastContext";

const Newsletter = ({ sectionData }) => {
    const [email, setEmail] = useState("");
    const toast = useToast();

    const submit = (event) => {
        event.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            toast.error("Enter a valid email address");
            return;
        }
        try {
            const list = JSON.parse(localStorage.getItem("ssi.newsletter") || "[]");
            localStorage.setItem("ssi.newsletter", JSON.stringify([...new Set([...list, email])]));
        } catch {
            /* ignore */
        }
        setEmail("");
        toast.success("You're on the list.");
    };

    return (
        <section className="section" aria-labelledby="newsletter-heading">
            <div className="shell">
                <div className="rounded-[var(--radius-card)] bg-secondary px-5 py-8 text-white sm:px-10 sm:py-12">
                    <div className="max-w-xl">
                        <h2 id="newsletter-heading" className="font-display text-xl sm:text-3xl">
                            {sectionData?.title || "GET 10% OFF YOUR FIRST ORDER"}
                        </h2>
                        <p className="mt-2 text-sm text-white/75">
                            {sectionData?.subtitle || "Drops, restocks and nothing else. Unsubscribe any time."}
                        </p>

                        <form onSubmit={submit} className="mt-5 flex flex-col gap-2 sm:flex-row">
                            <label className="sr-only" htmlFor="newsletter-email">
                                Email address
                            </label>
                            <input
                                id="newsletter-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                autoComplete="email"
                                className="field flex-1 border-transparent"
                            />
                            <button type="submit" className="btn-primary shrink-0 px-8">
                                Get my code
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Newsletter;
