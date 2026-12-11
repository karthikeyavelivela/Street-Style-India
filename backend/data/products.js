/**
 * Sample catalogue used by `npm run seed`.
 *
 * Photos are Unsplash URLs, picked so each one actually shows the garment it is
 * attached to, and the shop looks like a real shop before you upload your own.
 * Replace them from the admin panel (Products -> edit -> images) whenever you
 * like; nothing in the code depends on them once the products are in the database.
 */
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=900`;

const SIZES = (counts) => Object.entries(counts).map(([size, stock]) => ({ size, stock }));

const products = [
    /* ------------------------------- hoodies -------------------------------- */
    {
        name: "Premium Oversized Hoodie",
        category: "Hoodies",
        price: 2499,
        discount: 10,
        description:
            "Heavyweight 400 GSM cotton fleece with a boxy drop-shoulder fit. Brushed inside, ribbed cuffs, kangaroo pocket.",
        images: [img("photo-1578587018452-892bacefd3f2"), img("photo-1485230895905-ec40ba36b9bc")],
        variants: [
            {
                color: "Rust",
                colorHex: "#C2561F",
                images: [img("photo-1578587018452-892bacefd3f2")],
                sizes: SIZES({ S: 10, M: 15, L: 12, XL: 6 }),
            },
            {
                color: "Red",
                colorHex: "#B32238",
                images: [img("photo-1485230895905-ec40ba36b9bc")],
                sizes: SIZES({ M: 8, L: 9 }),
            },
        ],
        featured: true,
        trending: true,
        tag: "hot",
        sku: "SSI-HOOD-001",
    },
    {
        name: "Essential Fleece Sweatshirt",
        category: "Hoodies",
        price: 2199,
        discount: 15,
        description: "Soft mid-weight fleece crew for everyday wear. Pre-shrunk, keeps its shape wash after wash.",
        images: [img("photo-1620799140408-edc6dcb6d633")],
        variants: [{ color: "Off White", colorHex: "#F2F0EC", sizes: SIZES({ M: 20, L: 20, XL: 10 }) }],
        tag: "sale",
        sku: "SSI-HOOD-002",
    },
    {
        name: "Knit Layer Hoodie",
        category: "Hoodies",
        price: 2699,
        discount: 10,
        description:
            "Mid-weight knit hoodie that layers under a jacket without bulk. Ribbed hem, clean topstitched seams.",
        images: [img("photo-1556905055-8f358a7a47b2")],
        variants: [{ color: "Rust", colorHex: "#C2561F", sizes: SIZES({ S: 6, M: 11, L: 9, XL: 5 }) }],
        trending: true,
        tag: "new",
        sku: "SSI-HOOD-003",
    },

    /* ------------------------------- t-shirts ------------------------------- */
    {
        name: "Street Graphic Tee",
        category: "T-Shirts",
        price: 899,
        discount: 10,
        description: "180 GSM combed cotton tee with a hand-drawn street print. Bio-washed for a soft finish.",
        images: [img("photo-1503342394128-c104d54dba01"), img("photo-1583743814966-8936f5b7be1a")],
        variants: [
            {
                color: "Black",
                colorHex: "#111111",
                images: [img("photo-1503342394128-c104d54dba01")],
                sizes: SIZES({ S: 18, M: 25, L: 30, XL: 14 }),
            },
            {
                color: "Charcoal",
                colorHex: "#36454F",
                images: [img("photo-1583743814966-8936f5b7be1a")],
                sizes: SIZES({ M: 16, L: 20 }),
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
        description: "Garment-washed cotton tee with a lived-in feel. Every piece washes slightly differently.",
        images: [img("photo-1552374196-c4e7ffc6e126")],
        variants: [{ color: "Washed White", colorHex: "#EDEAE4", sizes: SIZES({ S: 15, M: 12, XL: 10 }) }],
        trending: true,
        sku: "SSI-TEE-002",
    },
    {
        name: "Heavyweight Plain Tee",
        category: "T-Shirts",
        price: 1099,
        description:
            "240 GSM plain tee that holds its shape. Ribbed collar, shoulder-to-shoulder tape, double-needle hem.",
        images: [img("photo-1521572163474-6864f9cf17ab"), img("photo-1562157873-818bc0726f68")],
        variants: [
            {
                color: "White",
                colorHex: "#FFFFFF",
                images: [img("photo-1521572163474-6864f9cf17ab")],
                sizes: SIZES({ S: 20, M: 24, L: 22, XL: 12 }),
            },
            {
                color: "Navy",
                colorHex: "#1F2A44",
                images: [img("photo-1562157873-818bc0726f68")],
                sizes: SIZES({ M: 18, L: 18, XL: 9 }),
            },
        ],
        sku: "SSI-TEE-003",
    },
    {
        name: "Pocket Print Tee",
        category: "T-Shirts",
        price: 949,
        discount: 10,
        description: "Chest-print tee in soft combed cotton. Everyday cut, not too slim, not too wide.",
        images: [img("photo-1527719327859-c6ce80353573")],
        variants: [{ color: "White", colorHex: "#FFFFFF", sizes: SIZES({ M: 14, L: 16, XL: 8 }) }],
        tag: "sale",
        sku: "SSI-TEE-004",
    },

    /* ------------------------------- oversized ------------------------------ */
    {
        name: "Oversized Drop Shoulder Tee",
        category: "Oversized",
        price: 1299,
        discount: 5,
        description: "Relaxed drop-shoulder cut in 240 GSM cotton. Longer body, wider sleeve, no cling.",
        images: [img("photo-1618354691373-d851c5c3a990")],
        variants: [{ color: "Black", colorHex: "#111111", sizes: SIZES({ M: 30, L: 25, XL: 12 }) }],
        featured: true,
        sku: "SSI-OVR-001",
    },
    {
        name: "Boxy Fit Oversized Tee",
        category: "Oversized",
        price: 1499,
        discount: 15,
        description: "Structured boxy silhouette that holds its shape. Double-stitched hem and collar.",
        images: [img("photo-1507003211169-0a1dd7228f2d")],
        variants: [{ color: "Off White", colorHex: "#F3F0E7", sizes: SIZES({ M: 14, L: 18, XL: 8 }) }],
        tag: "sale",
        sku: "SSI-OVR-002",
    },
    {
        name: "Oversized Colour Pack Tee",
        category: "Oversized",
        price: 1399,
        description: "The same oversized block in six colours. Heavy cotton, raw-edge sleeve, pre-washed.",
        images: [img("photo-1489987707025-afc232f7ea0f")],
        variants: [
            { color: "Mustard", colorHex: "#D8A32B", sizes: SIZES({ M: 12, L: 15, XL: 7 }) },
            { color: "Forest", colorHex: "#2F4A36", sizes: SIZES({ M: 9, L: 11 }) },
        ],
        trending: true,
        tag: "new",
        sku: "SSI-OVR-003",
    },

    /* -------------------------------- bottoms ------------------------------- */
    {
        name: "Cargo Joggers",
        category: "Bottoms",
        price: 1799,
        description: "Six-pocket cargo joggers in cotton twill with an elasticated drawcord waist and tapered leg.",
        images: [img("photo-1517445312882-bc9910d016b7")],
        variants: [{ color: "Grey", colorHex: "#8E8E8E", sizes: SIZES({ M: 11, L: 13, XL: 7 }) }],
        trending: true,
        sku: "SSI-BOT-001",
    },
    {
        name: "Baggy Straight Jeans",
        category: "Bottoms",
        price: 2299,
        discount: 10,
        description: "Rigid 13 oz denim in a straight baggy leg. Sits at the waist, stacks over sneakers.",
        images: [
            img("photo-1542272604-787c3835535d"),
            img("photo-1541099649105-f69ad21f3246"),
            img("photo-1593030761757-71fae45fa0e7"),
        ],
        variants: [{ color: "Mid Blue", colorHex: "#4A6D99", sizes: SIZES({ 30: 8, 32: 12, 34: 10, 36: 5 }) }],
        sizeChart: "Waist in inches. Between sizes? Take the larger one.",
        featured: true,
        sku: "SSI-BOT-002",
    },
    {
        name: "Straight Fit Chinos",
        category: "Bottoms",
        price: 1899,
        discount: 20,
        description: "Cotton chinos with a clean straight leg. Wear them to work, wear them out after.",
        images: [img("photo-1515886657613-9f3515b0c78f")],
        variants: [{ color: "Mustard", colorHex: "#D8A32B", sizes: SIZES({ 30: 9, 32: 14, 34: 11 }) }],
        sizeChart: "Waist in inches.",
        tag: "sale",
        sku: "SSI-BOT-003",
    },
    {
        name: "Easy Denim Pants",
        category: "Bottoms",
        price: 2099,
        description: "Softer denim in a relaxed leg, washed down so they feel worn in from day one.",
        images: [img("photo-1605518216938-7c31b7b14ad0")],
        variants: [{ color: "Indigo", colorHex: "#2F4468", sizes: SIZES({ 30: 6, 32: 9, 34: 7 }) }],
        sizeChart: "Waist in inches.",
        sku: "SSI-BOT-004",
    },

    /* -------------------------------- jackets ------------------------------- */
    {
        name: "Varsity Bomber Jacket",
        category: "Jackets",
        price: 3499,
        discount: 20,
        description: "Classic bomber with ribbed trims, a quilted lining and a heavy two-way zip.",
        images: [img("photo-1591047139829-d91aecb6caea")],
        variants: [{ color: "Rust", colorHex: "#B5582A", sizes: SIZES({ M: 6, L: 8, XL: 4 }) }],
        featured: true,
        tag: "hot",
        sku: "SSI-JKT-001",
    },
    {
        name: "Washed Denim Jacket",
        category: "Jackets",
        price: 3199,
        description: "Trucker-style denim jacket, stone washed and softened. Button front, chest flap pockets.",
        images: [img("photo-1495105787522-5334e3ffa0ef"), img("photo-1551537482-f2075a1d41f2")],
        variants: [
            {
                color: "Light Blue",
                colorHex: "#8FB0D3",
                images: [img("photo-1495105787522-5334e3ffa0ef")],
                sizes: SIZES({ M: 7, L: 9, XL: 5 }),
            },
        ],
        trending: true,
        sku: "SSI-JKT-002",
    },
    {
        name: "Coach Jacket",
        category: "Jackets",
        price: 2899,
        discount: 10,
        description: "Lightweight coach jacket with a water-repellent shell and a snap front. Good for city rain.",
        images: [img("photo-1551028719-00167b16eac5")],
        variants: [{ color: "Black", colorHex: "#111111", sizes: SIZES({ M: 10, L: 10, XL: 6 }) }],
        tag: "new",
        sku: "SSI-JKT-003",
    },
    {
        name: "Utility Overshirt Jacket",
        category: "Jackets",
        price: 2699,
        description: "Four-pocket overshirt in brushed cotton twill. Wear it as a shirt or as a light jacket.",
        images: [img("photo-1544022613-e87ca75a784a")],
        variants: [{ color: "Olive", colorHex: "#5F6B46", sizes: SIZES({ S: 5, M: 9, L: 8, XL: 4 }) }],
        sku: "SSI-JKT-004",
    },

    /* -------------------------------- shirts -------------------------------- */
    {
        name: "Chambray Overshirt",
        category: "Shirts",
        price: 1999,
        description: "Soft chambray in a boxy fit. Wear it buttoned, or open over a tee.",
        images: [img("photo-1596755094514-f87e34085b2c")],
        variants: [{ color: "Blue", colorHex: "#6E8CAE", sizes: SIZES({ M: 12, L: 14, XL: 6 }) }],
        featured: true,
        sku: "SSI-SHT-001",
    },
    {
        name: "Everyday Casual Shirt",
        category: "Shirts",
        price: 1699,
        discount: 10,
        description: "Relaxed body, soft collar, breathable cotton blend. The shirt you reach for without thinking.",
        images: [img("photo-1602810318383-e386cc2a3ccf")],
        variants: [
            { color: "Maroon", colorHex: "#7B2233", sizes: SIZES({ S: 7, M: 12, L: 11, XL: 5 }) },
            { color: "Cream", colorHex: "#EFE6D6", sizes: SIZES({ M: 8, L: 8 }) },
        ],
        tag: "new",
        sku: "SSI-SHT-002",
    },

    /* ------------------------------ accessories ----------------------------- */
    {
        name: "Classic Trucker Cap",
        category: "Accessories",
        price: 699,
        description: "Six-panel cap with a curved brim and a snapback strap. One size, adjustable.",
        images: [img("photo-1588850561407-ed78c282e89b")],
        variants: [{ color: "White", colorHex: "#FFFFFF", sizes: SIZES({ "Free Size": 40 }) }],
        trending: true,
        sku: "SSI-ACC-001",
    },
    {
        name: "Everyday Court Sneakers",
        category: "Accessories",
        price: 2999,
        discount: 15,
        description: "Low-top court sneakers with a cushioned insole and a rubber cup sole. Goes with everything.",
        images: [img("photo-1542219550-37153d387c27")],
        variants: [
            { color: "Off White", colorHex: "#EDE9E2", sizes: SIZES({ 7: 6, 8: 10, 9: 9, 10: 5 }) },
        ],
        sizeChart: "UK sizes. If you are between sizes, take the larger one.",
        tag: "sale",
        sku: "SSI-ACC-002",
    },
];

export default products;
