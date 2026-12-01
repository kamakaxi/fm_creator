import { useState, useRef } from "react";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { nationsData } from "../data/nations.js";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";

const toSlashDate = (isoDate) => {
  if (!isoDate || !isoDate.includes("-")) return "";
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
};

const toDotDate = (isoDate) => {
  if (!isoDate || !isoDate.includes("-")) return "";
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
};

const TAKEOVER_BLOCKS = [
  { key: "NO_RICH_INDIVIDUAL_TAKEOVER", label: "Block Rich Individual / Sugar Daddy" },
  { key: "NO_CONSORTIUM_TAKEOVER", label: "Block Consortium" },
  { key: "NO_PLC_TAKEOVER", label: "Block PLC" },
  { key: "NO_FANS_TRUST_TAKEOVER", label: "Block Fans Trust" },
  { key: "NO_LOCAL_BUSINESSMAN_TAKEOVER", label: "Block Local Businessman" }
];

const SectionTitle = ({ title, tooltip, badge }) => (
  <div className="flex items-center justify-between gap-2">
    <div className="flex items-center gap-2">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {tooltip && <InfoTooltip text={tooltip} />}
    </div>
    {badge && (
      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
        {badge}
      </span>
    )}
  </div>
);

export default function ScenarioCreator() {
  const [activeTab, setActiveTab] = useState("finances");
  const [rules, setRules] = useState([]);
  const [fileName, setFileName] = useState("fm27_scenario");
  const [copied, setCopied] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const fileInputRef = useRef(null);

  // Finances & Takeovers state
  const [sugarClub, setSugarClub] = useState("");
  const [sugarClubName, setSugarClubName] = useState("");
  const [sugarType, setSugarType] = useState("FRONT_END");
  const [sugarAlterFinances, setSugarAlterFinances] = useState("1");

  const [boostClub, setBoostClub] = useState("");
  const [boostClubName, setBoostClubName] = useState("");
  const [boostBalance, setBoostBalance] = useState("50000000");
  const [boostRep, setBoostRep] = useState("7500");
  const [boostCapacity, setBoostCapacity] = useState("40000");

  const [adminClub, setAdminClub] = useState("");
  const [adminClubName, setAdminClubName] = useState("");

  const [takeoverFirst, setTakeoverFirst] = useState("");
  const [takeoverCommon, setTakeoverCommon] = useState("");
  const [takeoverLast, setTakeoverLast] = useState("");
  const [takeoverDob, setTakeoverDob] = useState("1980-01-01");
  const [takeoverNation, setTakeoverNation] = useState("Netherlands");
  const [takeoverFavClub, setTakeoverFavClub] = useState("");
  const [takeoverFavNation, setTakeoverFavNation] = useState("Netherlands");
  const [takeoverCompany, setTakeoverCompany] = useState("");

  const [blockNation, setBlockNation] = useState("Netherlands");
  const [selectedBlocks, setSelectedBlocks] = useState(["NO_RICH_INDIVIDUAL_TAKEOVER"]);

  // League & Squad state
  const [swapClub1, setSwapClub1] = useState("");
  const [swapClub1Name, setSwapClub1Name] = useState("");
  const [swapClub2, setSwapClub2] = useState("");
  const [swapClub2Name, setSwapClub2Name] = useState("");

  const [randomClub, setRandomClub] = useState("");
  const [randomClubName, setRandomClubName] = useState("");

  const [linkParent, setLinkParent] = useState("");
  const [linkParentName, setLinkParentName] = useState("");
  const [linkAffiliate, setLinkAffiliate] = useState("");
  const [linkAffiliateName, setLinkAffiliateName] = useState("");
  const [linkType, setLinkType] = useState("1");

  // Embargoes & Bans state
  const [embargoClub, setEmbargoClub] = useState("");
  const [embargoClubName, setEmbargoClubName] = useState("");
  const [embargoKind, setEmbargoKind] = useState("TRANSFER_EMBARGO");
  const [embargoStart, setEmbargoStart] = useState("2026-07-01");
  const [embargoEnd, setEmbargoEnd] = useState("2027-07-01");
  const [embargoAppeal, setEmbargoAppeal] = useState("");
  const [embargoAge, setEmbargoAge] = useState("21");

  const [bcdClub, setBcdClub] = useState("");
  const [bcdClubName, setBcdClubName] = useState("");
  const [bcdScope, setBcdScope] = useState("HOME");
  const [bcdStart, setBcdStart] = useState("2026-08-01");
  const [bcdEnd, setBcdEnd] = useState("2026-10-01");

  // Heritage & Staff state
  const [retireClub, setRetireClub] = useState("");
  const [retireClubName, setRetireClubName] = useState("");
  const [retireNumber, setRetireNumber] = useState("14");
  const [retireFirst, setRetireFirst] = useState("");
  const [retireLast, setRetireLast] = useState("");
  const [retireReason, setRetireReason] = useState("LEGEND");

  const [epppClub, setEpppClub] = useState("");
  const [epppClubName, setEpppClubName] = useState("");
  const [epppCategory, setEpppCategory] = useState("1");

  const [staffClubName, setStaffClubName] = useState("");
  const [staffRole, setStaffRole] = useState("PLAYER_LIAISON_OFFICER");
  const [staffFirst, setStaffFirst] = useState("");
  const [staffLast, setStaffLast] = useState("");
  const [staffGender, setStaffGender] = useState("MALE");

  const [stadiumName, setStadiumName] = useState("");
  const [stadiumCapacity, setStadiumCapacity] = useState("55000");

  const addRule = (category, summary, command, experimental = false) => {
    setRules((prev) => [
      ...prev,
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        category,
        summary,
        command,
        experimental
      }
    ]);
  };

  const removeRule = (id) => setRules((prev) => prev.filter((r) => r.id !== id));
  const clearRules = () => setRules([]);

  // --- Rule Builders ---
  const handleAddSugarDaddy = () => {
    if (!sugarClub.trim()) return alert("Select a club first.");
    const label = sugarClubName || `#${sugarClub}`;
    const cmd = `"SUGAR_DADDY" "${sugarType}" "${sugarClub.trim()}" "${sugarAlterFinances}"`;
    addRule("Finances", `Sugar Daddy (${sugarType}) for ${label}`, cmd);
  };

  const handleAddBoostTeam = () => {
    if (!boostClub.trim()) return alert("Select a club first.");
    const label = boostClubName || `#${boostClub}`;
    const cmd = `"BOOST_TEAM" "${boostClub.trim()}" ${parseInt(boostBalance, 10) || 0} ${parseInt(boostRep, 10) || 5000} ${parseInt(boostCapacity, 10) || 10000}`;
    addRule("Finances", `Boost ${label} (Rep ${boostRep})`, cmd);
  };

  const handleAddAdmin = () => {
    if (!adminClub.trim()) return alert("Select a club first.");
    const label = adminClubName || `#${adminClub}`;
    addRule("Finances", `Start in Administration: ${label}`, `"START_IN_ADMIN" "${adminClub.trim()}"`);
  };

  const handleAddBoardTakeover = () => {
    if (!takeoverFirst.trim() || !takeoverLast.trim()) {
      return alert("Enter chairperson first and last name.");
    }
    const cmd = `"BOARD_TAKEOVER" "${takeoverFirst.trim()}" "${takeoverCommon.trim()}" "${takeoverLast.trim()}" "${toDotDate(takeoverDob)}" "${takeoverNation}" "${takeoverFavClub.trim()}" "${takeoverFavNation}" "${takeoverCompany.trim()}"`;
    addRule("Takeover", `Future Chairperson: ${takeoverFirst.trim()} ${takeoverLast.trim()}`, cmd);
  };

  const toggleBlockKey = (key) => {
    setSelectedBlocks((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddTakeoverBlocks = () => {
    if (!selectedBlocks.length) return alert("Select at least one takeover type to block.");
    selectedBlocks.forEach((key) => {
      addRule("Takeover", `${key.replace(/_/g, " ")} (${blockNation})`, `"${key}" "${blockNation}"`);
    });
  };

  const handleAddSwap = () => {
    if (!swapClub1.trim() || !swapClub2.trim()) return alert("Select both clubs to swap.");
    const label1 = swapClub1Name || `#${swapClub1}`;
    const label2 = swapClub2Name || `#${swapClub2}`;
    addRule("League", `Swap ${label1} <-> ${label2}`, `"SWAP_TEAMS" "${swapClub1.trim()}" "${swapClub2.trim()}"`);
  };

  const handleAddRandomise = () => {
    if (!randomClub.trim()) return alert("Select a club first.");
    const label = randomClubName || `#${randomClub}`;
    addRule("Squad", `Randomise Squad: ${label}`, `"RANDOMISE_TEAM" "${randomClub.trim()}"`, true);
  };

  const handleAddClubLink = () => {
    if (!linkParent.trim() || !linkAffiliate.trim()) return alert("Select both parent and affiliate clubs.");
    const pLabel = linkParentName || `#${linkParent}`;
    const aLabel = linkAffiliateName || `#${linkAffiliate}`;
    addRule("Club Link", `Link ${pLabel} -> ${aLabel}`, `"NEW_CLUB_LINK" "${linkParent.trim()}" "${linkAffiliate.trim()}" "${linkType}"`, true);
  };

  const handleAddEmbargo = () => {
    if (!embargoClub.trim()) return alert("Select a club first.");
    const label = embargoClubName || `#${embargoClub}`;
    const start = toSlashDate(embargoStart);
    const end = toSlashDate(embargoEnd);

    if (embargoKind === "TRANSFER_EMBARGO") {
      const appeal = embargoAppeal ? toSlashDate(embargoAppeal) : "01/01/1900";
      addRule("Embargo", `Transfer Embargo: ${label}`, `"TRANSFER_EMBARGO" "${embargoClub.trim()}" "${start}" "${end}" "${appeal}"`);
    } else if (embargoKind === "TRANSFER_EMBARGO_AGE_RESTRICTION") {
      addRule("Embargo", `Age <= ${embargoAge} Embargo: ${label}`, `"TRANSFER_EMBARGO_AGE_RESTRICTION" "${embargoClub.trim()}" "${start}" "${end}" ${parseInt(embargoAge, 10) || 21}`);
    } else {
      addRule("Embargo", `Attached Player Embargo: ${label}`, `"ATTACHED_PLAYER_EMBARGO" "${embargoClub.trim()}" "${start}" "${end}"`);
    }
  };

  const handleAddBehindClosedDoors = () => {
    if (!bcdClub.trim()) return alert("Select a club first.");
    const label = bcdClubName || `#${bcdClub}`;
    const cmd = `"PLAY_BEHIND_CLOSED_DOORS" "${bcdClub.trim()}" "${bcdScope}" "${toSlashDate(bcdStart)}" "${toSlashDate(bcdEnd)}"`;
    addRule("Ban", `Behind Closed Doors (${bcdScope}): ${label}`, cmd, true);
  };

  const handleAddRetiredNumber = () => {
    if (!retireClub.trim() || !retireFirst.trim() || !retireLast.trim()) {
      return alert("Select a club and enter the player's first and last name.");
    }
    const label = retireClubName || `#${retireClub}`;
    const cmd = `"RETIRED_SQUAD_NUMBER" "${retireClub.trim()}" ${parseInt(retireNumber, 10) || 10} "${retireFirst.trim()}" "${retireLast.trim()}" "${retireReason}"`;
    addRule("Heritage", `Retire #${retireNumber} at ${label} (${retireFirst} ${retireLast})`, cmd);
  };

  const handleAddEppp = () => {
    if (!epppClub.trim()) return alert("Select a club first.");
    const identifier = epppClubName ? `${epppClub.trim()}-${epppClubName}` : epppClub.trim();
    addRule("Academy", `EPPP Category ${epppCategory}: ${epppClubName || `#${epppClub}`}`, `"STARTING_EPPP_CATEGORY" "${identifier}" "${epppCategory}"`);
  };

  const handleAddSupportStaff = () => {
    if (!staffClubName.trim() || !staffFirst.trim() || !staffLast.trim()) {
      return alert("Select a club and enter staff first and last name.");
    }
    const cmd = `"STARTING_SUPPORT_STAFF" "${staffRole}" "${staffClubName.trim()}" "${staffFirst.trim()}" "${staffLast.trim()}" "${staffGender}" ""`;
    addRule("Staff", `${staffRole === "PRESS_OFFICER" ? "Press Officer" : "Liaison Officer"}: ${staffFirst} ${staffLast} (${staffClubName})`, cmd);
  };

  const handleAddStadiumCap = () => {
    if (!stadiumName.trim()) return alert("Enter a stadium name or ID.");
    const cmd = `"STADIUM_CAPACITY_CHANGE" "${stadiumName.trim()}" ${parseInt(stadiumCapacity, 10) || 30000}`;
    addRule("Stadium", `Capacity ${Number(stadiumCapacity).toLocaleString()}: ${stadiumName.trim()}`, cmd, true);
  };

  // --- Export / Import ---
  const edtContent = rules.length
    ? `# FM27 Console Creator - Scenario\r\n${rules.map((r) => r.command).join("\r\n")}`
    : "# Add scenario rules on the left to build your .edt file";

  const copyAll = async () => {
    if (!rules.length) return;
    try {
      await navigator.clipboard.writeText(edtContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      alert("Copy failed: " + err.message);
    }
  };

  const downloadEdt = () => {
    if (!rules.length) return;
    const safeName = (fileName || "fm27_scenario").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    const blob = new Blob([edtContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeName}.edt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportEdt = async (e) => {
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
        const imported = lines.map((line, idx) => {
          const match = line.match(/^"([^"]+)"/);
          const cmdName = match ? match[1] : "CUSTOM";
          return {
            id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            category: "Imported",
            summary: cmdName,
            command: line,
            experimental: false
          };
        });
        setRules((prev) => [...prev, ...imported]);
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
      {/* Left Column: Rule Builders */}
      <div className="lg:col-span-7 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {[
            { id: "finances", label: "Finances", icon: "coins" },
            { id: "league", label: "League", icon: "right-left" },
            { id: "embargoes", label: "Embargoes", icon: "ban" },
            { id: "heritage", label: "Heritage", icon: "landmark" }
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

        {/* TAB: FINANCES & TAKEOVERS */}
        {activeTab === "finances" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Sugar Daddy Owner"
                tooltip="Assigns a wealthy owner model to a club at save start. Front-End throws huge transfer and wage budgets at the club; Back-End spends to dominate the current division and scales back after promotions; Underwriter covers end-of-season financial losses without debt."
              />
              <IdLookupField
                label="Club"
                value={sugarClub}
                onChange={(e) => {
                  setSugarClub(e.target.value);
                  if (!e.target.value) setSugarClubName("");
                }}
                onSelectClub={(c) => setSugarClubName(c.name)}
                placeholder="Search club or enter ID"
                name="sugarClub"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Sugar Daddy Tier</label>
                  <select value={sugarType} onChange={(e) => setSugarType(e.target.value)} className={inputClass}>
                    <option value="FRONT_END">Front-End (Huge Transfer Budgets)</option>
                    <option value="BACK_END">Back-End (Dominate Current Division)</option>
                    <option value="UNDERWRITER">Underwriter (Covers All Losses)</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Boost Starting Finances</label>
                  <select value={sugarAlterFinances} onChange={(e) => setSugarAlterFinances(e.target.value)} className={inputClass}>
                    <option value="1">Yes (Immediate Boost)</option>
                    <option value="0">No (Ongoing Behavior Only)</option>
                  </select>
                </div>
              </div>
              <button type="button" onClick={handleAddSugarDaddy} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Sugar Daddy Rule
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Boost Club (Cash, Reputation & Stadium)"
                tooltip="Directly overrides a club's starting bank balance (in GBP), reputation score (1-10000), and home stadium capacity when creating a new save."
              />
              <IdLookupField
                label="Club"
                value={boostClub}
                onChange={(e) => {
                  setBoostClub(e.target.value);
                  if (!e.target.value) setBoostClubName("");
                }}
                onSelectClub={(c) => setBoostClubName(c.name)}
                placeholder="Search club or enter ID"
                name="boostClub"
              />
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Balance (GBP)</label>
                  <input type="number" value={boostBalance} onChange={(e) => setBoostBalance(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Reputation (1-10000)</label>
                  <input type="number" min="1" max="10000" value={boostRep} onChange={(e) => setBoostRep(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Stadium Capacity</label>
                  <input type="number" value={boostCapacity} onChange={(e) => setBoostCapacity(e.target.value)} className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddBoostTeam} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Boost Team Rule
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Start in Administration"
                tooltip="Places the chosen club into financial administration on day one of a new save, triggering insolvency penalties, transfer restrictions, and a forced takeover hunt."
              />
              <IdLookupField
                label="Club"
                value={adminClub}
                onChange={(e) => {
                  setAdminClub(e.target.value);
                  if (!e.target.value) setAdminClubName("");
                }}
                onSelectClub={(c) => setAdminClubName(c.name)}
                placeholder="Search club or enter ID"
                name="adminClub"
              />
              <button type="button" onClick={handleAddAdmin} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Administration Rule
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Future Board Takeover (Custom Chairperson)"
                tooltip="Registers a custom prospective chairperson or consortium leader in the game's takeover pool. Leave Target Club blank to allow them to bid for any club in the target nation."
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>First Name</label>
                  <input type="text" value={takeoverFirst} onChange={(e) => setTakeoverFirst(e.target.value)} placeholder="e.g., Alex" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Common Name</label>
                  <input type="text" value={takeoverCommon} onChange={(e) => setTakeoverCommon(e.target.value)} placeholder="Optional" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input type="text" value={takeoverLast} onChange={(e) => setTakeoverLast(e.target.value)} placeholder="e.g., Janssen" className={inputClass} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Date of Birth</label>
                  <input type="date" value={takeoverDob} onChange={(e) => setTakeoverDob(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Company / Consortium</label>
                  <input type="text" value={takeoverCompany} onChange={(e) => setTakeoverCompany(e.target.value)} placeholder="e.g., Oranje Sports Group" className={inputClass} />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Nationality</label>
                  <select value={takeoverNation} onChange={(e) => setTakeoverNation(e.target.value)} className={inputClass}>
                    {nationsData.map((n) => (
                      <option key={n.id} value={n.name}>{n.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Target Nation</label>
                  <select value={takeoverFavNation} onChange={(e) => setTakeoverFavNation(e.target.value)} className={inputClass}>
                    {nationsData.map((n) => (
                      <option key={n.id} value={n.name}>{n.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Target Club (Optional)</label>
                  <input type="text" value={takeoverFavClub} onChange={(e) => setTakeoverFavClub(e.target.value)} placeholder="Exact name or blank" className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddBoardTakeover} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Future Chairperson
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Nation Takeover Restrictions"
                tooltip="Prevents specific ownership models (such as sugar daddies, consortiums, PLCs, fans trusts, or local businessmen) from taking over clubs in the selected nation."
              />
              <div>
                <label className={labelClass}>Nation</label>
                <select value={blockNation} onChange={(e) => setBlockNation(e.target.value)} className={inputClass}>
                  {nationsData.map((n) => (
                    <option key={n.id} value={n.name}>{n.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {TAKEOVER_BLOCKS.map((item) => (
                  <label key={item.key} className="flex items-center gap-2 text-xs text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBlocks.includes(item.key)}
                      onChange={() => toggleBlockKey(item.key)}
                      className="accent-emerald-500"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
              <button type="button" onClick={handleAddTakeoverBlocks} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Restriction Rules
              </button>
            </div>
          </div>
        )}

        {/* TAB: LEAGUE & SQUAD */}
        {activeTab === "league" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Swap Teams Between Divisions"
                tooltip="Swaps the starting league divisions of two clubs at save creation (for example, moving Celtic into the Premier League). Both clubs must belong to playable, loaded leagues."
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <IdLookupField
                  label="Club 1"
                  value={swapClub1}
                  onChange={(e) => {
                    setSwapClub1(e.target.value);
                    if (!e.target.value) setSwapClub1Name("");
                  }}
                  onSelectClub={(c) => setSwapClub1Name(c.name)}
                  placeholder="Search club or enter ID"
                  name="swapClub1"
                />
                <IdLookupField
                  label="Club 2"
                  value={swapClub2}
                  onChange={(e) => {
                    setSwapClub2(e.target.value);
                    if (!e.target.value) setSwapClub2Name("");
                  }}
                  onSelectClub={(c) => setSwapClub2Name(c.name)}
                  placeholder="Search club or enter ID"
                  name="swapClub2"
                />
              </div>
              <button type="button" onClick={handleAddSwap} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Team Swap
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Randomise Team Squad"
                tooltip="Randomizes a club's player attributes and squad composition when starting a new save. Great for unpredictable rebuilds, though Console Edition may bypass some binary-extracted commands."
                badge="Test in Save"
              />
              <IdLookupField
                label="Club"
                value={randomClub}
                onChange={(e) => {
                  setRandomClub(e.target.value);
                  if (!e.target.value) setRandomClubName("");
                }}
                onSelectClub={(c) => setRandomClubName(c.name)}
                placeholder="Search club or enter ID"
                name="randomClub"
              />
              <button type="button" onClick={handleAddRandomise} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Randomise Team Rule
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Club Affiliation Link"
                tooltip="Creates a senior/affiliate club partnership at save start for loaning youth players or sharing scouting. Link Type ID selects the partnership style (default 1)."
                badge="Test in Save"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <IdLookupField
                  label="Senior / Parent Club"
                  value={linkParent}
                  onChange={(e) => {
                    setLinkParent(e.target.value);
                    if (!e.target.value) setLinkParentName("");
                  }}
                  onSelectClub={(c) => setLinkParentName(c.name)}
                  placeholder="Search club or enter ID"
                  name="linkParent"
                />
                <IdLookupField
                  label="Affiliate / Feeder Club"
                  value={linkAffiliate}
                  onChange={(e) => {
                    setLinkAffiliate(e.target.value);
                    if (!e.target.value) setLinkAffiliateName("");
                  }}
                  onSelectClub={(c) => setLinkAffiliateName(c.name)}
                  placeholder="Search club or enter ID"
                  name="linkAffiliate"
                />
              </div>
              <div>
                <label className={labelClass}>Link Type ID</label>
                <input type="text" value={linkType} onChange={(e) => setLinkType(e.target.value)} className={inputClass} />
              </div>
              <button type="button" onClick={handleAddClubLink} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Club Link
              </button>
            </div>
          </div>
        )}

        {/* TAB: EMBARGOES & BANS */}
        {activeTab === "embargoes" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Transfer Embargo"
                tooltip="Restricts a club's signings between two dates. Full Transfer Embargo blocks all registrations; Age-Restricted caps signings by player age; Attached Player Embargo limits squad registration size."
              />
              <IdLookupField
                label="Club"
                value={embargoClub}
                onChange={(e) => {
                  setEmbargoClub(e.target.value);
                  if (!e.target.value) setEmbargoClubName("");
                }}
                onSelectClub={(c) => setEmbargoClubName(c.name)}
                placeholder="Search club or enter ID"
                name="embargoClub"
              />
              <div>
                <label className={labelClass}>Embargo Type</label>
                <select value={embargoKind} onChange={(e) => setEmbargoKind(e.target.value)} className={inputClass}>
                  <option value="TRANSFER_EMBARGO">Full Transfer Embargo</option>
                  <option value="TRANSFER_EMBARGO_AGE_RESTRICTION">Age-Restricted Embargo</option>
                  <option value="ATTACHED_PLAYER_EMBARGO">Attached / Registered Player Embargo</option>
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Start Date</label>
                  <input type="date" value={embargoStart} onChange={(e) => setEmbargoStart(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>End Date</label>
                  <input type="date" value={embargoEnd} onChange={(e) => setEmbargoEnd(e.target.value)} className={inputClass} />
                </div>
              </div>
              {embargoKind === "TRANSFER_EMBARGO" && (
                <div>
                  <label className={labelClass}>Appeal Date (Optional, leave blank for none)</label>
                  <input type="date" value={embargoAppeal} onChange={(e) => setEmbargoAppeal(e.target.value)} className={inputClass} />
                </div>
              )}
              {embargoKind === "TRANSFER_EMBARGO_AGE_RESTRICTION" && (
                <div>
                  <label className={labelClass}>Age Limit</label>
                  <input type="number" min="15" max="35" value={embargoAge} onChange={(e) => setEmbargoAge(e.target.value)} className={inputClass} />
                </div>
              )}
              <button type="button" onClick={handleAddEmbargo} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Embargo Rule
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Play Behind Closed Doors"
                tooltip="Forces a club's matches within the selected date window and scope (Home, League, Cup, Domestic, International, or Global) to be played in an empty stadium with zero spectators."
                badge="Test in Save"
              />
              <IdLookupField
                label="Club"
                value={bcdClub}
                onChange={(e) => {
                  setBcdClub(e.target.value);
                  if (!e.target.value) setBcdClubName("");
                }}
                onSelectClub={(c) => setBcdClubName(c.name)}
                placeholder="Search club or enter ID"
                name="bcdClub"
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Scope</label>
                  <select value={bcdScope} onChange={(e) => setBcdScope(e.target.value)} className={inputClass}>
                    <option value="HOME">Home</option>
                    <option value="LEAGUE">League</option>
                    <option value="CUP">Cup</option>
                    <option value="DOMESTIC">Domestic</option>
                    <option value="INTERNATIONAL">International</option>
                    <option value="GLOBAL">Global</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Start Date</label>
                  <input type="date" value={bcdStart} onChange={(e) => setBcdStart(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>End Date</label>
                  <input type="date" value={bcdEnd} onChange={(e) => setBcdEnd(e.target.value)} className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddBehindClosedDoors} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Stadium Ban Rule
              </button>
            </div>
          </div>
        )}

        {/* TAB: HERITAGE & STAFF */}
        {activeTab === "heritage" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Retire Squad Number"
                tooltip="Permanently locks a shirt number at a club in honor of a player (Legend, Fans, Posthumous, or Future) so no player can select that number."
              />
              <IdLookupField
                label="Club"
                value={retireClub}
                onChange={(e) => {
                  setRetireClub(e.target.value);
                  if (!e.target.value) setRetireClubName("");
                }}
                onSelectClub={(c) => setRetireClubName(c.name)}
                placeholder="Search club or enter ID"
                name="retireClub"
              />
              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className={labelClass}>Shirt #</label>
                  <input type="number" min="1" max="99" value={retireNumber} onChange={(e) => setRetireNumber(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>First Name</label>
                  <input type="text" value={retireFirst} onChange={(e) => setRetireFirst(e.target.value)} placeholder="Johan" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input type="text" value={retireLast} onChange={(e) => setRetireLast(e.target.value)} placeholder="Cruijff" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Reason</label>
                  <select value={retireReason} onChange={(e) => setRetireReason(e.target.value)} className={inputClass}>
                    <option value="LEGEND">Legend</option>
                    <option value="FANS">Fans</option>
                    <option value="POSTHUMOUS">Posthumous</option>
                    <option value="FUTURE">Future</option>
                  </select>
                </div>
              </div>
              <button type="button" onClick={handleAddRetiredNumber} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Retired Number
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Starting EPPP Academy Category (England)"
                tooltip="Sets the starting Elite Player Performance Plan (EPPP) youth academy grade for English clubs. Category 1 is the highest tier and unlocks top youth leagues and stronger recruitment."
              />
              <div className="grid sm:grid-cols-3 gap-4 items-end">
                <div className="sm:col-span-2">
                  <IdLookupField
                    label="English Club"
                    value={epppClub}
                    onChange={(e) => {
                      setEpppClub(e.target.value);
                      if (!e.target.value) setEpppClubName("");
                    }}
                    onSelectClub={(c) => setEpppClubName(c.name)}
                    placeholder="Search club or enter ID"
                    name="epppClub"
                  />
                </div>
                <div>
                  <label className={labelClass}>Category</label>
                  <select value={epppCategory} onChange={(e) => setEpppCategory(e.target.value)} className={inputClass}>
                    <option value="1">Category 1 (Highest)</option>
                    <option value="2">Category 2</option>
                    <option value="3">Category 3</option>
                    <option value="4">Category 4</option>
                  </select>
                </div>
              </div>
              <button type="button" onClick={handleAddEppp} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add EPPP Category
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Starting Support Staff"
                tooltip="Assigns a custom non-playing Player Liaison Officer or Press Officer to a club at save start. Requires the club's exact database name."
              />
              <div>
                <label className={labelClass}>Exact Club Name</label>
                <input type="text" value={staffClubName} onChange={(e) => setStaffClubName(e.target.value)} placeholder="e.g., Watford" className={inputClass} />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Role</label>
                  <select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className={inputClass}>
                    <option value="PLAYER_LIAISON_OFFICER">Player Liaison Officer</option>
                    <option value="PRESS_OFFICER">Press Officer</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Gender</label>
                  <select value={staffGender} onChange={(e) => setStaffGender(e.target.value)} className={inputClass}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>First Name</label>
                  <input type="text" value={staffFirst} onChange={(e) => setStaffFirst(e.target.value)} placeholder="First name" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input type="text" value={staffLast} onChange={(e) => setStaffLast(e.target.value)} placeholder="Last name" className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddSupportStaff} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Support Staff
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Stadium Capacity Override"
                tooltip="Overrides a stadium's total capacity at save start using either its exact database stadium name or its Stadium Unique ID."
                badge="Test in Save"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Stadium Name or Unique ID</label>
                  <input type="text" value={stadiumName} onChange={(e) => setStadiumName(e.target.value)} placeholder="e.g., Johan Cruijff ArenA" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>New Capacity</label>
                  <input type="number" value={stadiumCapacity} onChange={(e) => setStadiumCapacity(e.target.value)} className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddStadiumCap} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Stadium Capacity Rule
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
                Scenario Queue ({rules.length})
              </h3>
              <InfoTooltip text="Stack as many scenario rules as you want here. Everything in this queue exports into a single .edt file that FM27 Console reads when you start a new career." />
            </div>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept=".edt,.txt" onChange={handleImportEdt} className="hidden" />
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
              No scenario rules added yet. Build one on the left or import an existing `.edt` file.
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
                      {rule.experimental && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">
                          Test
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
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">.EDT Preview</h3>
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
            {edtContent}
          </pre>

          <div>
            <label className={labelClass}>File Name</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="fm27_scenario"
                className={inputClass}
              />
              <span className="text-xs font-mono text-zinc-500 shrink-0">.edt</span>
            </div>
          </div>

          <button
            type="button"
            onClick={downloadEdt}
            disabled={!rules.length}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            <Icon name="download" /> Download .EDT File
          </button>
        </div>

        <div className={`${cardClass} space-y-2`}>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">How to Use</h4>
          <ol className="text-xs text-zinc-400 space-y-1.5 list-decimal list-inside">
            <li>Place the downloaded <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.edt</code> file in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\edt\permanent</code></li>
            <li>Start a new career save so FM27 Console reads your scenario rules.</li>
            <li>Rules tagged <span className="text-amber-400">Test</span> were extracted from the game binary and should be verified in a quick test save.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}