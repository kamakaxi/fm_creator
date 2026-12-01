import { useState, useRef, useEffect } from "react";
import Icon from "./Icon.jsx";

export default function InfoTooltip({ text }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <span ref={ref} className="relative inline-flex items-center group">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="More info"
        className="w-4 h-4 rounded-full bg-zinc-800 hover:bg-emerald-600/20 text-zinc-400 hover:text-emerald-400 border border-zinc-700 hover:border-emerald-500/40 flex items-center justify-center text-[10px] transition-colors"
      >
        <Icon name="question" />
      </button>
      <span
        role="tooltip"
        className={`absolute z-40 left-0 top-full mt-2 w-64 sm:w-72 p-3 rounded-xl bg-zinc-950 border border-zinc-700 shadow-2xl text-xs font-normal leading-relaxed text-zinc-300 transition-opacity duration-150 ${
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto"
        }`}
      >
        {text}
      </span>
    </span>
  );
}