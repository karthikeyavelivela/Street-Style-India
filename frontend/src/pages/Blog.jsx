import { Link } from "react-router-dom";
import Seo from "../components/ui/Seo";
import PageHeader from "../components/ui/PageHeader";
import Img from "../components/ui/Img";
import { dateLong } from "../lib/format";

const POSTS = [
    {
        id: 1,
        title: "The rise of streetwear in India",
        date: "2026-01-15",
        image: "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&q=80&w=1000",
        excerpt: "How urban fashion took over the streets of Mumbai, Delhi and Hyderabad — and what comes next.",
        readMinutes: 5,
    },
    {
        id: 2,
        title: "Why oversized hoodies are here to stay",
        date: "2026-01-10",
        image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&q=80&w=1000",
        excerpt: "Comfort met style and never looked back. A short history of the wardrobe staple we keep reprinting.",
        readMinutes: 4,
    },
    {
        id: 3,
        title: "Style guide: monochrome aesthetics",
        date: "2026-01-05",
        image: "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&q=80&w=1000",
        excerpt: "Black, white and every grey between. How to build a wardrobe that always matches itself.",
        readMinutes: 6,
    },
];

const Blog = () => (
    <>
        <Seo
            title="The blog"
            description="Street style notes, fit guides and drop stories from the Street Style India studio."
        />

        <PageHeader eyebrow="Journal" title="THE BLOG" intro="Fit guides, drop stories and what we are watching on the street." />

        <div className="shell px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {POSTS.map((post) => (
                    <article key={post.id} className="group">
                        <Img
                            src={post.image}
                            alt={post.title}
                            width={800}
                            height={600}
                            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                            wrapperClassName="aspect-[4/3] rounded-xl"
                            className="transition-transform duration-500 group-hover:scale-105"
                        />
                        <p className="mt-3 text-xs text-muted">
                            {dateLong(post.date)} · {post.readMinutes} min read
                        </p>
                        <h2 className="mt-1 text-base font-bold leading-snug">{post.title}</h2>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{post.excerpt}</p>
                    </article>
                ))}
            </div>

            <p className="mt-10 text-center text-sm text-muted">
                More soon. In the meantime,{" "}
                <Link to="/shop" className="font-bold text-ink hover:text-primary">
                    see what is in stock
                </Link>
                .
            </p>
        </div>
    </>
);

export default Blog;
