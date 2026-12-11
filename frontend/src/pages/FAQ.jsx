import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import Seo from "../components/ui/Seo";
import PageHeader from "../components/ui/PageHeader";
import cn from "../lib/cn";

const FAQS = [
    {
        q: "How long does delivery take?",
        a: "Orders leave our studio in 1–2 working days. Metro cities usually get them in 3–4 days, the rest of India in 5–7.",
    },
    {
        q: "Do you offer Cash on Delivery?",
        a: "Yes, on every pincode our courier serves. You can also pay online by UPI, card, net banking or wallet.",
    },
    {
        q: "How do I pick the right size?",
        a: "Every product page has a size chart with chest and length in inches. Our fits are oversized, so if you are between sizes take the smaller one.",
    },
    {
        q: "Can I return or exchange something?",
        a: "Yes — 7 days from delivery, unworn and with tags on. Start it from My Orders or message support.",
    },
    {
        q: "When do you restock a sold-out drop?",
        a: "Usually we do not. Drops are small runs. Add the piece to your wishlist and we will show it again if it comes back.",
    },
    {
        q: "How do I track my order?",
        a: "Open My Orders and pick the order. The status line shows exactly where it is, from placed to delivered.",
    },
    {
        q: "Is Cash on Delivery charged extra?",
        a: "No. COD is free. Shipping is free over ₹999, and ₹79 below that.",
    },
];

const FAQ = () => {
    const [open, setOpen] = useState(0);

    return (
        <>
            <Seo
                title="FAQ"
                description="Answers on delivery, sizes, returns, Cash on Delivery and order tracking at Street Style India."
            />

            <PageHeader eyebrow="Help" title="FREQUENTLY ASKED" intro="The questions we get most, answered plainly." />

            <div className="shell px-4 py-10 sm:px-6 lg:px-8">
                <ul className="mx-auto max-w-2xl divide-y divide-line border-y border-line">
                    {FAQS.map((item, index) => {
                        const isOpen = open === index;
                        return (
                            <li key={item.q}>
                                <button
                                    type="button"
                                    onClick={() => setOpen(isOpen ? -1 : index)}
                                    aria-expanded={isOpen}
                                    className="flex w-full items-center justify-between gap-4 py-4 text-left"
                                >
                                    <span className="text-sm font-semibold sm:text-base">{item.q}</span>
                                    <ChevronDown
                                        size={18}
                                        className={cn("shrink-0 text-muted transition-transform", isOpen && "rotate-180")}
                                    />
                                </button>
                                {isOpen && <p className="pb-4 pr-8 text-sm leading-relaxed text-muted">{item.a}</p>}
                            </li>
                        );
                    })}
                </ul>

                <p className="mt-8 text-center text-sm text-muted">
                    Still stuck?{" "}
                    <Link to="/contact" className="font-bold text-ink hover:text-primary">
                        Contact us
                    </Link>
                </p>
            </div>
        </>
    );
};

export default FAQ;
