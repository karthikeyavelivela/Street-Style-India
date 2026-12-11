import { PackageCheck, RefreshCcw, ShieldCheck, Truck } from "lucide-react";

const DEFAULTS = [
    { icon: Truck, title: "Free shipping over ₹999", text: "Dispatched from Hyderabad in 24–48 hours." },
    { icon: RefreshCcw, title: "7-day easy returns", text: "Wrong size? Send it back, no questions." },
    { icon: PackageCheck, title: "Heavyweight fabric", text: "180–400 GSM cotton, pre-shrunk and bio-washed." },
    { icon: ShieldCheck, title: "Secure payments", text: "Razorpay UPI, cards and Cash on Delivery." },
];

const WhyChoose = ({ sectionData }) => (
    <section className="bg-surface-alt" aria-labelledby="why-heading">
        <div className="shell section">
            <h2 id="why-heading" className="font-display text-xl sm:text-2xl">
                {sectionData?.title || "WHY SSI"}
            </h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
                {DEFAULTS.map(({ icon: Icon, title, text }) => (
                    <li key={title} className="card flex gap-3 p-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                            <Icon size={18} aria-hidden="true" />
                        </span>
                        <span>
                            <span className="block text-sm font-bold">{title}</span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-muted">{text}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    </section>
);

export default WhyChoose;
