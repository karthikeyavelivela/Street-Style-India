/** Sample catalogue used by `npm run seed`. Images are Cloudinary-free Unsplash URLs. */
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=900`;

const products = [
    {
        name: "Premium Oversized Hoodie",
        category: "Hoodies",
        price: 2499,
        discount: 10,
        description:
            "Heavyweight 400 GSM cotton fleece with a boxy drop-shoulder fit. Brushed inside, ribbed cuffs, kangaroo pocket.",
        images: [img("photo-1556905055-8f358a7a47b2"), img("photo-1578587018452-892bacefd3f2")],
        variants: [
            {
                color: "Black",
                colorHex: "#111111",
                images: [img("photo-1556905055-8f358a7a47b2")],
                sizes: [
                    { size: "S", stock: 10 },
                    { size: "M", stock: 15 },
                    { size: "L", stock: 12 },
                    { size: "XL", stock: 6 },
                ],
            },
            {
                color: "Beige",
                colorHex: "#D9C9B3",
                images: [img("photo-1578587018452-892bacefd3f2")],
                sizes: [
                    { size: "M", stock: 8 },
                    { size: "L", stock: 9 },
                ],
            },
        ],
        featured: true,
        trending: true,
        tag: "hot",
        sku: "SSI-HOOD-001",
    },
    {
        name: "Essential Fleece Hoodie",
        category: "Hoodies",
        price: 2199,
        discount: 15,
        description: "Soft mid-weight fleece hoodie for everyday wear. Pre-shrunk, keeps its shape wash after wash.",
        images: [img("photo-1620799140408-edc6dcb6d633")],
        variants: [
            {
                color: "Grey",
                colorHex: "#9A9A9A",
                sizes: [
                    { size: "M", stock: 20 },
                    { size: "L", stock: 20 },
                    { size: "XL", stock: 10 },
                ],
            },
        ],
        tag: "sale",
        sku: "SSI-HOOD-002",
    },
    {
        name: "Street Graphic Tee",
        category: "T-Shirts",
        price: 899,
        discount: 10,
        description: "180 GSM combed cotton tee with a hand-drawn street print. Bio-washed for a soft finish.",
        images: [img("photo-1503342394128-c104d54dba01"), img("photo-1521572163474-6864f9cf17ab")],
        variants: [
            {
                color: "White",
                colorHex: "#FFFFFF",
                sizes: [
                    { size: "S", stock: 18 },
                    { size: "M", stock: 25 },
                    { size: "L", stock: 30 },
                    { size: "XL", stock: 14 },
                ],
            },
            {
                color: "Black",
                colorHex: "#111111",
                sizes: [
                    { size: "M", stock: 16 },
                    { size: "L", stock: 20 },
                ],
            },
        ],
        featured: true,
        trending: true,
        tag: "new",
        sku: "SSI-TEE-001",
    },
    {
        name: "Vintage Wash Tee",
        category: "T-Shirts",
        price: 999,
        description: "Acid-washed cotton tee with a lived-in look. Every piece washes slightly differently.",
        images: [img("photo-1521572163474-6864f9cf17ab")],
        variants: [
            {
                color: "Charcoal",
                colorHex: "#36454F",
                sizes: [
                    { size: "S", stock: 15 },
                    { size: "M", stock: 12 },
                    { size: "XL", stock: 10 },
                ],
            },
        ],
        trending: true,
        sku: "SSI-TEE-002",
    },
    {
        name: "Oversized Drop Shoulder Tee",
        category: "Oversized",
        price: 1299,
        discount: 5,
        description: "Relaxed drop-shoulder cut in 240 GSM cotton. Longer body, wider sleeve, no cling.",
        images: [img("photo-1583743814966-8936f5b7be1a")],
        variants: [
            {
                color: "Olive",
                colorHex: "#6B7A4F",
                sizes: [
                    { size: "M", stock: 30 },
                    { size: "L", stock: 25 },
                    { size: "XL", stock: 12 },
                ],
            },
        ],
        featured: true,
        sku: "SSI-OVR-001",
    },
    {
        name: "Boxy Fit Oversized Tee",
        category: "Oversized",
        price: 1499,
        discount: 15,
        description: "Structured boxy silhouette that holds its shape. Double-stitched hem and collar.",
        images: [img("photo-1562157873-818bc0726f68")],
        variants: [
            {
                color: "Off White",
                colorHex: "#F3F0E7",
                sizes: [
                    { size: "M", stock: 14 },
                    { size: "L", stock: 18 },
                ],
            },
            {
                color: "Maroon",
                colorHex: "#7B2233",
                sizes: [
                    { size: "L", stock: 10 },
                    { size: "XL", stock: 8 },
                ],
            },
        ],
        tag: "sale",
        sku: "SSI-OVR-002",
    },
    {
        name: "Cargo Joggers",
        category: "Bottoms",
        price: 1799,
        description: "Six-pocket cargo joggers in cotton twill with an elasticated drawcord waist and tapered leg.",
        images: [img("photo-1517445312882-bc9910d016b7")],
        variants: [
            {
                color: "Black",
                colorHex: "#111111",
                sizes: [
                    { size: "M", stock: 11 },
                    { size: "L", stock: 13 },
                    { size: "XL", stock: 7 },
                ],
            },
        ],
        trending: true,
        sku: "SSI-BOT-001",
    },
    {
        name: "Varsity Bomber Jacket",
        category: "Jackets",
        price: 3499,
        discount: 20,
        description: "Classic varsity bomber with ribbed trims, a quilted lining and chenille patchwork.",
        images: [img("photo-1551028719-00167b16eac5")],
        variants: [
            {
                color: "Navy",
                colorHex: "#1F2A44",
                sizes: [
                    { size: "M", stock: 6 },
                    { size: "L", stock: 8 },
                    { size: "XL", stock: 4 },
                ],
            },
        ],
        featured: true,
        tag: "hot",
        sku: "SSI-JKT-001",
    },
];

export default products;
