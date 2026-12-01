import { useState, useEffect, useRef } from "react";
import { loadClubsDb } from "../data/clubsDb.js";
import { inputClass, labelClass } from "../data/constants.js";

export default function IdLookupField({ label, value, onChange, onSelectClub, placeholder, name }) {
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
        dropdownRef.current && !dropdownRef.current.contains(event.target) &&
        inputRef.current && !inputRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const query = searchTerm.trim().toLowerCase();

    if (query.length < 2 || !isNaN(query)) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const runSearch = async () => {
      setLoading(true);
      try {
        const db = await loadClubsDb();
        if (cancelled) return;
        const matches = [];
        for (let i = 0; i < db.clubs.length; i++) {
          if (db.clubs[i].nameLower.includes(query)) {
            matches.push(db.clubs[i]);
            if (matches.length >= 50) break;
          }
        }
        setSearchResults(matches);
        setShowDropdown(true);
      } catch (err) {
        console.error("Club lookup error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = setTimeout(runSearch, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  const selectClub = (club) => {
    onChange({ target: { name, value: String(club.id) } });
    if (onSelectClub) onSelectClub(club);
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

  const displayValue = isSearching ? searchTerm : value;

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
          placeholder={placeholder}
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
            {searchResults.map((club) => {
              const duplicates = searchResults.filter(
                (c) => c.name === club.name && c.nation === club.nation
              );
              const isFemale =
                duplicates.length > 1 &&
                club.id === Math.max(...duplicates.map((d) => d.id));

              return (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => selectClub(club)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-800 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100 truncate flex items-center gap-1.5">
                      {club.name}
                      {isFemale && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-400 font-semibold">
                          F
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {club.nation} · Rep {club.rep || 0}
                      {club.status ? ` · ${club.status}` : ""}
                    </div>
                  </div>
                  <div className="text-xs font-mono text-emerald-400 shrink-0">
                    #{club.id}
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
            No clubs found
          </div>
        )}
      </div>
      {!value && (
        <p className="text-[11px] text-zinc-500 mt-1">
          Search by club name or enter a Unique ID directly
        </p>
      )}
    </div>
  );
}