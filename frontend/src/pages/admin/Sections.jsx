import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../../lib/api";
import { Panel, PanelHeader } from "../../components/admin/Bits";
import ImageManager from "../../components/admin/ImageManager";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { useToast } from "../../context/ToastContext";
import cn from "../../lib/cn";
import { imageUrl } from "../../lib/cloudinary";

const TYPES = [
    { id: "hero", label: "Hero banners", has: ["slides"] },
    { id: "featured-categories", label: "Category tiles", has: ["categories"] },
    { id: "new-arrivals", label: "New arrivals", has: [] },
    { id: "trending-products", label: "Trending products", has: [] },
    { id: "video-reels", label: "Video reels", has: ["reels"] },
    { id: "customer-reviews", label: "Customer reviews", has: [] },
    { id: "why-choose", label: "Why choose us", has: [] },
    { id: "scrolling-text", label: "Scrolling text", has: ["content"] },
    { id: "newsletter", label: "Newsletter", has: [] },
    { id: "custom", label: "Custom text", has: ["content"] },
];

const typeOf = (id) => TYPES.find((t) => t.id === id) || { label: id, has: [] };

const Sections = () => {
    const toast = useToast();
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeId, setActiveId] = useState(null);
    const [draft, setDraft] = useState(null);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    const load = async () => {
        try {
            const { data } = await api.get("/admin/sections");
            setSections(data);
            if (data.length && !activeId) {
                setActiveId(data[0]._id);
                setDraft(structuredClone(data[0]));
            }
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the home sections"));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pick = (section) => {
        setActiveId(section._id);
        setDraft(structuredClone(section));
        setErrors({});
    };

    const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

    const save = async () => {
        setSaving(true);
        setErrors({});
        try {
            const body = {
                type: draft.type,
                title: draft.title || undefined,
                subtitle: draft.subtitle || undefined,
                isActive: draft.isActive,
                slides: draft.slides,
                categories: draft.categories,
                reels: draft.reels,
                content: draft.content || undefined,
                config: draft.config,
            };
            const { data } = await api.put(`/admin/sections/${draft._id}`, body);
            setSections((s) => s.map((x) => (x._id === data._id ? data : x)));
            setDraft(structuredClone(data));
            toast.success("Saved — the store shows it right away");
        } catch (error) {
            setErrors(fieldErrors(error));
            toast.error(errorMessage(error, "Could not save that section"));
        } finally {
            setSaving(false);
        }
    };

    const addSection = async (type) => {
        try {
            const { data } = await api.post("/admin/sections", {
                type,
                title: typeOf(type).label,
                order: sections.length,
                isActive: true,
            });
            setSections((s) => [...s, data]);
            pick(data);
            toast.success("Section added");
        } catch (error) {
            toast.error(errorMessage(error, "Could not add that section"));
        }
    };

    const remove = async (section) => {
        if (!window.confirm(`Delete the "${section.title || typeOf(section.type).label}" section?`)) return;
        try {
            await api.delete(`/admin/sections/${section._id}`);
            const rest = sections.filter((s) => s._id !== section._id);
            setSections(rest);
            if (activeId === section._id) {
                setActiveId(rest[0]?._id || null);
                setDraft(rest[0] ? structuredClone(rest[0]) : null);
            }
            toast.success("Section deleted");
        } catch (error) {
            toast.error(errorMessage(error, "Could not delete that section"));
        }
    };

    const move = async (index, delta) => {
        const to = index + delta;
        if (to < 0 || to >= sections.length) return;

        const next = [...sections];
        [next[index], next[to]] = [next[to], next[index]];
        setSections(next);

        try {
            await api.put("/admin/sections/reorder", {
                sectionOrders: next.map((s, i) => ({ id: s._id, order: i })),
            });
            toast.success("Order updated");
        } catch (error) {
            toast.error(errorMessage(error, "Could not save the new order"));
            load();
        }
    };

    const toggleActive = async (section) => {
        try {
            const { data } = await api.put(`/admin/sections/${section._id}`, { isActive: !section.isActive });
            setSections((s) => s.map((x) => (x._id === data._id ? data : x)));
            if (draft?._id === data._id) setDraft(structuredClone(data));
        } catch (error) {
            toast.error(errorMessage(error, "Could not change that"));
        }
    };

    const has = useMemo(() => (draft ? typeOf(draft.type).has : []), [draft]);

    if (loading) return <RowSkeleton rows={4} />;

    return (
        <>
            <PanelHeader title="HOME SECTIONS" subtitle="What the home page shows, in order">
                <select className="field h-11 text-xs sm:w-52" value="" onChange={(e) => e.target.value && addSection(e.target.value)}>
                    <option value="">+ Add a section…</option>
                    {TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                            {t.label}
                        </option>
                    ))}
                </select>
            </PanelHeader>

            <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
                <Panel title="Order">
                    <ul className="space-y-1.5">
                        {sections.map((section, index) => (
                            <li
                                key={section._id}
                                className={cn(
                                    "flex items-center gap-1 rounded-xl border p-2",
                                    activeId === section._id ? "border-ink bg-surface-alt" : "border-line"
                                )}
                            >
                                <button type="button" onClick={() => pick(section)} className="min-w-0 flex-1 text-left">
                                    <p className="truncate text-sm font-semibold">
                                        {section.title || typeOf(section.type).label}
                                    </p>
                                    <p className="truncate text-[11px] text-muted">{typeOf(section.type).label}</p>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleActive(section)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:text-ink"
                                    aria-label={section.isActive ? "Hide this section" : "Show this section"}
                                >
                                    {section.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                                </button>
                                <div className="flex flex-col">
                                    <button
                                        type="button"
                                        onClick={() => move(index, -1)}
                                        disabled={index === 0}
                                        className="text-muted disabled:opacity-25"
                                        aria-label="Move up"
                                    >
                                        <ArrowUp size={13} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => move(index, 1)}
                                        disabled={index === sections.length - 1}
                                        className="text-muted disabled:opacity-25"
                                        aria-label="Move down"
                                    >
                                        <ArrowDown size={13} />
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => remove(section)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:text-primary"
                                    aria-label="Delete this section"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </li>
                        ))}
                    </ul>
                </Panel>

                {draft ? (
                    <div className="space-y-3">
                        <Panel title={`Edit — ${typeOf(draft.type).label}`}>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="label" htmlFor="s-title">
                                        Heading
                                    </label>
                                    <input
                                        id="s-title"
                                        className="field"
                                        value={draft.title || ""}
                                        onChange={(e) => set({ title: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="label" htmlFor="s-subtitle">
                                        Sub-heading
                                    </label>
                                    <input
                                        id="s-subtitle"
                                        className="field"
                                        value={draft.subtitle || ""}
                                        onChange={(e) => set({ subtitle: e.target.value })}
                                    />
                                </div>
                            </div>

                            <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-[var(--color-primary)]"
                                    checked={Boolean(draft.isActive)}
                                    onChange={(e) => set({ isActive: e.target.checked })}
                                />
                                Show this section on the home page
                            </label>

                            {has.includes("content") && (
                                <div className="mt-3">
                                    <label className="label" htmlFor="s-content">
                                        Text
                                    </label>
                                    <textarea
                                        id="s-content"
                                        className="field min-h-24"
                                        value={draft.content || ""}
                                        onChange={(e) => set({ content: e.target.value })}
                                    />
                                    <p className="mt-1 text-[11px] text-muted">
                                        Plain text only — it is shown as text, never as HTML.
                                    </p>
                                </div>
                            )}

                            {has.includes("slides") && (
                                <SlideEditor
                                    slides={draft.slides || []}
                                    onChange={(slides) => set({ slides })}
                                />
                            )}

                            {has.includes("categories") && (
                                <CategoryEditor
                                    categories={draft.categories || []}
                                    onChange={(categories) => set({ categories })}
                                />
                            )}

                            {has.includes("reels") && (
                                <ReelEditor reels={draft.reels || []} onChange={(reels) => set({ reels })} />
                            )}

                            {Object.keys(errors).length > 0 && (
                                <p className="mt-3 rounded-xl bg-primary-50 px-3 py-2 text-xs font-semibold text-primary">
                                    {Object.values(errors)[0]}
                                </p>
                            )}

                            <div className="mt-4 flex gap-2 border-t border-line pt-4">
                                <button type="button" onClick={() => pick(sections.find((s) => s._id === draft._id))} className="btn-ghost text-xs">
                                    Undo changes
                                </button>
                                <button type="button" onClick={save} className="btn-primary ml-auto text-xs" disabled={saving}>
                                    {saving ? "Saving…" : "Save section"}
                                </button>
                            </div>
                        </Panel>

                        <Panel title="Live preview">
                            <SectionPreview section={draft} />
                        </Panel>
                    </div>
                ) : (
                    <Panel>
                        <p className="py-10 text-center text-sm text-muted">Add a section to get started.</p>
                    </Panel>
                )}
            </div>
        </>
    );
};

/* -------------------------------- sub-editors -------------------------------- */

const SlideEditor = ({ slides, onChange }) => (
    <div className="mt-4">
        <div className="flex items-center justify-between">
            <p className="label mb-0">Banners</p>
            <button
                type="button"
                onClick={() => onChange([...slides, { title: "", subtitle: "", image: "", cta: "Shop now", link: "/shop" }])}
                className="btn-outline text-xs"
            >
                <Plus size={13} /> Banner
            </button>
        </div>

        <div className="mt-2 space-y-3">
            {slides.map((slide, index) => (
                <div key={index} className="rounded-xl border border-line p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                        <input
                            className="field"
                            placeholder="Headline"
                            value={slide.title || ""}
                            onChange={(e) => onChange(slides.map((s, i) => (i === index ? { ...s, title: e.target.value } : s)))}
                        />
                        <input
                            className="field"
                            placeholder="Sub-line"
                            value={slide.subtitle || ""}
                            onChange={(e) => onChange(slides.map((s, i) => (i === index ? { ...s, subtitle: e.target.value } : s)))}
                        />
                        <input
                            className="field"
                            placeholder="Button text"
                            value={slide.cta || ""}
                            onChange={(e) => onChange(slides.map((s, i) => (i === index ? { ...s, cta: e.target.value } : s)))}
                        />
                        <input
                            className="field"
                            placeholder="Link, e.g. /shop?category=Hoodies"
                            value={slide.link || ""}
                            onChange={(e) => onChange(slides.map((s, i) => (i === index ? { ...s, link: e.target.value } : s)))}
                        />
                    </div>

                    <div className="mt-2">
                        <p className="label">Desktop image</p>
                        <ImageManager
                            images={slide.image ? [slide.image] : []}
                            max={1}
                            onChange={(images) =>
                                onChange(slides.map((s, i) => (i === index ? { ...s, image: images[0] || "" } : s)))
                            }
                        />
                    </div>

                    <div className="mt-2">
                        <p className="label">Phone image (optional)</p>
                        <ImageManager
                            images={slide.mobileImage ? [slide.mobileImage] : []}
                            max={1}
                            onChange={(images) =>
                                onChange(slides.map((s, i) => (i === index ? { ...s, mobileImage: images[0] || "" } : s)))
                            }
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => onChange(slides.filter((_, i) => i !== index))}
                        className="mt-2 text-xs font-bold text-primary"
                    >
                        Remove this banner
                    </button>
                </div>
            ))}
        </div>
    </div>
);

