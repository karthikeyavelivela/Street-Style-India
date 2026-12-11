import { useState } from "react";
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import Seo from "../components/ui/Seo";
import PageHeader from "../components/ui/PageHeader";

const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "support@streetstyleindia.in";
const SUPPORT_PHONE = import.meta.env.VITE_SUPPORT_PHONE || "+91 98765 43210";

const Contact = () => {
    const [form, setForm] = useState({ name: "", email: "", orderNumber: "", message: "" });

    // No mail service is wired yet, so the form composes a message in the
    // customer's own mail app instead of silently dropping it.
    const submit = (event) => {
        event.preventDefault();
        const subject = `Support request${form.orderNumber ? ` — order #${form.orderNumber}` : ""}`;
        const body = `Name: ${form.name}\nEmail: ${form.email}\nOrder: ${form.orderNumber || "—"}\n\n${form.message}`;
        window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };

    return (
        <>
            <Seo title="Contact us" description="Reach Street Style India support by email or phone, Monday to Saturday." />

            <PageHeader
                eyebrow="We're here"
                title="CONTACT US"
                intro="Questions about a size, an order or a return? Message us and we usually reply the same working day."
            />

            <div className="shell grid gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
                <ul className="space-y-3">
                    <li className="card flex items-start gap-3 p-4">
                        <Mail size={20} className="mt-0.5 shrink-0 text-primary" />
                        <div>
                            <h2 className="text-sm font-bold uppercase tracking-wider">Email</h2>
                            <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1 block text-sm text-muted hover:text-primary">
                                {SUPPORT_EMAIL}
                            </a>
                        </div>
                    </li>
                    <li className="card flex items-start gap-3 p-4">
                        <Phone size={20} className="mt-0.5 shrink-0 text-primary" />
                        <div>
                            <h2 className="text-sm font-bold uppercase tracking-wider">Phone &amp; WhatsApp</h2>
                            <a
                                href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`}
                                className="mt-1 block text-sm text-muted hover:text-primary"
                            >
                                {SUPPORT_PHONE}
                            </a>
                        </div>
                    </li>
                    <li className="card flex items-start gap-3 p-4">
                        <Clock size={20} className="mt-0.5 shrink-0 text-primary" />
                        <div>
                            <h2 className="text-sm font-bold uppercase tracking-wider">Hours</h2>
                            <p className="mt-1 text-sm text-muted">Monday to Saturday, 10am – 7pm IST</p>
                        </div>
                    </li>
                    <li className="card flex items-start gap-3 p-4">
                        <MapPin size={20} className="mt-0.5 shrink-0 text-primary" />
                        <div>
                            <h2 className="text-sm font-bold uppercase tracking-wider">Studio</h2>
                            <p className="mt-1 text-sm text-muted">Hyderabad, Telangana 500001, India</p>
                        </div>
                    </li>
                </ul>

                <form onSubmit={submit} className="card space-y-4 p-4 sm:p-5">
                    <div>
                        <label className="label" htmlFor="c-name">
                            Your name
                        </label>
                        <input
                            id="c-name"
                            className="field"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            autoComplete="name"
                            required
                        />
                    </div>
                    <div>
                        <label className="label" htmlFor="c-email">
                            Your email
                        </label>
                        <input
                            id="c-email"
                            type="email"
                            className="field"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            autoComplete="email"
                            inputMode="email"
                            required
                        />
                    </div>
                    <div>
                        <label className="label" htmlFor="c-order">
                            Order number <span className="font-normal normal-case text-muted">(optional)</span>
                        </label>
                        <input
                            id="c-order"
                            className="field"
                            value={form.orderNumber}
                            onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                            inputMode="numeric"
                        />
                    </div>
                    <div>
                        <label className="label" htmlFor="c-message">
                            How can we help?
                        </label>
                        <textarea
                            id="c-message"
                            className="field min-h-32"
                            value={form.message}
                            onChange={(e) => setForm({ ...form, message: e.target.value })}
                            required
                        />
                    </div>
                    <button type="submit" className="btn-primary w-full">
                        <Send size={16} /> Send message
                    </button>
                    <p className="text-center text-[11px] text-muted">
                        This opens your mail app with the message ready to send to {SUPPORT_EMAIL}.
                    </p>
                </form>
            </div>
        </>
    );
};

export default Contact;
