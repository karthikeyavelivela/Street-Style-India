import { Link } from "react-router-dom";
import Seo from "../components/ui/Seo";
import PageHeader from "../components/ui/PageHeader";

const STEPS = [
    { n: 1, title: "Open the order", body: "Go to My Orders and pick the order you want to return." },
    { n: 2, title: "Tell us why", body: "Request a cancellation or return, and say what went wrong." },
    { n: 3, title: "Hand it over", body: "We arrange a pickup at your address wherever the courier allows it." },
    { n: 4, title: "Get your money", body: "Refunds land in 5–7 working days after the parcel reaches us." },
];

const Returns = () => (
    <>
        <Seo
            title="Returns & refunds"
            description="7-day returns at Street Style India — unworn, with tags, refunded in 5–7 working days."
        />

        <PageHeader
            eyebrow="Peace of mind"
            title="RETURNS &amp; REFUNDS"
            intro="Seven days to change your mind. No restocking fee, no awkward questions."
        />

        <div className="shell px-4 py-10 sm:px-6 lg:px-8">
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((step) => (
                    <li key={step.n} className="card p-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                            {step.n}
                        </span>
                        <h2 className="mt-2.5 text-sm font-bold uppercase tracking-wider">{step.title}</h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
                    </li>
                ))}
            </ol>

            <div className="mt-10 max-w-2xl space-y-4 text-sm leading-relaxed text-ink/80">
                <h2 className="font-display text-xl">WHAT WE CAN TAKE BACK</h2>
                <p>
                    Anything unworn and unwashed, with the original tags still on, within 7 days of delivery. Keep the
                    packaging if you can — it makes the pickup easier.
                </p>
                <p>
                    We cannot take back innerwear, socks, or pieces marked <strong>final sale</strong> on the product page,
                    for hygiene reasons.
                </p>
                <h2 className="font-display text-xl">EXCHANGES</h2>
                <p>
                    Need another size? Ask for a return and place a fresh order for the size you want — that way the piece
                    is reserved for you instead of selling out while the parcel travels.
                </p>
                <h2 className="font-display text-xl">REFUNDS</h2>
                <p>
                    Online payments go back to the same card, UPI ID or wallet. For Cash on Delivery we refund by bank
                    transfer, so we will ask for your account details once.
                </p>
                <p>
                    <Link to="/my-orders" className="btn-primary mt-2 inline-flex">
                        Start a return
                    </Link>
                </p>
            </div>
        </div>
    </>
);

export default Returns;
