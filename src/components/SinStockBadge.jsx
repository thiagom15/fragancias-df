import { FaBan } from "react-icons/fa";

const SIZES = {
  sm: "text-[8px] tracking-[0.2em] px-2 py-1 gap-1",
  md: "text-[9px] sm:text-[11px] tracking-[0.25em] px-2.5 py-1.5 sm:px-4 sm:py-2 gap-1.5",
  lg: "text-xs tracking-[0.3em] px-5 py-2.5 gap-2",
};

export function SinStockBadge({ size = "md" }) {
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 pointer-events-none"
      role="img"
      aria-label="Sin stock"
    >
      <span
        className={`flex items-center border border-red-500/60 bg-black/85 text-red-400 font-bold uppercase rounded-sm shadow-lg ${SIZES[size]}`}
      >
        <FaBan aria-hidden="true" />
        Sin stock
      </span>
    </div>
  );
}

export default SinStockBadge;
