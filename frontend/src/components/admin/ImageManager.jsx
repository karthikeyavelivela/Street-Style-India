import { useRef, useState } from "react";
import { GripVertical, Loader2, Trash2, Upload } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import { buildSignedUpload, imageUrl } from "../../lib/cloudinary";
import { useToast } from "../../context/ToastContext";
import cn from "../../lib/cn";

const MAX_BYTES = 5 * 1024 * 1024;
const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/**
 * Signed Cloudinary uploads: the backend signs each request, the browser never
 * sees the API secret and no unsigned preset is involved. Images can be dragged
 * to reorder; the first one is the cover.
 *
 * @param {string} signatureUrl  "/admin/uploads/signature" or "/admin-main/uploads/signature"
 */
const ImageManager = ({ images = [], onChange, signatureUrl = "/admin/uploads/signature", folder = "products", max = 10 }) => {
    const toast = useToast();
    const inputRef = useRef(null);
    const dragIndex = useRef(null);
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState("");

    const upload = async (files) => {
        const picked = Array.from(files).slice(0, max - images.length);
        if (picked.length === 0) return;

        setBusy(true);
        const added = [];

        try {
            for (let i = 0; i < picked.length; i += 1) {
                const file = picked[i];
                setProgress(`${i + 1} of ${picked.length}`);

                if (!OK_TYPES.includes(file.type)) {
                    toast.error(`${file.name}: only JPG, PNG, WebP or AVIF images`);
                    continue;
                }
                if (file.size > MAX_BYTES) {
                    toast.error(`${file.name}: keep images under 5 MB`);
                    continue;
                }

                const { data: signature } = await api.post(signatureUrl, { folder });
                const body = buildSignedUpload(file, signature);
                const response = await fetch(signature.uploadUrl, { method: "POST", body });
                const result = await response.json();

                if (!response.ok || !result.secure_url) {
                    toast.error(result?.error?.message || `${file.name} did not upload`);
                    continue;
                }
                added.push(result.secure_url);
            }

            if (added.length) {
                onChange([...images, ...added]);
                toast.success(`${added.length} image${added.length === 1 ? "" : "s"} uploaded`);
            }
        } catch (error) {
            toast.error(errorMessage(error, "Upload failed"));
        } finally {
            setBusy(false);
            setProgress("");
            if (inputRef.current) inputRef.current.value = "";
        }
    };

    const remove = (index) => onChange(images.filter((_, i) => i !== index));

    const drop = (toIndex) => {
        const from = dragIndex.current;
        dragIndex.current = null;
        if (from === null || from === toIndex) return;
        const next = [...images];
        const [moved] = next.splice(from, 1);
        next.splice(toIndex, 0, moved);
        onChange(next);
    };

    const move = (index, delta) => {
        const to = index + delta;
        if (to < 0 || to >= images.length) return;
        const next = [...images];
        [next[index], next[to]] = [next[to], next[index]];
        onChange(next);
    };

    return (
        <div>
            <div className="flex flex-wrap gap-2">
                {images.map((src, index) => (
                    <div
                        key={`${src}-${index}`}
                        draggable
                        onDragStart={() => {
                            dragIndex.current = index;
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => drop(index)}
                        className={cn(
                            "group relative h-24 w-20 overflow-hidden rounded-lg border border-line bg-surface-alt",
                            index === 0 && "ring-2 ring-primary"
                        )}
                    >
                        <img
                            src={imageUrl(src, { width: 160, height: 200 })}
                            alt={`Image ${index + 1}`}
                            className="h-full w-full object-cover"
                        />
                        <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[9px] font-bold text-white">
                            {index === 0 ? "COVER" : index + 1}
                        </span>
                        <button
                            type="button"
                            onClick={() => remove(index)}
                            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded bg-white/90 text-primary"
                            aria-label={`Remove image ${index + 1}`}
                        >
                            <Trash2 size={12} />
                        </button>
                        <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/55 px-1 py-0.5 text-white">
                            <button
                                type="button"
                                onClick={() => move(index, -1)}
                                className="px-1 text-[11px] font-bold disabled:opacity-30"
                                disabled={index === 0}
                                aria-label="Move left"
                            >
                                ‹
                            </button>
                            <GripVertical size={11} className="cursor-grab opacity-70" />
                            <button
                                type="button"
                                onClick={() => move(index, 1)}
                                className="px-1 text-[11px] font-bold disabled:opacity-30"
                                disabled={index === images.length - 1}
                                aria-label="Move right"
                            >
                                ›
                            </button>
                        </span>
                    </div>
                ))}

                {images.length < max && (
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={busy}
                        className="flex h-24 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-[10px] font-semibold text-muted hover:border-primary hover:text-primary"
                    >
                        {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                        {busy ? progress : "Upload"}
                    </button>
                )}
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                className="hidden"
                onChange={(e) => upload(e.target.files)}
            />

            <p className="mt-2 text-[11px] text-muted">
                JPG, PNG, WebP or AVIF up to 5 MB each. Drag a tile, or use ‹ ›, to reorder — the first image is the cover.
            </p>
        </div>
    );
};

export default ImageManager;
