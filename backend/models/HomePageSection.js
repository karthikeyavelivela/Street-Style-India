import mongoose from "mongoose";

export const SECTION_TYPES = [
    "hero",
    "featured-categories",
    "trending-products",
    "new-arrivals",
    "video-reels",
    "customer-reviews",
    "why-choose",
    "newsletter",
    "scrolling-text",
    "custom",
];

const homePageSectionSchema = new mongoose.Schema(
    {
        type: { type: String, required: true, enum: SECTION_TYPES, index: true },
        title: { type: String, trim: true },
        subtitle: { type: String, trim: true },
        order: { type: Number, required: true, default: 0, index: true },
        isActive: { type: Boolean, default: true, index: true },
        config: { type: mongoose.Schema.Types.Mixed, default: {} },
        slides: [
            {
                title: String,
                subtitle: String,
                image: String,
                mobileImage: String,
                cta: String,
                link: String,
                _id: false,
            },
        ],
        categories: [{ title: String, image: String, link: String, _id: false }],
        reels: [{ title: String, video: String, poster: String, link: String, _id: false }],
        /** Plain text only — rendered as text, never as HTML. */
        content: { type: String, default: "" },
        styles: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    { timestamps: true }
);

export default mongoose.model("HomePageSection", homePageSectionSchema);
