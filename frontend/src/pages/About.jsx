import { Link } from "react-router-dom";
import { Factory, Heart, Recycle, Sparkles } from "lucide-react";
import Seo from "../components/ui/Seo";
import PageHeader from "../components/ui/PageHeader";

const VALUES = [
    {
        icon: Sparkles,
        title: "Street first",
        body: "Every drop starts on the street, not in a boardroom. We design what people are already wearing, then make it better.",
    },
    {
        icon: Factory,
        title: "Made in India",
        body: "Cut and stitched with small units we know by name, in fabric we can stand behind.",
    },
    {
        icon: Recycle,
        title: "Small batches",
        body: "We print in short runs. Less waste, fewer leftovers, and pieces that do not turn up on everyone.",
    },
    {
        icon: Heart,
        title: "Fair returns",
        body: "Seven days to change your mind, no questions and no restocking fees.",
    },
];

const About = () => (
    <>
        <Seo
            title="About us"
            description="Street Style India designs small-batch streetwear in India — oversized fits, heavy cotton and prints made to last."
        />

        <PageHeader
            eyebrow="Our story"
            title="STREETWEAR, BUILT IN INDIA"
            intro="Street Style India started in 2023 with one oversized tee and a printer in a Hyderabad garage. Today we drop small runs of streetwear made in India, for people who dress for themselves."
        />

        <div className="shell px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2">
                <div className="space-y-4 text-sm leading-relaxed text-ink/80 sm:text-base">
                    <p>
                        We were tired of paying import prices for fabric that fell apart after four washes. So we made our
                        own: 240 GSM cotton, boxy cuts, prints that survive the laundry.
                    </p>
                    <p>
                        Nothing here is mass produced. A drop is usually 60 to 200 pieces, and when it sells out it is
                        normally gone. That keeps our quality tight and our racks honest.
                    </p>
                    <p>
                        We sell online across India, and run a studio in Hyderabad where you can try things on, swap a size
                        or just say hello.
                    </p>
                    <Link to="/shop" className="btn-primary mt-2 inline-flex">
                        Shop the current drop
                    </Link>
                </div>

                <ul className="grid gap-3 sm:grid-cols-2">
                    {VALUES.map(({ icon: Icon, title, body }) => (
                        <li key={title} className="card p-4">
                            <Icon size={20} className="text-primary" />
                            <h2 className="mt-2.5 text-sm font-bold uppercase tracking-wider">{title}</h2>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    </>
);

export default About;
