import { useState, useEffect } from "react";
import Icon from "./Icon.jsx";
import { loadClubsDb } from "../data/clubsDb.js";
import { continentsData, continentMapping } from "../data/nations.js";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";

export default function RetainPlayersCreator() {
  const [dbLoading, setDbLoading] = useState(true);
  const [dbError, setDbError] = useState("");
  const [availableNations, setAvailableNations] = useState([]);
  const [resultMessage, setResultMessage] = useState(null);
  const [nationSearch, setNationSearch] = useState("");

  const [filters, setFilters] = useState({
    nations: [],
    continents: [],
    minRep: "",
    maxRep: "",
    status: "",
    minBalance: "",
    maxBalance: "",
    minTF: "",
    maxTF: "",
    minYF: "",
    maxYF: ""
  });

  useEffect(() => {
    loadClubsDb()
      .then((db) => {
        setAvailableNations(db.nations);
        setDbLoading(false);
      })
      .catch((err) => {
        setDbError(err.message);
        setDbLoading(false);
      });
  }, []);

  const handleFilterChange = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const handleNationToggle = (nation) => {
    setFilters((prev) => ({
      ...prev,
      nations: prev.nations.includes(nation)
        ? prev.nations.filter((n) => n !== nation)
        : [...prev.nations, nation]
    }));
  };

  const handleContinentClick = (continent) => {
    const continentNations = (continentMapping[continent] || []).filter((n) =>
      availableNations.includes(n)
    );
    setFilters((prev) => ({
      ...prev,
      continents: [continent],
      nations: continentNations
    }));
  };

  const clearNations = () => setFilters((prev) => ({ ...prev, continents: [], nations: [] }));

  const createFile = async (downloadFile = true) => {
    setResultMessage(null);
    try {
      const db = await loadClubsDb();
      const nationSet = filters.nations.length > 0 ? new Set(filters.nations) : null;
      const minRep = filters.minRep !== "" ? parseInt(filters.minRep, 10) : null;
      const maxRep = filters.maxRep !== "" ? parseInt(filters.maxRep, 10) : null;
      const minBal = filters.minBalance !== "" ? parseInt(filters.minBalance, 10) : null;
      const maxBal = filters.maxBalance !== "" ? parseInt(filters.maxBalance, 10) : null;
      const minTF = filters.minTF !== "" ? parseInt(filters.minTF, 10) : null;
      const maxTF = filters.maxTF !== "" ? parseInt(filters.maxTF, 10) : null;
      const minYF = filters.minYF !== "" ? parseInt(filters.minYF, 10) : null;
      const maxYF = filters.maxYF !== "" ? parseInt(filters.maxYF, 10) : null;

      const matched = db.clubs.filter((club) => {
        if (nationSet && !nationSet.has(club.nation)) return false;
        if (filters.status && club.status !== filters.status) return false;
        if (minRep !== null && club.rep < minRep) return false;
        if (maxRep !== null && club.rep > maxRep) return false;
        if (minBal !== null && club.balance < minBal) return false;
        if (maxBal !== null && club.balance > maxBal) return false;
        if (minTF !== null && club.tf < minTF) return false;
        if (maxTF !== null && club.tf > maxTF) return false;
        if (minYF !== null && club.yf < minYF) return false;
        if (maxYF !== null && club.yf > maxYF) return false;
        return true;
      });

      if (!matched.length) {
        setResultMessage({ type: "warning", text: "No clubs matched your filters." });
        return;
      }

      const content = matched.map((club) => `"RETAIN_PLAYERS" "${club.id}"`).join("\n");

      if (downloadFile) {
        const blob = new Blob([content], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "retain_players.ddt";
        a.click();
        URL.revokeObjectURL(url);
        setResultMessage({
          type: "success",
          text: `Downloaded retain_players.ddt with ${matched.length.toLocaleString()} clubs.`
        });
      } else {
        await navigator.clipboard.writeText(content);
        setResultMessage({
          type: "success",
          text: `Copied ${matched.length.toLocaleString()} clubs to clipboard.`
        });
      }
    } catch (error) {
      setResultMessage({ type: "error", text: `Error: ${error.message}` });
    }
  };

  const visibleNations = availableNations.filter((n) =>
    n.toLowerCase().includes(nationSearch.trim().toLowerCase())
  );

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-5">
        <div className={`${cardClass} space-y-5`}>
          {dbError && (
            <div className="p-3 rounded-xl text-xs bg-red-500/10 text-red-400 border border-red-500/20">
              Could not load clubs.json: {dbError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-zinc-400">Quick Select Continent</label>
              {filters.nations.length > 0 && (
                <button type="button" onClick={clearNations} className="text-xs text-red-400 hover:text-red-300">
                  Clear ({filters.nations.length})
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {continentsData.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={dbLoading}
                  onClick={() => handleContinentClick(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                    filters.continents.includes(c.id)
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-zinc-400">
                Nations {dbLoading ? "(Loading...)" : `(${availableNations.length})`}
              </label>
              <input
                type="text"
                value={nationSearch}
                onChange={(e) => setNationSearch(e.target.value)}
                placeholder="Filter nations..."
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-emerald-500 w-44"
              />
            </div>
            <div className="max-h-44 overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-xl p-3 grid sm:grid-cols-2 md:grid-cols-3 gap-2">
              {visibleNations.map((nation) => (
                <label key={nation} className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer hover:text-white truncate">
                  <input
                    type="checkbox"
                    checked={filters.nations.includes(nation)}
                    onChange={() => handleNationToggle(nation)}
                    className="accent-emerald-500 shrink-0"
                  />
                  <span className="truncate">{nation}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Club Status</label>
              <select value={filters.status} onChange={(e) => handleFilterChange("status", e.target.value)} className={inputClass}>
                <option value="">All</option>
                <option value="Professional">Professional</option>
                <option value="Semi-Professional">Semi-Professional</option>
                <option value="Amateur">Amateur</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Min Reputation</label>
              <input type="number" placeholder="e.g., 5000" value={filters.minRep} onChange={(e) => handleFilterChange("minRep", e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Max Reputation</label>
              <input type="number" placeholder="e.g., 10000" value={filters.maxRep} onChange={(e) => handleFilterChange("maxRep", e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Min Balance</label>
              <input type="number" placeholder="e.g., 1000000" value={filters.minBalance} onChange={(e) => handleFilterChange("minBalance", e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Max Balance</label>
              <input type="number" placeholder="e.g., 50000000" value={filters.maxBalance} onChange={(e) => handleFilterChange("maxBalance", e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className={labelClass}>Min Training</label>
              <input type="number" min="1" max="20" placeholder="1-20" value={filters.minTF} onChange={(e) => handleFilterChange("minTF", e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Max Training</label>
              <input type="number" min="1" max="20" placeholder="1-20" value={filters.maxTF} onChange={(e) => handleFilterChange("maxTF", e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Min Youth</label>
              <input type="number" min="1" max="20" placeholder="1-20" value={filters.minYF} onChange={(e) => handleFilterChange("minYF", e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Max Youth</label>
              <input type="number" min="1" max="20" placeholder="1-20" value={filters.maxYF} onChange={(e) => handleFilterChange("maxYF", e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 space-y-5">
        <div className={`${cardClass} space-y-3`}>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Export .DDT</h3>
          <button
            type="button"
            onClick={() => createFile(true)}
            disabled={dbLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {dbLoading ? (
              <><div className="spinner" /> Loading clubs...</>
            ) : (
              <><Icon name="download" /> Download .ddt File</>
            )}
          </button>
          <button
            type="button"
            onClick={() => createFile(false)}
            disabled={dbLoading}
            className="w-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <Icon name="copy" /> Copy to Clipboard
          </button>

          {resultMessage && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border ${
                resultMessage.type === "success"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : resultMessage.type === "warning"
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                  : "bg-red-500/10 text-red-400 border-red-500/20"
              }`}
            >
              {resultMessage.text}
            </div>
          )}
        </div>

        <div className={`${cardClass} space-y-2`}>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">How to Use</h4>
          <ol className="text-xs text-zinc-400 space-y-1.5 list-decimal list-inside">
            <li>Set any combination of filters (all filters use AND logic).</li>
            <li>Download <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">retain_players.ddt</code>.</li>
            <li>Place it in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\</code></li>
            <li>Start a new career to retain players from those clubs even when their leagues are not loaded.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}