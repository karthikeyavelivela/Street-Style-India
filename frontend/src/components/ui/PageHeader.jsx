/** The standard top of every information page: eyebrow, big title, one line. */
const PageHeader = ({ eyebrow, title, intro }) => (
    <header className="border-b border-line bg-surface-alt px-4 py-10 sm:px-6 sm:py-14">
        <div className="shell">
            {eyebrow && <p className="eyebrow text-primary">{eyebrow}</p>}
            <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">{title}</h1>
            {intro && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{intro}</p>}
        </div>
    </header>
);

export default PageHeader;
