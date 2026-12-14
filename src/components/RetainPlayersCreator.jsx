import { useState, useEffect, useMemo } from "react";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { loadClubsDb } from "../data/clubsDb.js";
import { continentsData, continentMapping, nationsData } from "../data/nations.js";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";
import JSZip from "jszip";
import { buildDbInstallBat, buildDbUninstallBat } from "../utils/installBat.js";

const EMPTY_FILTERS = {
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
};

export default function RetainPlayersCreator() {
  const [db, setDb] = useState(null);
  const [dbLoading, setDbLoading] = useState(true);
  const [dbError, setDbError] = useState("");
  const [resultMessage, setResultMessage] = useState(null);
  const [zipLoading, setZipLoading] = useState(false);
  const [nationSearch, setNationSearch] = useState("");
  const [retainNationSearch, setRetainNationSearch] = useState("");

  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });
  const [retainedNationIds, setRetainedNationIds] = useState([]);
  const [pinnedClubs, setPinnedClubs] = useState([]);
  const [pinLookupVal, setPinLookupVal] = useState("");

  useEffect(() => {
    loadClubsDb()
      .then((loaded) => {
        setDb(loaded);
        setDbLoading(false);
      })
      .catch((err) => {
        setDbError(err.message);
        setDbLoading(false);
      });
  }, []);

  const availableNations = db?.nations || [];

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

  const toggleRetainNation = (nationId) => {
    setRetainedNationIds((prev) =>
      prev.includes(nationId) ? prev.filter((id) => id !== nationId) : [...prev, nationId]
    );
  };

  const handlePinClub = (club) => {
    setPinnedClubs((prev) => {
      if (prev.some((c) => c.id === club.id)) return prev;
      return [...prev, { id: club.id, name: club.name, nation: club.nation }];
    });
    setPinLookupVal("");
  };

  const removePinnedClub = (id) => {
    setPinnedClubs((prev) => prev.filter((c) => c.id !== id));
  };

  // One-click presets
  const applyPreset = (preset) => {
    setResultMessage(null);
    if (preset === "wonderkids") {
      setFilters({ ...EMPTY_FILTERS, minTF: "16", minYF: "16" });
    } else if (preset === "fallen_giants") {
      setFilters({ ...EMPTY_FILTERS, minRep: "6000", maxBalance: "5000000" });
    } else if (preset === "top5_eredivisie") {
      setFilters({
        ...EMPTY_FILTERS,
        nations: ["England", "Spain", "Germany", "Italy", "France", "Netherlands"].filter((n) =>
          availableNations.includes(n)
        ),
        minRep: "5500"
      });
    } else if (preset === "global_elite") {
      setFilters({ ...EMPTY_FILTERS, minRep: "7000" });
    } else if (preset === "reset") {
      setFilters({ ...EMPTY_FILTERS });
      setRetainedNationIds([]);
      setPinnedClubs([]);
    }
  };

  const hasActiveClubFilters = useMemo(() => {
    return (
      filters.nations.length > 0 ||
      filters.status !== "" ||
      filters.minRep !== "" ||
      filters.maxRep !== "" ||
      filters.minBalance !== "" ||
      filters.maxBalance !== "" ||
      filters.minTF !== "" ||
      filters.maxTF !== "" ||
      filters.minYF !== "" ||
      filters.maxYF !== ""
    );
  }, [filters]);

  // Live matched club IDs
  const matchedClubs = useMemo(() => {
    if (!db) return [];
    // If user only picked RETAIN_NATION_PLAYERS or pinned clubs and left all club filters blank, don't dump all 61k clubs
    if (!hasActiveClubFilters && (retainedNationIds.length > 0 || pinnedClubs.length > 0)) {
      return [];
    }

    const nationSet = filters.nations.length > 0 ? new Set(filters.nations) : null;
    const minRep = filters.minRep !== "" ? parseInt(filters.minRep, 10) : null;
    const maxRep = filters.maxRep !== "" ? parseInt(filters.maxRep, 10) : null;
    const minBal = filters.minBalance !== "" ? parseInt(filters.minBalance, 10) : null;
    const maxBal = filters.maxBalance !== "" ? parseInt(filters.maxBalance, 10) : null;
    const minTF = filters.minTF !== "" ? parseInt(filters.minTF, 10) : null;
    const maxTF = filters.maxTF !== "" ? parseInt(filters.maxTF, 10) : null;
    const minYF = filters.minYF !== "" ? parseInt(filters.minYF, 10) : null;
    const maxYF = filters.maxYF !== "" ? parseInt(filters.maxYF, 10) : null;

    return db.clubs.filter((club) => {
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
  }, [db, filters, hasActiveClubFilters, retainedNationIds.length, pinnedClubs.length]);

  const combinedClubIds = useMemo(() => {
    const seen = new Set();
    const ids = [];
    for (const c of pinnedClubs) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        ids.push(c.id);
      }
    }
    for (const c of matchedClubs) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        ids.push(c.id);
      }
    }
    return ids;
  }, [pinnedClubs, matchedClubs]);

  const buildDdtLines = () => {
    const lines = [];
    for (const nationId of retainedNationIds) {
      lines.push(`"RETAIN_NATION_PLAYERS" "${nationId}"`);
    }
    for (const clubId of combinedClubIds) {
      lines.push(`"RETAIN_PLAYERS" "${clubId}"`);
    }
    return lines;
  };

  const previewLines = useMemo(() => {
    const lines = [];
    for (const nationId of retainedNationIds.slice(0, 8)) {
      const name = nationsData.find((n) => n.id === nationId)?.name || nationId;
      lines.push(`"RETAIN_NATION_PLAYERS" "${nationId}" # ${name}`);
    }
    const remaining = Math.max(0, 14 - lines.length);
    for (const clubId of combinedClubIds.slice(0, remaining)) {
      lines.push(`"RETAIN_PLAYERS" "${clubId}"`);
    }
    const total = retainedNationIds.length + combinedClubIds.length;
    if (total > lines.length) {
      lines.push(`# ... and ${(total - lines.length).toLocaleString()} more line(s)`);
    }
    return lines.join("\n");
  }, [retainedNationIds, combinedClubIds]);

  const createFile = async (downloadFile = true) => {
    setResultMessage(null);
    const lines = buildDdtLines();

    if (!lines.length) {
      setResultMessage({ type: "warning", text: "No clubs or nations matched your filters." });
      return;
    }

    const content = `# FM27 Console Creator - Retain Players\r\n${lines.join("\r\n")}`;

    try {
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
          text: `Downloaded retain_players.ddt (${retainedNationIds.length} nations, ${combinedClubIds.length.toLocaleString()} clubs).`
        });
      } else {
        await navigator.clipboard.writeText(content);
        setResultMessage({
          type: "success",
          text: `Copied ${lines.length.toLocaleString()} lines to clipboard.`
        });
      }
    } catch (error) {
      setResultMessage({ type: "error", text: `Error: ${error.message}` });
    }
  };

  const downloadZip = async () => {
    setResultMessage(null);
    const lines = buildDdtLines();
    if (!lines.length) {
      setResultMessage({ type: "warning", text: "No clubs or nations matched your filters." });
      return;
    }

    setZipLoading(true);
    try {
      const zip = new JSZip();
      const ddtFile = "retain_players.ddt";
      const content = `# FM27 Console Creator - Retain Players\r\n${lines.join("\r\n")}`;

      zip.file(ddtFile, content);
      zip.file("Install_Files.bat", buildDbInstallBat({ ddtFiles: [ddtFile] }));
      zip.file("Uninstall_Files.bat", buildDbUninstallBat({ ddtFiles: [ddtFile] }));
      zip.file(
        "ReadMe.txt",
        [
          "FM27 CONSOLE CREATOR - RETAIN PLAYERS INSTALLER",
          "",
          "AUTOMATIC INSTALL:",
          "1. Close Football Manager 27 Console.",
          "2. Extract this ZIP and double-click Install_Files.bat.",
          "3. Start a new career save so FM27 Console retains the selected clubs and nations.",
          "",
          "UNINSTALL:",
          "Close FM27 Console and double-click Uninstall_Files.bat.",
          "",
          "MANUAL INSTALL:",
          `Place ${ddtFile} in ${FM_DB_PATH}\\ddt`
        ].join("\r\n")
      );

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "FM27_retain_players.zip";
      a.click();
      URL.revokeObjectURL(url);

      setResultMessage({
        type: "success",
        text: `Downloaded FM27_retain_players.zip (${retainedNationIds.length} nations, ${combinedClubIds.length.toLocaleString()} clubs).`
      });
    } catch (error) {
      setResultMessage({ type: "error", text: `ZIP Error: ${error.message}` });
    } finally {
      setZipLoading(false);
    }
  };

  const visibleNations = availableNations.filter((n) =>
    n.toLowerCase().includes(nationSearch.trim().toLowerCase())
  );

  const visibleRetainNations = nationsData.filter((n) =>
    n.name.toLowerCase().includes(retainNationSearch.trim().toLowerCase())
  );

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-5">
        {/* Quick Presets */}
        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Quick Presets</h3>
              <InfoTooltip text="Apply common filter combinations in one click. You can tweak any filter afterwards or pin extra clubs below." />
            </div>
            <button
              type="button"
              onClick={() => applyPreset("reset")}
              className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
            >
              <Icon name="rotate-left" className="text-[10px]" /> Reset All
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "wonderkids", label: "Wonderkid Academies (TF & YF >= 16)" },
              { id: "fallen_giants", label: "Fallen Giants (Rep >= 6000, Low Cash)" },
              { id: "top5_eredivisie", label: "Top 5 + Eredivisie" },
              { id: "global_elite", label: "Global Elite (Rep >= 7000)" }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={dbLoading}
                onClick={() => applyPreset(p.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 transition-colors disabled:opacity-50"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Nation-Wide Retention (RETAIN_NATION_PLAYERS) */}
        <details className={`${cardClass} group`}>
          <summary className="text-sm font-semibold text-zinc-200 cursor-pointer list-none flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Icon name="flag" className="text-emerald-400 text-xs" />
              Retain All Players by Nationality
              {retainedNationIds.length > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  {retainedNationIds.length} selected
                </span>
              )}
              <InfoTooltip text="Uses RETAIN_NATION_PLAYERS to load every player holding the chosen nationality (including free agents and players abroad) in a single line per nation." />
            </span>
            <Icon name="chevron-down" className="text-xs text-zinc-500 group-open:rotate-180 transition-transform" />
          </summary>

          <div className="mt-4 pt-3 border-t border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={retainNationSearch}
                onChange={(e) => setRetainNationSearch(e.target.value)}
                placeholder="Search nationalities..."
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-emerald-500 w-56"
              />
              {retainedNationIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRetainedNationIds([])}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  Clear ({retainedNationIds.length})
                </button>
              )}
            </div>
            <div className="max-h-44 overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-xl p-3 grid sm:grid-cols-2 md:grid-cols-3 gap-2">
              {visibleRetainNations.map((nation) => (
                <label key={nation.id} className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer hover:text-white truncate">
                  <input
                    type="checkbox"
                    checked={retainedNationIds.includes(nation.id)}
                    onChange={() => toggleRetainNation(nation.id)}
                    className="accent-emerald-500 shrink-0"
                  />
                  <span className="truncate">{nation.name}</span>
                </label>
              ))}
            </div>
          </div>
        </details>

        {/* Club Filters Card */}
        <div className={`${cardClass} space-y-5`}>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">Filter Clubs (RETAIN_PLAYERS)</h3>
            <InfoTooltip text="Filters clubs from clubs.json using AND logic and outputs a RETAIN_PLAYERS line for each matching club. If you only want Nation-Wide Retention or Pinned Clubs, leave these filters blank." />
          </div>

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
                Club Nations {dbLoading ? "(Loading...)" : `(${availableNations.length})`}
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

        {/* Pin Individual Clubs */}
        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">Pin Specific Clubs</h3>
            <InfoTooltip text="Search and pin individual clubs to guarantee they are always included in your .ddt file regardless of your filters above." />
          </div>
          <IdLookupField
            value={pinLookupVal}
            onChange={(e) => setPinLookupVal(e.target.value)}
            onSelectClub={handlePinClub}
            placeholder="Search a club to pin..."
            name="pinClub"
          />
          {pinnedClubs.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {pinnedClubs.map((club) => (
                <span
                  key={club.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200"
                >
                  {club.name}
                  <span className="text-[10px] font-mono text-zinc-500">#{club.id}</span>
                  <button
                    type="button"
                    onClick={() => removePinnedClub(club.id)}
                    className="text-zinc-500 hover:text-red-400 ml-0.5"
                  >
                    <Icon name="xmark" className="text-[10px]" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Live Summary, Preview & Export */}
      <div className="lg:col-span-4 space-y-5">
        <div className={`${cardClass} space-y-3`}>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Live Match Summary</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3">
              <div className="text-[11px] text-zinc-500">Clubs Matched</div>
              <div className="text-lg font-bold text-emerald-400 mt-0.5">
                {dbLoading ? "..." : combinedClubIds.length.toLocaleString()}
              </div>
            </div>
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3">
              <div className="text-[11px] text-zinc-500">Nations Retained</div>
              <div className="text-lg font-bold text-white mt-0.5">
                {retainedNationIds.length}
              </div>
            </div>
          </div>

          <pre className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-[11px] font-mono text-emerald-300/90 whitespace-pre-wrap break-all max-h-44 overflow-y-auto">
            {dbLoading ? "# Loading clubs.json..." : previewLines || "# Select filters, nations, or pinned clubs"}
          </pre>

          <button
            type="button"
            onClick={downloadZip}
            disabled={dbLoading || zipLoading || (combinedClubIds.length === 0 && retainedNationIds.length === 0)}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {dbLoading ? (
              <><div className="spinner" /> Loading clubs...</>
            ) : zipLoading ? (
              "Packaging..."
            ) : (
              <><Icon name="download" /> Download ZIP + Installer (.bat)</>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => createFile(true)}
              disabled={dbLoading || (combinedClubIds.length === 0 && retainedNationIds.length === 0)}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Icon name="file-lines" /> .ddt Only
            </button>
            <button
              type="button"
              onClick={() => createFile(false)}
              disabled={dbLoading || (combinedClubIds.length === 0 && retainedNationIds.length === 0)}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Icon name="copy" /> Copy
            </button>
          </div>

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
            <li>Use a preset, set club filters, pick full nationalities, or pin specific clubs.</li>
            <li>Download <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">retain_players.ddt</code>.</li>
            <li>Place it in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\ddt</code></li>
            <li>Start a new career to retain players from those clubs and nations even when their leagues are not loaded.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}