const CategoryEditor = ({ categories, onChange }) => (
    <div className="mt-4">
        <div className="flex items-center justify-between">
            <p className="label mb-0">Category tiles</p>
            <button
                type="button"
                onClick={() => onChange([...categories, { title: "", image: "", link: "/shop" }])}
                className="btn-outline text-xs"
            >
                <Plus size={13} /> Tile
            </button>
        </div>

        <div className="mt-2 space-y-3">
            {categories.map((tile, index) => (
                <div key={index} className="rounded-xl border border-line p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                        <input
                            className="field"
                            placeholder="Title, e.g. Hoodies"
                            value={tile.title || ""}
                            onChange={(e) =>
                                onChange(categories.map((c, i) => (i === index ? { ...c, title: e.target.value } : c)))
                            }
                        />
                        <input
                            className="field"
                            placeholder="Link, e.g. /shop?category=Hoodies"
                            value={tile.link || ""}
                            onChange={(e) =>
                                onChange(categories.map((c, i) => (i === index ? { ...c, link: e.target.value } : c)))
                            }
                        />
                    </div>
                    <div className="mt-2">
                        <ImageManager
                            images={tile.image ? [tile.image] : []}
                            max={1}
                            onChange={(images) =>
                                onChange(categories.map((c, i) => (i === index ? { ...c, image: images[0] || "" } : c)))
                            }
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => onChange(categories.filter((_, i) => i !== index))}
                        className="mt-2 text-xs font-bold text-primary"
                    >
                        Remove this tile
                    </button>
                </div>
            ))}
        </div>
    </div>
);

