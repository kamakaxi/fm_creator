import { useState, useEffect, useRef } from "react";
import { PROXY_URL, inputClass, labelClass } from "../data/constants.js";

const TYPE_LABELS = {
  clubs: "club",
  players: "player",
  staff: "staff member",
  competitions: "competition",
  stadiums: "stadium",
  nations: "nation"
};

const LOGO_TYPES = new Set(["clubs", "competitions", "nations"]);

function DefaultLogoIcon({ type }) {
  if (type === "competitions") {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4m-5-17h10v4a5 5 0 0 1-10 0V4Zm10 1h2a2 2 0 0 1 0 4h-2M7 5H5a2 2 0 0 0 0 4h2" />
      </svg>
    );
  }
  if (type === "nations") {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z" />
    </svg>
  );
}

function LogoBadge({ logoUrl, type }) {
  const [failed, setFailed] = useState(false);

  if (!logoUrl || failed) {
    return (
      <div className="w-6 h-6 rounded-md bg-zinc-800/80 border border-zinc-700/70 flex items-center justify-center shrink-0">
        <DefaultLogoIcon type={type} />
      </div>
    );
  }

  return (
    <img
      src={`${PROXY_URL}/api/logo?url=${encodeURIComponent(logoUrl)}`}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="w-6 h-6 object-contain shrink-0"
    />
  );
}

export default function IdLookupField({
  label,
  value,
  onChange,
  onSelect,
  onSelectClub,
  placeholder,
  name,
  type = "clubs"
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        inputRef.current &&
        !inputRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const query = searchTerm.trim();

    if (query.length < 2 || !isNaN(query)) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${PROXY_URL}/api/search?type=${encodeURIComponent(type)}&q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setSearchResults(Array.isArray(data) ? data : []);
        setShowDropdown(true);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(`${type} lookup error:`, err);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchTerm, type]);

  const selectItem = (item) => {
    onChange({ target: { name, value: String(item.id) } });
    if (onSelect) onSelect(item);
    if (onSelectClub) onSelectClub(item);
    setSearchTerm("");
    setSearchResults([]);
    setShowDropdown(false);
    setIsSearching(false);
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    if (!isNaN(val) && val.trim() !== "") {
      onChange(e);
      setSearchTerm("");
      setShowDropdown(false);
      setIsSearching(false);
    } else {
      setSearchTerm(val);
      setIsSearching(true);
      if (!val) onChange({ target: { name, value: "" } });
    }
  };

  const getSubtitle = (item) => {
    if (type === "players") {
      return [item.positions, item.club || "Free Agent", item.nation || "Unknown"]
        .filter(Boolean)
        .join(" · ");
    }
    if (type === "staff") {
      return [item.job, item.club || "Unemployed", item.nation || "Unknown"]
        .filter(Boolean)
        .join(" · ");
    }
    if (type === "clubs") {
      const parts = [item.nation, item.stadiumName].filter(Boolean);
      if (parts.length > 0) return parts.join(" · ");
      const longN = item.longName || item.long_name;
      if (longN && longN !== item.name) return longN;
      return null;
    }
    if (type === "competitions" && item.long_name && item.long_name !== item.name) {
      return item.long_name;
    }
    if (type === "nations" && item.code) {
      return item.code;
    }
    return null;
  };

  const displayValue = isSearching ? searchTerm : value;
  const entityLabel = TYPE_LABELS[type] || "item";
  const showLogo = LOGO_TYPES.has(type);

  return (
    <div className="w-full">
      {label && <label className={labelClass}>{label}</label>}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          name={name}
          value={displayValue}
          onChange={handleInputChange}
          onFocus={() => searchTerm && setShowDropdown(true)}
          placeholder={placeholder || `Search ${entityLabel} or enter ID`}
          className={inputClass}
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="spinner" />
          </div>
        )}

        {showDropdown && searchResults.length > 0 && (
          <div
            ref={dropdownRef}
            className="absolute z-50 left-0 right-0 mt-1.5 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl max-h-72 overflow-y-auto divide-y divide-zinc-800"
          >
            {searchResults.map((item) => {
              const subtitle = getSubtitle(item);
              const isWomenClub = type === "clubs" && Boolean(item.women);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectItem(item)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-800 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {showLogo && <LogoBadge logoUrl={item.logoUrl} type={type} />}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-100 truncate flex items-center gap-1.5">
                        <span className="truncate">{item.name}</span>
                        {isWomenClub && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-400 font-semibold shrink-0">
                            Women
                          </span>
                        )}
                      </div>
                      {subtitle && (
                        <div className="text-xs text-zinc-400 mt-0.5 truncate">
                          {subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-mono text-emerald-400 shrink-0">
                    #{item.id}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {showDropdown && searchTerm.length >= 2 && searchResults.length === 0 && !loading && (
          <div
            ref={dropdownRef}
            className="absolute z-50 left-0 right-0 mt-1.5 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl p-3 text-center text-xs text-zinc-500"
          >
            No {type} found
          </div>
        )}
      </div>
      {!value && (
        <p className="text-[11px] text-zinc-500 mt-1">
          Search by {entityLabel} name or enter a Unique ID directly
        </p>
      )}
    </div>
  );
}