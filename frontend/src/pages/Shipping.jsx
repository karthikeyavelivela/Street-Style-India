import { Link } from "react-router-dom";
import { IndianRupee, PackageCheck, Timer, Truck } from "lucide-react";
import Seo from "../components/ui/Seo";
import PageHeader from "../components/ui/PageHeader";

const CARDS = [
    { icon: Timer, title: "Dispatch", body: "Orders leave the studio within 1–2 working days." },
    { icon: Truck, title: "Delivery", body: "Metros 3–4 days, rest of India 5–7 days." },
    { icon: IndianRupee, title: "Charges", body: "Free over ₹999. ₹79 below that. No COD fee." },
    { icon: PackageCheck, title: "Tracking", body: "Live status in My Orders, from placed to delivered." },
];

const Shipping = () => (
    <>
        <Seo
            title="Shipping"
            description="Street Style India shipping: dispatch in 1–2 days, free delivery over ₹999, live order tracking."
        />

        <PageHeader
            eyebrow="Delivery"
            title="SHIPPING"
            intro="We ship across India with trusted couriers, and you can follow every order from your account."
        />

        <div className="shell px-4 py-10 sm:px-6 lg:px-8">
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {CARDS.map(({ icon: Icon, title, body }) => (
                    <li key={title} className="card p-4">
                        <Icon size={20} className="text-primary" />
                        <h2 className="mt-2.5 text-sm font-bold uppercase tracking-wider">{title}</h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
                    </li>
                ))}
            </ul>

            <div className="mt-10 max-w-2xl space-y-4 text-sm leading-relaxed text-ink/80">
                <h2 className="font-display text-xl">THE DETAIL</h2>
                <p>
                    We dispatch Monday to Saturday. Orders placed after 4pm are picked up the next working day. Sundays and
                    public holidays are not counted as working days.
                </p>
                <p>
                    Once your parcel is handed to the courier, your order moves to <strong>Shipped</strong> and you will see
                    the date on your order page. If a delivery attempt fails, the courier retries twice before returning the
                    parcel to us.
                </p>
                <p>
                    We do not ship outside India yet. If your pincode is not serviceable for Cash on Delivery, pay online
                    and it will still reach you.
                </p>
                <p>
                    Something late or damaged?{" "}
                    <Link to="/contact" className="font-bold text-primary hover:underline">
                        Tell us
                    </Link>{" "}
                    with your order number and we will chase it.
                </p>
            </div>
        </div>
    </>
);

export default Shipping;