const ReelEditor = ({ reels, onChange }) => (
    <div className="mt-4">
        <div className="flex items-center justify-between">
            <p className="label mb-0">Video reels</p>
            <button
                type="button"
                onClick={() => onChange([...reels, { title: "", video: "", poster: "", link: "/shop" }])}
                className="btn-outline text-xs"
            >
                <Plus size={13} /> Reel
            </button>
        </div>

        <div className="mt-2 space-y-3">
            {reels.map((reel, index) => (
                <div key={index} className="rounded-xl border border-line p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                        <input
                            className="field"
                            placeholder="Title"
                            value={reel.title || ""}
                            onChange={(e) => onChange(reels.map((r, i) => (i === index ? { ...r, title: e.target.value } : r)))}
                        />
                        <input
                            className="field"
                            placeholder="Link"
                            value={reel.link || ""}
                            onChange={(e) => onChange(reels.map((r, i) => (i === index ? { ...r, link: e.target.value } : r)))}
                        />
                        <input
                            className="field sm:col-span-2"
                            placeholder="Video URL (mp4, hosted on Cloudinary)"
                            value={reel.video || ""}
                            onChange={(e) => onChange(reels.map((r, i) => (i === index ? { ...r, video: e.target.value } : r)))}
                        />
                    </div>
                    <div className="mt-2">
                        <p className="label">Poster image</p>
                        <ImageManager
                            images={reel.poster ? [reel.poster] : []}
                            max={1}
                            folder="reels"
                            onChange={(images) =>
                                onChange(reels.map((r, i) => (i === index ? { ...r, poster: images[0] || "" } : r)))
                            }
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => onChange(reels.filter((_, i) => i !== index))}
                        className="mt-2 text-xs font-bold text-primary"
                    >
                        Remove this reel
                    </button>
                </div>
            ))}
        </div>
    </div>
);

