import Sheet from "../ui/Sheet";

const ROWS = [
    { size: "S", chest: 38, length: 27, shoulder: 17.5 },
    { size: "M", chest: 40, length: 28, shoulder: 18.5 },
    { size: "L", chest: 42, length: 29, shoulder: 19.5 },
    { size: "XL", chest: 44, length: 30, shoulder: 20.5 },
    { size: "XXL", chest: 46, length: 31, shoulder: 21.5 },
];

/** Generic chart, overridden by a per-product one when the admin sets it. */
const SizeChart = ({ open, onClose, custom }) => (
    <Sheet open={open} onClose={onClose} side="bottom" title="Size guide">
        <div className="p-4">
            {custom ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{custom}</p>
            ) : (
                <>
                    <p className="mb-4 text-sm text-muted">
                        Measurements in inches, taken flat. Oversized fits run 1–2 inches wider on the chest.
                    </p>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <caption className="sr-only">Garment measurements by size</caption>
                            <thead>
                                <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                                    <th scope="col" className="py-2 pr-3 font-bold">Size</th>
                                    <th scope="col" className="py-2 pr-3 font-bold">Chest</th>
                                    <th scope="col" className="py-2 pr-3 font-bold">Length</th>
                                    <th scope="col" className="py-2 font-bold">Shoulder</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ROWS.map((row) => (
                                    <tr key={row.size} className="border-b border-line/70">
                                        <th scope="row" className="py-2.5 pr-3 text-left font-bold">{row.size}</th>
                                        <td className="py-2.5 pr-3 tabular-nums">{row.chest}"</td>
                                        <td className="py-2.5 pr-3 tabular-nums">{row.length}"</td>
                                        <td className="py-2.5 tabular-nums">{row.shoulder}"</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-4 text-xs text-muted">
                        Between sizes? Size up for an oversized look, down for a regular fit.
                    </p>
                </>
            )}
        </div>
    </Sheet>
);

export default SizeChart;
