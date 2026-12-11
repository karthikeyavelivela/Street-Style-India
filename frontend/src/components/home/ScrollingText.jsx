const ScrollingText = ({ sectionData }) => {
    const text = sectionData?.content || "FREE SHIPPING OVER ₹999 • EASY 7-DAY RETURNS • MADE IN INDIA";

    return (
        <div className="overflow-hidden border-y border-line bg-ink py-2.5" aria-hidden="true">
            <div className="animate-marquee whitespace-nowrap will-change-transform">
                {[0, 1].map((copy) => (
                    <span key={copy} className="mx-6 text-[11px] font-bold uppercase tracking-[0.25em] text-white">
                        {text}
                    </span>
                ))}
            </div>
        </div>
    );
};

export default ScrollingText;