/* ------------------------------- live preview -------------------------------- */

const SectionPreview = ({ section }) => {
    if (!section.isActive) {
        return <p className="py-6 text-center text-xs text-muted">Hidden — this section is not shown on the store.</p>;
    }

    if (section.type === "hero") {
        const slide = section.slides?.[0];
        return (
            <div className="relative aspect-[16/7] overflow-hidden rounded-xl bg-surface-alt">
                {slide?.image && (
                    <img src={imageUrl(slide.image, { width: 1200 })} alt="" className="h-full w-full object-cover" />
                )}
                <div className="absolute inset-0 flex flex-col items-start justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-4 text-white">
                    <p className="font-display text-lg leading-tight sm:text-2xl">{slide?.title || section.title}</p>
                    <p className="text-xs opacity-90">{slide?.subtitle || section.subtitle}</p>
                    {slide?.cta && (
                        <span className="mt-1 rounded-full bg-primary px-3 py-1 text-[11px] font-bold">{slide.cta}</span>
                    )}
                </div>
            </div>
        );
    }

    if (section.type === "featured-categories") {
        return (
            <div className="grid grid-cols-3 gap-2">
                {(section.categories || []).slice(0, 6).map((tile, index) => (
                    <div key={index} className="overflow-hidden rounded-xl bg-surface-alt">
                        {tile.image && (
                            <img src={imageUrl(tile.image, { width: 240 })} alt="" className="aspect-square w-full object-cover" />
                        )}
                        <p className="p-2 text-center text-[11px] font-bold uppercase">{tile.title}</p>
                    </div>
                ))}
            </div>
        );
    }

    if (section.type === "video-reels") {
        return (
            <div className="flex gap-2 overflow-x-auto">
                {(section.reels || []).map((reel, index) => (
                    <div key={index} className="h-40 w-24 shrink-0 overflow-hidden rounded-xl bg-ink">
                        {reel.poster && (
                            <img src={imageUrl(reel.poster, { width: 200 })} alt="" className="h-full w-full object-cover" />
                        )}
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="rounded-xl bg-surface-alt p-4 text-center">
            <p className="font-display text-base">{section.title || typeOf(section.type).label}</p>
            {section.subtitle && <p className="mt-0.5 text-xs text-muted">{section.subtitle}</p>}
            {section.content && <p className="mt-2 text-xs text-muted">{section.content}</p>}
            <p className="mt-2 text-[11px] text-muted">
                Products in this section are pulled live from the catalogue.
            </p>
        </div>
    );
};

export default Sections;
