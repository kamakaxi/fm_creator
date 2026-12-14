import { useState, useRef } from "react";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";
import JSZip from "jszip";
import { buildDbInstallBat, buildDbUninstallBat } from "../utils/installBat.js";

const hexToRgb = (hex) => {
  const clean = (hex || "#000000").replace("#", "").padEnd(6, "0");
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `${r} ${g} ${b}`;
};

const KIT_SLOTS = [
  { value: "0", label: "Titlebar / Icon" },
  { value: "1", label: "Home Kit" },
  { value: "2", label: "Away Kit" },
  { value: "3", label: "Third Kit" }
];

const SectionTitle = ({ title, tooltip }) => (
  <div className="flex items-center gap-2">
    <h3 className="text-sm font-semibold text-white">{title}</h3>
    {tooltip && <InfoTooltip text={tooltip} />}
  </div>
);

const ColorField = ({ label, value, onChange }) => (
  <div>
    <label className={labelClass}>{label}</label>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 p-1 cursor-pointer shrink-0"
      />
      <input
        type="text"
        value={value}
        maxLength={7}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} uppercase font-mono`}
      />
    </div>
  </div>
);

export default function RebrandStudio() {
  const [activeTab, setActiveTab] = useState("club");
  const [rules, setRules] = useState([]);
  const [fileName, setFileName] = useState("fm27_rebrand");
  const [copied, setCopied] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const fileInputRef = useRef(null);

  // Club Names state
  const [clubId, setClubId] = useState("");
  const [clubSelectedName, setClubSelectedName] = useState("");
  const [clubLongName, setClubLongName] = useState("");
  const [clubShortName, setClubShortName] = useState("");
  const [club3Letter, setClub3Letter] = useState("");
  const [club6Letter, setClub6Letter] = useState("");

  // Club Colors state
  const [colorClubId, setColorClubId] = useState("");
  const [colorClubName, setColorClubName] = useState("");
  const [kitSlot, setKitSlot] = useState("0");
  const [clubFg, setClubFg] = useState("#ffffff");
  const [clubBg, setClubBg] = useState("#d2122e");
  const [clubTrim, setClubTrim] = useState("#ffffff");

  // Competition state
  const [compId, setCompId] = useState("");
  const [compLongName, setCompLongName] = useState("");
  const [compShortName, setCompShortName] = useState("");
  const [comp3Letter, setComp3Letter] = useState("");

  const [compColorId, setCompColorId] = useState("");
  const [compFg, setCompFg] = useState("#ffffff");
  const [compBg, setCompBg] = useState("#0e1e5b");

  // World & People state
  const [stadiumId, setStadiumId] = useState("");
  const [stadiumName, setStadiumName] = useState("");

  const [awardId, setAwardId] = useState("");
  const [awardLongName, setAwardLongName] = useState("");
  const [awardShortName, setAwardShortName] = useState("");

  const [personId, setPersonId] = useState("");
  const [personName, setPersonName] = useState("");

  const [cityId, setCityId] = useState("");
  const [cityName, setCityName] = useState("");

  const addRules = (newItems) => {
    setRules((prev) => [
      ...prev,
      ...newItems.map((item, idx) => ({
        id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
        ...item
      }))
    ]);
  };

  const removeRule = (id) => setRules((prev) => prev.filter((r) => r.id !== id));
  const clearRules = () => setRules([]);

  // --- Builders ---
  const handleAddClubNames = () => {
    const id = parseInt(clubId, 10);
    if (!id) return alert("Select a club or enter a valid Club Unique ID.");

    const batch = [];
    const tag = clubSelectedName || `#${id}`;

    if (clubLongName.trim()) {
      batch.push({
        category: "Club",
        summary: `Long Name (${tag} -> ${clubLongName.trim()})`,
        command: `"CLUB_LONG_NAME_CHANGE"\t${id}\t"${clubLongName.trim()}"\t""`
      });
    }
    if (clubShortName.trim()) {
      batch.push({
        category: "Club",
        summary: `Short Name (${tag} -> ${clubShortName.trim()})`,
        command: `"CLUB_SHORT_NAME_CHANGE"\t${id}\t"${clubShortName.trim()}"\t""`
      });
    }
    if (club3Letter.trim()) {
      const code = club3Letter.trim().toUpperCase().slice(0, 3);
      batch.push({
        category: "Club",
        summary: `3-Letter (${tag} -> ${code})`,
        command: `"CLUB_3LETTER_NAME_CHANGE"\t${id}\t"${code}"\t""`
      });
    }
    if (club6Letter.trim()) {
      const code = club6Letter.trim().slice(0, 6);
      batch.push({
        category: "Club",
        summary: `6-Letter (${tag} -> ${code})`,
        command: `"CLUB_6LETTER_NAME_CHANGE"\t${id}\t"${code}"\t""`
      });
    }

    if (!batch.length) return alert("Fill in at least one name or code field.");
    addRules(batch);
  };

  const handleAddClubColors = () => {
    const id = parseInt(colorClubId, 10);
    if (!id) return alert("Select a club or enter a valid Club Unique ID.");

    const slotLabel = KIT_SLOTS.find((s) => s.value === kitSlot)?.label || `Slot ${kitSlot}`;
    const tag = colorClubName || `#${id}`;
    const cmd = `"CLUB_COLOUR_CHANGE"\t${id}\t${kitSlot}\t${hexToRgb(clubFg)}\t${hexToRgb(clubBg)}\t${hexToRgb(clubTrim)}`;

    addRules([
      {
        category: "Color",
        summary: `${tag} (${slotLabel})`,
        command: cmd,
        swatch: { fg: clubFg, bg: clubBg }
      }
    ]);
  };

  const handleAddCompNames = () => {
    const id = parseInt(compId, 10);
    if (!id) return alert("Enter a valid Competition Unique ID.");

    const batch = [];
    if (compLongName.trim()) {
      batch.push({
        category: "Comp",
        summary: `Comp Long #${id} -> ${compLongName.trim()}`,
        command: `"COMP_LONG_NAME_CHANGE"\t${id}\t"${compLongName.trim()}"\t""`
      });
    }
    if (compShortName.trim()) {
      batch.push({
        category: "Comp",
        summary: `Comp Short #${id} -> ${compShortName.trim()}`,
        command: `"COMP_SHORT_NAME_CHANGE"\t${id}\t"${compShortName.trim()}"\t""`
      });
    }
    if (comp3Letter.trim()) {
      const code = comp3Letter.trim().toUpperCase().slice(0, 3);
      batch.push({
        category: "Comp",
        summary: `Comp 3-Letter #${id} -> ${code}`,
        command: `"COMP_3LETTER_NAME_CHANGE"\t${id}\t"${code}"\t""`
      });
    }

    if (!batch.length) return alert("Fill in at least one competition name field.");
    addRules(batch);
  };

  const handleAddCompColors = () => {
    const id = parseInt(compColorId, 10);
    if (!id) return alert("Enter a valid Competition Unique ID.");

    const cmd = `"COMP_COLOUR_CHANGE"\t${id}\t0\t${hexToRgb(compFg)}\t${hexToRgb(compBg)}`;
    addRules([
      {
        category: "Color",
        summary: `Competition #${id} Titlebar`,
        command: cmd,
        swatch: { fg: compFg, bg: compBg }
      }
    ]);
  };

  const handleAddStadium = () => {
    const id = parseInt(stadiumId, 10);
    if (!id || !stadiumName.trim()) return alert("Enter a Stadium Unique ID and new name.");
    addRules([
      {
        category: "Stadium",
        summary: `Stadium #${id} -> ${stadiumName.trim()}`,
        command: `"STADIUM_NAME_CHANGE"\t${id}\t"${stadiumName.trim()}"\t""`
      }
    ]);
  };

  const handleAddAward = () => {
    const id = parseInt(awardId, 10);
    if (!id) return alert("Enter a valid Award Unique ID.");

    const batch = [];
    if (awardLongName.trim()) {
      batch.push({
        category: "Award",
        summary: `Award Long #${id} -> ${awardLongName.trim()}`,
        command: `"AWARD_LONG_NAME_CHANGE"\t${id}\t"${awardLongName.trim()}"\t""`
      });
    }
    if (awardShortName.trim()) {
      batch.push({
        category: "Award",
        summary: `Award Short #${id} -> ${awardShortName.trim()}`,
        command: `"AWARD_SHORT_NAME_CHANGE"\t${id}\t"${awardShortName.trim()}"\t""`
      });
    }
    if (!batch.length) return alert("Fill in at least one award name field.");
    addRules(batch);
  };

  const handleAddPerson = () => {
    const id = parseInt(personId, 10);
    if (!id || !personName.trim()) return alert("Enter a Person Unique ID and new display name.");
    addRules([
      {
        category: "Person",
        summary: `Person #${id} -> ${personName.trim()}`,
        command: `"CHANGE_PLAYER_NAME"\t${id}\t"${personName.trim()}"\t""`
      }
    ]);
  };

  const handleAddCity = () => {
    const id = parseInt(cityId, 10);
    if (!id || !cityName.trim()) return alert("Enter a City Unique ID and new name.");
    addRules([
      {
        category: "City",
        summary: `City #${id} -> ${cityName.trim()}`,
        command: `"CITY_NAME_CHANGE"\t${id}\t"${cityName.trim()}"\t""`
      }
    ]);
  };

  // --- Export / Import ---
  const lncContent = rules.length
    ? `# FM27 Console Creator - Rebrand Studio\r\n${rules.map((r) => r.command).join("\r\n")}`
    : "# Add rebrand rules on the left to build your .lnc file";

  const copyAll = async () => {
    if (!rules.length) return;
    try {
      await navigator.clipboard.writeText(lncContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      alert("Copy failed: " + err.message);
    }
  };

  const downloadLnc = () => {
    if (!rules.length) return;
    const safeName = (fileName || "fm27_rebrand").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    const blob = new Blob([lncContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeName}.lnc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadZip = async () => {
    if (!rules.length) return;
    setZipLoading(true);
    try {
      const zip = new JSZip();
      const safeName = (fileName || "fm27_rebrand").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
      const lncFile = `${safeName}.lnc`;

      zip.file(lncFile, lncContent);
      zip.file("Install_Files.bat", buildDbInstallBat({ lncFiles: [lncFile] }));
      zip.file("Uninstall_Files.bat", buildDbUninstallBat({ lncFiles: [lncFile] }));
      zip.file(
        "ReadMe.txt",
        [
          "FM27 CONSOLE CREATOR - REBRAND STUDIO INSTALLER",
          "",
          "AUTOMATIC INSTALL:",
          "1. Close Football Manager 27 Console.",
          "2. Extract this ZIP and double-click Install_Files.bat.",
          "3. Restart FM27 Console. Changes apply to both existing and new saves.",
          "",
          "UNINSTALL:",
          "Close FM27 Console and double-click Uninstall_Files.bat.",
          "",
          "MANUAL INSTALL:",
          `Place ${lncFile} in ${FM_DB_PATH}\\lnc\\all`
        ].join("\r\n")
      );

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `FM27_${safeName}.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("ZIP Error: " + err.message);
    } finally {
      setZipLoading(false);
    }
  };

  const handleImportLnc = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("#"));

      if (!lines.length) {
        setImportStatus("No commands found in that file.");
      } else {
        const imported = lines.map((line) => {
          const match = line.match(/^"([^"]+)"/);
          const cmdName = match ? match[1] : "CUSTOM";
          return {
            category: "Imported",
            summary: cmdName,
            command: line
          };
        });
        addRules(imported);
        setImportStatus(`Imported ${imported.length} rule${imported.length === 1 ? "" : "s"}.`);
      }
      setTimeout(() => setImportStatus(""), 3000);
    } catch (err) {
      setImportStatus(`Import failed: ${err.message}`);
      setTimeout(() => setImportStatus(""), 3000);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Rebrand Builders */}
      <div className="lg:col-span-7 space-y-5">
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {[
            { id: "club", label: "Club Identity", icon: "shield-halved" },
            { id: "comp", label: "Competitions", icon: "trophy" },
            { id: "world", label: "World & People", icon: "earth-europe" }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                activeTab === tab.id
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60"
              }`}
            >
              <Icon name={tab.icon} className="text-xs" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB: CLUB IDENTITY */}
        {activeTab === "club" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Rename Club"
                tooltip="Changes a club's full name, table display name, and 3-letter or 6-letter scoreboard codes. Works immediately on existing saves after restarting FM27 Console. Leave any field blank to keep its current value."
              />
              <IdLookupField
                label="Club"
                value={clubId}
                onChange={(e) => {
                  setClubId(e.target.value);
                  if (!e.target.value) setClubSelectedName("");
                }}
                onSelectClub={(c) => {
                  setClubSelectedName(c.name);
                  if (!clubShortName) setClubShortName(c.name);
                }}
                placeholder="Search club or enter ID"
                name="clubId"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Long Name (Official)</label>
                  <input
                    type="text"
                    value={clubLongName}
                    onChange={(e) => setClubLongName(e.target.value)}
                    placeholder="e.g., AFC Ajax Amsterdam"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Short Name (Tables & Fixtures)</label>
                  <input
                    type="text"
                    value={clubShortName}
                    onChange={(e) => setClubShortName(e.target.value)}
                    placeholder="e.g., Ajax"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>3-Letter Scoreboard Code</label>
                  <input
                    type="text"
                    maxLength={3}
                    value={club3Letter}
                    onChange={(e) => setClub3Letter(e.target.value.toUpperCase())}
                    placeholder="e.g., AJX"
                    className={`${inputClass} uppercase font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>6-Letter Compact Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={club6Letter}
                    onChange={(e) => setClub6Letter(e.target.value)}
                    placeholder="e.g., AJAX"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddClubNames}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Club Name Changes
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Club Colors (Titlebar & Kits)"
                tooltip="Overrides a club's UI titlebar/icon colors or Home, Away, and Third kit RGB colors. Safe to apply or tweak mid-save without starting over."
              />
              <div className="grid sm:grid-cols-3 gap-4 items-end">
                <div className="sm:col-span-2">
                  <IdLookupField
                    label="Club"
                    value={colorClubId}
                    onChange={(e) => {
                      setColorClubId(e.target.value);
                      if (!e.target.value) setColorClubName("");
                    }}
                    onSelectClub={(c) => setColorClubName(c.name)}
                    placeholder="Search club or enter ID"
                    name="colorClubId"
                  />
                </div>
                <div>
                  <label className={labelClass}>Color Slot</label>
                  <select value={kitSlot} onChange={(e) => setKitSlot(e.target.value)} className={inputClass}>
                    {KIT_SLOTS.map((slot) => (
                      <option key={slot.value} value={slot.value}>{slot.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live Preview Bar */}
              <div
                className="rounded-xl px-4 py-3 flex items-center justify-between border-2 transition-colors"
                style={{ backgroundColor: clubBg, color: clubFg, borderColor: clubTrim }}
              >
                <span className="font-bold text-sm tracking-tight">
                  {colorClubName || "Club Titlebar Preview"}
                </span>
                <span className="text-[11px] font-mono opacity-85">
                  {KIT_SLOTS.find((s) => s.value === kitSlot)?.label}
                </span>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <ColorField label="Foreground (Text)" value={clubFg} onChange={setClubFg} />
                <ColorField label="Background" value={clubBg} onChange={setClubBg} />
                <ColorField label="Trim / Outline" value={clubTrim} onChange={setClubTrim} />
              </div>

              <button
                type="button"
                onClick={handleAddClubColors}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Club Color Override
              </button>
            </div>
          </div>
        )}

        {/* TAB: COMPETITIONS */}
        {activeTab === "comp" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Rename Competition"
                tooltip="Overrides a league or cup's long name, short name, and 3-letter abbreviation using its Competition Unique ID (for example, 29 for Eredivisie or 1301394 for UEFA Champions League)."
              />
              <div>
                <label className={labelClass}>Competition Unique ID</label>
                <input
                  type="number"
                  value={compId}
                  onChange={(e) => setCompId(e.target.value)}
                  placeholder="e.g., 1301394"
                  className={inputClass}
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Long Name</label>
                  <input type="text" value={compLongName} onChange={(e) => setCompLongName(e.target.value)} placeholder="Official name" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Short Name</label>
                  <input type="text" value={compShortName} onChange={(e) => setCompShortName(e.target.value)} placeholder="Short name" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>3-Letter Code</label>
                  <input type="text" maxLength={3} value={comp3Letter} onChange={(e) => setComp3Letter(e.target.value.toUpperCase())} placeholder="e.g., UCL" className={`${inputClass} uppercase font-mono`} />
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddCompNames}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Competition Name Changes
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Competition Titlebar Colors"
                tooltip="Overrides the foreground (text) and background RGB colors displayed on a competition's header bar in-game."
              />
              <div>
                <label className={labelClass}>Competition Unique ID</label>
                <input
                  type="number"
                  value={compColorId}
                  onChange={(e) => setCompColorId(e.target.value)}
                  placeholder="e.g., 1301394"
                  className={inputClass}
                />
              </div>

              <div
                className="rounded-xl px-4 py-3 flex items-center justify-between border border-zinc-800 transition-colors"
                style={{ backgroundColor: compBg, color: compFg }}
              >
                <span className="font-bold text-sm">Competition Header Preview</span>
                <span className="text-[11px] font-mono opacity-85">
                  {compColorId ? `#${compColorId}` : "Titlebar"}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <ColorField label="Foreground (Text)" value={compFg} onChange={setCompFg} />
                <ColorField label="Background" value={compBg} onChange={setCompBg} />
              </div>

              <button
                type="button"
                onClick={handleAddCompColors}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Competition Color Override
              </button>
            </div>
          </div>
        )}

        {/* TAB: WORLD & PEOPLE */}
        {activeTab === "world" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Rename Stadium"
                tooltip="Changes a stadium's display name on existing and new saves using its Stadium Unique ID. Great for adding custom sponsor names or renaming a newly built ground."
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Stadium Unique ID</label>
                  <input type="number" value={stadiumId} onChange={(e) => setStadiumId(e.target.value)} placeholder="e.g., 1427" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>New Stadium Name</label>
                  <input type="text" value={stadiumName} onChange={(e) => setStadiumName(e.target.value)} placeholder="e.g., De Grolsch Veste" className={inputClass} />
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddStadium}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Stadium Rename
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Rename Award"
                tooltip="Changes an award's full or short display name (such as Player of the Month or Golden Boot) using its Award Unique ID."
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Award Unique ID</label>
                  <input type="number" value={awardId} onChange={(e) => setAwardId(e.target.value)} placeholder="e.g., 102432" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Long Name</label>
                  <input type="text" value={awardLongName} onChange={(e) => setAwardLongName(e.target.value)} placeholder="Full award name" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Short Name</label>
                  <input type="text" value={awardShortName} onChange={(e) => setAwardShortName(e.target.value)} placeholder="Short name" className={inputClass} />
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddAward}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Award Rename
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Rename Player / Staff"
                tooltip="Overrides any player's or staff member's display name using their Person Unique ID. Works mid-save, including for newly generated regens once you know their ID."
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Person Unique ID</label>
                  <input type="number" value={personId} onChange={(e) => setPersonId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>New Display Name</label>
                  <input type="text" value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="e.g., Oliver Kahn" className={inputClass} />
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddPerson}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Person Rename
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Rename City"
                tooltip="Overrides a city's display name across the game using its City Unique ID."
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>City Unique ID</label>
                  <input type="number" value={cityId} onChange={(e) => setCityId(e.target.value)} placeholder="e.g., 1459" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>New City Name</label>
                  <input type="text" value={cityName} onChange={(e) => setCityName(e.target.value)} placeholder="e.g., Amsterdam" className={inputClass} />
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddCity}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add City Rename
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Queue, Preview & Export */}
      <div className="lg:col-span-5 space-y-5">
        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Rebrand Queue ({rules.length})
              </h3>
              <InfoTooltip text="Stack as many name and color overrides as you want. Everything exports into one .lnc file that applies globally to all languages on both new and existing saves." />
            </div>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept=".lnc,.txt" onChange={handleImportLnc} className="hidden" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <Icon name="file-import" /> Import
              </button>
              {rules.length > 0 && (
                <button
                  type="button"
                  onClick={clearRules}
                  className="text-xs px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {importStatus && (
            <div className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2 text-center">
              {importStatus}
            </div>
          )}

          {rules.length === 0 ? (
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 text-center text-xs text-zinc-500">
              No rebrand changes added yet. Build one on the left or import an existing `.lnc` file.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {rules.map((rule) => (
                <div key={rule.id} className="flex items-start justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-medium">
                        {rule.category}
                      </span>
                      {rule.swatch && (
                        <span
                          className="inline-flex items-center justify-center w-4 h-4 rounded text-[9px] font-bold border border-zinc-700"
                          style={{ backgroundColor: rule.swatch.bg, color: rule.swatch.fg }}
                        >
                          A
                        </span>
                      )}
                      <span className="text-xs font-medium text-zinc-100 truncate">{rule.summary}</span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 truncate mt-1">
                      {rule.command}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    title="Remove rule"
                    className="w-7 h-7 rounded-lg bg-zinc-900 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 flex items-center justify-center text-xs shrink-0 transition-colors"
                  >
                    <Icon name="trash" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">.LNC Preview</h3>
            <button
              type="button"
              onClick={copyAll}
              disabled={!rules.length}
              className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5 transition-colors disabled:opacity-40"
            >
              <Icon name={copied ? "check" : "copy"} className={copied ? "text-emerald-400" : ""} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 text-xs font-mono text-emerald-300/90 whitespace-pre-wrap break-all max-h-48 overflow-y-auto">
            {lncContent}
          </pre>

          <div>
            <label className={labelClass}>File Name</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="fm27_rebrand"
                className={inputClass}
              />
              <span className="text-xs font-mono text-zinc-500 shrink-0">.lnc</span>
            </div>
          </div>

          <button
            type="button"
            onClick={downloadZip}
            disabled={!rules.length || zipLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            {zipLoading ? "Packaging..." : <><Icon name="download" /> Download ZIP + Installer (.bat)</>}
          </button>

          <button
            type="button"
            onClick={downloadLnc}
            disabled={!rules.length}
            className="w-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            <Icon name="file-lines" /> Download .LNC Only
          </button>
        </div>

        <div className={`${cardClass} space-y-2`}>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">How to Use</h4>
          <ol className="text-xs text-zinc-400 space-y-1.5 list-decimal list-inside">
            <li>Place the downloaded <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.lnc</code> file in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\lnc\all</code></li>
            <li>Restart FM27 Console. Changes apply automatically to both existing saves and new careers.</li>
            <li>To revert any change later, simply edit or delete the <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.lnc</code> file and restart the game.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}