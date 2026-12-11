/** Default home page layout created by `npm run seed`. Editable in /admin/sections. */
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=1800`;

const sections = [
    {
        type: "hero",
        title: "STREET STYLE INDIA",
        subtitle: "Oversized fits, bold prints, built for the Indian street.",
        order: 0,
        isActive: true,
        slides: [
            {
                title: "NEW DROP IS LIVE",
                subtitle: "Heavyweight hoodies and oversized tees",
                image: img("photo-1483985988355-763728e1935b"),
                cta: "Shop the drop",
                link: "/shop?sort=latest",
            },
            {
                title: "OVERSIZED, DONE RIGHT",
                subtitle: "240 GSM cotton. Boxy fit. No cling.",
                image: img("photo-1441986300917-64674bd600d8"),
                cta: "Shop oversized",
                link: "/shop?category=Oversized",
            },
        ],
    },
    {
        type: "featured-categories",
        title: "SHOP BY CATEGORY",
        order: 1,
        isActive: true,
        categories: [
            { title: "Hoodies", image: img("photo-1578587018452-892bacefd3f2"), link: "/shop?category=Hoodies" },
            { title: "T-Shirts", image: img("photo-1503342394128-c104d54dba01"), link: "/shop?category=T-Shirts" },
            { title: "Oversized", image: img("photo-1618354691373-d851c5c3a990"), link: "/shop?category=Oversized" },
            { title: "Bottoms", image: img("photo-1517445312882-bc9910d016b7"), link: "/shop?category=Bottoms" },
            { title: "Jackets", image: img("photo-1591047139829-d91aecb6caea"), link: "/shop?category=Jackets" },
            { title: "Shirts", image: img("photo-1596755094514-f87e34085b2c"), link: "/shop?category=Shirts" },
        ],
    },
    { type: "new-arrivals", title: "NEW ARRIVALS", subtitle: "Fresh in this week", order: 2, isActive: true },
    { type: "trending-products", title: "TRENDING NOW", subtitle: "What everyone is wearing", order: 3, isActive: true },
    { type: "scrolling-text", content: "FREE SHIPPING OVER ₹999 • EASY 7-DAY RETURNS • MADE IN INDIA", order: 4, isActive: true },
    {
        /* Posters only to begin with: the row shows them as a lookbook until you
           add real clips in /admin/sections, so nothing heavy loads on a phone. */
        type: "video-reels",
        title: "ON THE STREET",
        subtitle: "Styled by you",
        order: 5,
        isActive: true,
        reels: [
            { title: "Oversized, layered", poster: img("photo-1529139574466-a303027c1d8b"), link: "/shop?category=Oversized" },
            { title: "Denim on denim", poster: img("photo-1495105787522-5334e3ffa0ef"), link: "/shop?category=Jackets" },
            { title: "Everyday tees", poster: img("photo-1490481651871-ab68de25d43d"), link: "/shop?category=T-Shirts" },
            { title: "Street fits", poster: img("photo-1469334031218-e382a71b716b"), link: "/shop" },
        ],
    },
    { type: "why-choose", title: "WHY SSI", order: 6, isActive: true },
    { type: "customer-reviews", title: "WHAT YOU SAID", order: 7, isActive: true },
    { type: "newsletter", title: "GET 10% OFF YOUR FIRST ORDER", subtitle: "Drops, restocks and nothing else.", order: 8, isActive: true },
];

export default sections;
