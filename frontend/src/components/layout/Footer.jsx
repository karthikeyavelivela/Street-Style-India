import { useState } from "react";
import { Link } from "react-router-dom";
import { AtSign, Mail, MapPin, Phone } from "lucide-react";
import { useToast } from "../../context/ToastContext";

const COLUMNS = [
    {
        title: "Shop",
        links: [
            { label: "New In", to: "/shop?sort=latest" },
            { label: "T-Shirts", to: "/shop?category=T-Shirts" },
            { label: "Hoodies", to: "/shop?category=Hoodies" },
            { label: "Oversized", to: "/shop?category=Oversized" },
        ],
    },
    {
        title: "Help",
        links: [
            { label: "Shipping", to: "/shipping" },
            { label: "Returns", to: "/returns" },
            { label: "FAQ", to: "/faq" },
            { label: "Contact", to: "/contact" },
        ],
    },
    {
        title: "Company",
        links: [
            { label: "About us", to: "/about" },
            { label: "Blog", to: "/blog" },
            { label: "Track order", to: "/orders" },
        ],
    },
];

const Footer = () => {
    const [email, setEmail] = useState("");
    const toast = useToast();
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "support@streetstyleindia.in";
    const supportPhone = import.meta.env.VITE_SUPPORT_PHONE || "+91 90000 00000";

    const subscribe = (event) => {
        event.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            toast.error("Enter a valid email address");
            return;
        }
        // Stored locally until a mailing provider is connected.
        try {
            const list = JSON.parse(localStorage.getItem("ssi.newsletter") || "[]");
            localStorage.setItem("ssi.newsletter", JSON.stringify([...new Set([...list, email])]));
        } catch {
            /* ignore */
        }
        setEmail("");
        toast.success("You're on the list. Watch your inbox for the next drop.");
    };

    return (
        <footer className="mt-14 border-t border-line bg-surface-alt pb-20 lg:pb-0">
            <div className="shell px-4 py-10 sm:px-6 lg:px-8">
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-5">
                    <div className="lg:col-span-2">
                        <Link to="/" className="flex items-center gap-2">
                            <img src="/logo.png" alt="Street Style India" className="h-10 w-auto" width="40" height="40" />
                            <span className="font-display text-base leading-none">
                                STREET STYLE
                                <span className="block text-[10px] tracking-[0.3em] text-primary">INDIA</span>
                            </span>
                        </Link>
                        <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                            Heavyweight streetwear cut for the Indian street. Designed and made in India,
                            shipped from Hyderabad.
                        </p>

                        <form onSubmit={subscribe} className="mt-5 max-w-sm">
                            <label htmlFor="newsletter" className="label">
                                Get 10% off your first order
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="newsletter"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="field"
                                    autoComplete="email"
                                />
                                <button type="submit" className="btn-dark shrink-0">
                                    Join
                                </button>
                            </div>
                        </form>
                    </div>

                    {COLUMNS.map((column) => (
                        <nav key={column.title} aria-label={column.title}>
                            <h2 className="text-xs font-bold uppercase tracking-widest">{column.title}</h2>
                            <ul className="mt-3 space-y-1">
                                {column.links.map((link) => (
                                    <li key={link.label}>
                                        <Link
                                            to={link.to}
                                            className="flex min-h-9 items-center text-sm text-muted transition-colors hover:text-primary"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}

                    <div>
                        <h2 className="text-xs font-bold uppercase tracking-widest">Reach us</h2>
                        <ul className="mt-3 space-y-2 text-sm text-muted">
                            <li className="flex items-start gap-2">
                                <Mail size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                                <a href={`mailto:${supportEmail}`} className="hover:text-primary">
                                    {supportEmail}
                                </a>
                            </li>
                            <li className="flex items-start gap-2">
                                <Phone size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                                <a href={`tel:${supportPhone.replace(/\s/g, "")}`} className="hover:text-primary">
                                    {supportPhone}
                                </a>
                            </li>
                            <li className="flex items-start gap-2">
                                <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                                Hyderabad, Telangana
                            </li>
                            <li className="flex items-start gap-2">
                                <AtSign size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                                <a
                                    href="https://instagram.com"
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="hover:text-primary"
                                >
                                    @streetstyleindia
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            <div className="border-t border-line">
                <div className="shell flex flex-col gap-2 px-4 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                    <p>© {new Date().getFullYear()} Street Style India. All rights reserved.</p>
                    <p>Payments by Razorpay · Cash on Delivery available</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
