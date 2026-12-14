import { useState, useRef } from "react";
import JSZip from "jszip";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { nationsData } from "../data/nations.js";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";
import { buildDbInstallBat, buildDbUninstallBat } from "../utils/installBat.js";

const parseIsoDateParts = (isoDate) => {
  if (!isoDate || !isoDate.includes("-")) return null;
  const [y, m, d] = isoDate.split("-").map((n) => parseInt(n, 10));
  if (!y || !m || !d) return null;
  return { d, m, y };
};

const toSlashDate = (isoDate) => {
  if (!isoDate || !isoDate.includes("-")) return "";
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
};

const toShortSlashDate = (isoDate) => {
  if (!isoDate || !isoDate.includes("-")) return "";
  const [y, m, d] = isoDate.split("-");
  return `${parseInt(d, 10)}/${parseInt(m, 10)}/${y.slice(-2)}`;
};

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

export default function TransfersSquadTweaker() {
  const [activeTab, setActiveTab] = useState("transfers");
  const [rules, setRules] = useState([]);
  const [fileName, setFileName] = useState("fm27_transfers");
  const [copied, setCopied] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const fileInputRef = useRef(null);

  // Future Transfer state
  const [ftFirst, setFtFirst] = useState("");
  const [ftCommon, setFtCommon] = useState("");
  const [ftLast, setFtLast] = useState("");
  const [ftFromClub, setFtFromClub] = useState("");
  const [ftFromName, setFtFromName] = useState("");
  const [ftToClub, setFtToClub] = useState("");
  const [ftToName, setFtToName] = useState("");
  const [ftDate, setFtDate] = useState("2027-07-01");
  const [ftFee, setFtFee] = useState("0");
  const [ftWage, setFtWage] = useState("25000");
  const [ftYears, setFtYears] = useState("4");

  // Loan state
  const [loanFirst, setLoanFirst] = useState("");
  const [loanCommon, setLoanCommon] = useState("");
  const [loanLast, setLoanLast] = useState("");
  const [loanParent, setLoanParent] = useState("");
  const [loanParentName, setLoanParentName] = useState("");
  const [loanDest, setLoanDest] = useState("");
  const [loanDestName, setLoanDestName] = useState("");
  const [loanStart, setLoanStart] = useState("2026-07-01");
  const [loanEnd, setLoanEnd] = useState("2027-06-30");

  // Cancel Loans & Rollback state
  const [cancelCompId, setCancelCompId] = useState("");
  const [cancelCutoff, setCancelCutoff] = useState("2026-08-25");
  const [rollbackDate, setRollbackDate] = useState("2026-07-01");

  // Squad & Pools state
  const [assignPlayerId, setAssignPlayerId] = useState("");
  const [assignClubId, setAssignClubId] = useState("");
  const [assignClubName, setAssignClubName] = useState("");

  const [intlPlayerId, setIntlPlayerId] = useState("");
  const [intlNationId, setIntlNationId] = useState("784");

  const [deletePersonId, setDeletePersonId] = useState("");

  // Bans & Flags state
  const [banType, setBanType] = useState("DONT_REGISTER");
  const [banFirst, setBanFirst] = useState("");
  const [banCommonOrId, setBanCommonOrId] = useState("");
  const [banLast, setBanLast] = useState("");
  const [banClub, setBanClub] = useState("");
  const [banClubName, setBanClubName] = useState("");
  const [banEndDate, setBanEndDate] = useState("2027-01-01");

  const [matchBanPlayerId, setMatchBanPlayerId] = useState("");
  const [matchBanCount, setMatchBanCount] = useState("3");
  const [matchBanScope, setMatchBanScope] = useState("DOMESTIC");

  const [noFlyPlayer, setNoFlyPlayer] = useState("");

  const [unhappyPlayerId, setUnhappyPlayerId] = useState("");
  const [unhappyLevel, setUnhappyLevel] = useState("1");

  const addRule = (fileType, category, summary, command, experimental = false) => {
    setRules((prev) => [
      ...prev,
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        fileType,
        category,
        summary,
        command,
        experimental
      }
    ]);
  };

  const removeRule = (id) => setRules((prev) => prev.filter((r) => r.id !== id));
  const clearRules = () => setRules([]);

  // --- Builders ---
  const handleAddFutureTransfer = () => {
    if (!ftFirst.trim() || !ftLast.trim() || !ftFromClub.trim() || !ftToClub.trim()) {
      return alert("Enter player first/last name and select both clubs.");
    }
    const parts = parseIsoDateParts(ftDate);
    if (!parts) return alert("Select a valid transfer date.");

    const fromVal = ftFromName || ftFromClub.trim();
    const toVal = ftToName || ftToClub.trim();
    const cmd = `"FUTURE_TRANSFER" "${ftFirst.trim()}" "${ftCommon.trim()}" "${ftLast.trim()}" "${fromVal}" "${toVal}" ${parts.d} ${parts.m} ${parts.y} ${parseInt(ftFee, 10) || 0} ${parseInt(ftWage, 10) || 0} ${parseInt(ftYears, 10) || 1}`;
    addRule("edt", "Transfer", `${ftFirst.trim()} ${ftLast.trim()}: ${fromVal} -> ${toVal}`, cmd);
  };

  const handleAddLoan = () => {
    if (!loanFirst.trim() || !loanLast.trim() || !loanParent.trim() || !loanDest.trim()) {
      return alert("Enter player first/last name and select both clubs.");
    }
    const start = parseIsoDateParts(loanStart);
    const end = parseIsoDateParts(loanEnd);
    if (!start || !end) return alert("Select valid loan start and end dates.");

    const parentVal = loanParentName || loanParent.trim();
    const destVal = loanDestName || loanDest.trim();
    const cmd = `"LOAN" "${loanFirst.trim()}" "${loanCommon.trim()}" "${loanLast.trim()}" "${parentVal}" "${destVal}" ${start.d} ${start.m} ${start.y} ${end.d} ${end.m} ${end.y}`;
    addRule("edt", "Loan", `${loanFirst.trim()} ${loanLast.trim()}: ${parentVal} -> ${destVal}`, cmd);
  };

  const handleAddCancelLoans = () => {
    const comp = parseInt(cancelCompId, 10);
    if (!comp) return alert("Enter a valid Competition Unique ID.");
    const cmd = `"CANCEL_LOANS_AFTER_DATE" ${comp} "${toShortSlashDate(cancelCutoff)}"`;
    addRule("edt", "Loan", `Cancel loans in Comp #${comp} after ${toShortSlashDate(cancelCutoff)}`, cmd);
  };

  const handleAddRollback = () => {
    if (!rollbackDate) return alert("Select a rollback date.");
    const formatted = toSlashDate(rollbackDate);
    addRule("edt", "Transfer", `Rollback transfers to ${formatted}`, `"ROLL_BACK_TRANSFERS_TO_DATE" "${formatted}"`, true);
  };

  const handleAddSetClubPlayer = () => {
    const pid = parseInt(assignPlayerId, 10);
    const cid = parseInt(assignClubId, 10);
    if (!pid || !cid) return alert("Enter a valid Player Unique ID and select a Club.");
    const label = assignClubName || `#${cid}`;
    addRule("ddt", "Squad", `Assign Player #${pid} -> ${label}`, `"SET_CLUB_PLAYER" ${pid}\t${cid}`);
  };

  const handleAddIntlPlayer = () => {
    const pid = parseInt(intlPlayerId, 10);
    const nid = parseInt(intlNationId, 10);
    if (!pid || !nid) return alert("Enter a valid Player Unique ID and Nation.");
    const nationName = nationsData.find((n) => n.id === String(nid))?.name || `#${nid}`;
    addRule("ddt", "Intl", `Intl Pool: Player #${pid} -> ${nationName}`, `"SET_INTERNATIONAL_PLAYER" ${pid} ${nid}`);
  };

  const handleAddDeletePerson = () => {
    const pid = deletePersonId.trim();
    if (!pid) return alert("Enter a Person Unique ID.");
    addRule("edt", "Remove", `Delete Person #${pid}`, `"DELETE_PERSON" "${pid}"`, true);
  };

  const handleAddBan = () => {
    if (!banCommonOrId.trim() || !banClub.trim()) {
      return alert("Enter the Player Unique ID (or Common Name) and select a Club.");
    }
    const clubVal = banClub.trim();
    const clubLabel = banClubName || `#${clubVal}`;
    const cmd = `"BAN" "${banType}" "${banFirst.trim()}" "${banCommonOrId.trim()}" "${banLast.trim()}" "${clubVal}" "${toSlashDate(banEndDate)}"`;
    addRule("edt", "Ban", `${banType}: ${banCommonOrId.trim()} (${clubLabel})`, cmd);
  };

  const handleAddMatchBan = () => {
    if (!matchBanPlayerId.trim()) return alert("Enter a Player Unique ID.");
    const count = parseInt(matchBanCount, 10) || 1;
    const cmd = `"MATCH_BAN" "${matchBanPlayerId.trim()}" ${count} "${matchBanScope}"`;
    addRule("edt", "Ban", `${count}-match ${matchBanScope} ban: #${matchBanPlayerId.trim()}`, cmd, true);
  };

  const handleAddCannotFly = () => {
    if (!noFlyPlayer.trim()) return alert("Enter a Player Unique ID or exact name.");
    addRule("edt", "Flag", `Cannot Fly: ${noFlyPlayer.trim()}`, `"CANNOT_FLY" "${noFlyPlayer.trim()}"`, true);
  };

  const handleAddUnhappiness = () => {
    if (!unhappyPlayerId.trim()) return alert("Enter a Player Unique ID.");
    const cmd = `"STARTING_PLAYER_UNHAPPINESS" "${unhappyPlayerId.trim()}" "${unhappyLevel.trim() || "1"}"`;
    addRule("edt", "Flag", `Starting Unhappiness (${unhappyLevel}): #${unhappyPlayerId.trim()}`, cmd, true);
  };

  // --- Export / Import ---
  const edtRules = rules.filter((r) => r.fileType === "edt");
  const ddtRules = rules.filter((r) => r.fileType === "ddt");

  const edtContent = edtRules.length
    ? `# FM27 Console Creator - Transfers & Squad (.edt)\r\n${edtRules.map((r) => r.command).join("\r\n")}`
    : "";

  const ddtContent = ddtRules.length
    ? `# FM27 Console Creator - Squad Assignment (.ddt)\r\n${ddtRules.map((r) => r.command).join("\r\n")}`
    : "";

  const previewText = (() => {
    if (!rules.length) return "# Add transfer, loan, squad, or player rules on the left";
    const blocks = [];
    if (edtContent) blocks.push(edtContent);
    if (ddtContent) blocks.push(ddtContent);
    return blocks.join("\r\n\r\n");
  })();

  const copyAll = async () => {
    if (!rules.length) return;
    try {
      await navigator.clipboard.writeText(previewText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      alert("Copy failed: " + err.message);
    }
  };

  const downloadSingleFile = (content, ext) => {
    if (!content) return;
    const safeName = (fileName || "fm27_transfers").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeName}.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadZip = async () => {
    if (!rules.length) return;
    setZipLoading(true);
    try {
      const zip = new JSZip();
      const safeName = (fileName || "fm27_transfers").toLowerCase().replace(/[^a-z0-9_-]/g, "_");

      if (edtContent) zip.file(`${safeName}.edt`, edtContent);
      if (ddtContent) zip.file(`${safeName}.ddt`, ddtContent);

      const steps = [];
      if (edtContent) steps.push(`1. Place ${safeName}.edt in ${FM_DB_PATH}\\edt\\permanent`);
      if (ddtContent) steps.push(`${steps.length + 1}. Place ${safeName}.ddt in ${FM_DB_PATH}\\ddt`);
      steps.push(`${steps.length + 1}. Start a new career save so FM27 Console applies your changes.`);

      zip.file("ReadMe.txt", `FM27 CONSOLE CREATOR - TRANSFERS & SQUAD TWEAKER\n\n${steps.join("\n")}`);

      const edtFiles = edtContent ? [`${safeName}.edt`] : [];
      const ddtFiles = ddtContent ? [`${safeName}.ddt`] : [];

      zip.file("Install_Files.bat", buildDbInstallBat({ edtFiles, ddtFiles }));
      zip.file("Uninstall_Files.bat", buildDbUninstallBat({ edtFiles, ddtFiles }));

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

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const isDdtFile = file.name.toLowerCase().endsWith(".ddt");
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
          const fileType =
            isDdtFile || cmdName === "SET_CLUB_PLAYER" || cmdName === "SET_INTERNATIONAL_PLAYER"
              ? "ddt"
              : "edt";
          return {
            id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            fileType,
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
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {[
            { id: "transfers", label: "Transfers & Loans", icon: "arrows-left-right" },
            { id: "squad", label: "Squad & Pools", icon: "users-gear" },
            { id: "flags", label: "Bans & Flags", icon: "flag" }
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

        {/* TAB: TRANSFERS & LOANS */}
        {activeTab === "transfers" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Future Permanent Transfer"
                tooltip="Schedules a pre-arranged permanent transfer between two clubs on a specific date. Fee and weekly wage are in GBP (set fee to 0 for a free transfer)."
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>First Name</label>
                  <input type="text" value={ftFirst} onChange={(e) => setFtFirst(e.target.value)} placeholder="e.g., Donyell" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Common Name</label>
                  <input type="text" value={ftCommon} onChange={(e) => setFtCommon(e.target.value)} placeholder="Optional" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input type="text" value={ftLast} onChange={(e) => setFtLast(e.target.value)} placeholder="e.g., Malen" className={inputClass} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <IdLookupField
                  label="Current / Selling Club"
                  value={ftFromClub}
                  onChange={(e) => {
                    setFtFromClub(e.target.value);
                    if (!e.target.value) setFtFromName("");
                  }}
                  onSelectClub={(c) => setFtFromName(c.name)}
                  placeholder="Search club or enter ID"
                  name="ftFromClub"
                />
                <IdLookupField
                  label="Destination Club"
                  value={ftToClub}
                  onChange={(e) => {
                    setFtToClub(e.target.value);
                    if (!e.target.value) setFtToName("");
                  }}
                  onSelectClub={(c) => setFtToName(c.name)}
                  placeholder="Search club or enter ID"
                  name="ftToClub"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={labelClass}>Transfer Date</label>
                  <input type="date" value={ftDate} onChange={(e) => setFtDate(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Fee (GBP)</label>
                  <input type="number" min="0" value={ftFee} onChange={(e) => setFtFee(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Wage / wk (GBP)</label>
                  <input type="number" min="0" value={ftWage} onChange={(e) => setFtWage(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Contract Years</label>
                  <input type="number" min="1" max="10" value={ftYears} onChange={(e) => setFtYears(e.target.value)} className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddFutureTransfer} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Future Transfer (.EDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Player Loan"
                tooltip="Places a player on loan from a parent club to a destination club between two dates at save start."
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>First Name</label>
                  <input type="text" value={loanFirst} onChange={(e) => setLoanFirst(e.target.value)} placeholder="e.g., Jorrel" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Common Name</label>
                  <input type="text" value={loanCommon} onChange={(e) => setLoanCommon(e.target.value)} placeholder="Optional" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input type="text" value={loanLast} onChange={(e) => setLoanLast(e.target.value)} placeholder="e.g., Hato" className={inputClass} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <IdLookupField
                  label="Parent Club"
                  value={loanParent}
                  onChange={(e) => {
                    setLoanParent(e.target.value);
                    if (!e.target.value) setLoanParentName("");
                  }}
                  onSelectClub={(c) => setLoanParentName(c.name)}
                  placeholder="Search club or enter ID"
                  name="loanParent"
                />
                <IdLookupField
                  label="Loan Club"
                  value={loanDest}
                  onChange={(e) => {
                    setLoanDest(e.target.value);
                    if (!e.target.value) setLoanDestName("");
                  }}
                  onSelectClub={(c) => setLoanDestName(c.name)}
                  placeholder="Search club or enter ID"
                  name="loanDest"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Loan Start Date</label>
                  <input type="date" value={loanStart} onChange={(e) => setLoanStart(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Loan End Date</label>
                  <input type="date" value={loanEnd} onChange={(e) => setLoanEnd(e.target.value)} className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddLoan} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Loan (.EDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Cancel Loans After Date"
                tooltip="Cancels all loan deals within a specific competition after the chosen cutoff date (verified in shipped jpn_loans.edt)."
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Competition Unique ID</label>
                  <input type="number" value={cancelCompId} onChange={(e) => setCancelCompId(e.target.value)} placeholder="e.g., 102428" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Cutoff Date</label>
                  <input type="date" value={cancelCutoff} onChange={(e) => setCancelCutoff(e.target.value)} className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddCancelLoans} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Cancel Loans Rule (.EDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Roll Back Transfers to Date"
                tooltip="Reverts database transfers completed after the chosen cutoff date when creating a new save."
                badge="Test in Save"
              />
              <div>
                <label className={labelClass}>Rollback Cutoff Date</label>
                <input type="date" value={rollbackDate} onChange={(e) => setRollbackDate(e.target.value)} className={inputClass} />
              </div>
              <button type="button" onClick={handleAddRollback} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Transfer Rollback (.EDT)
              </button>
            </div>
          </div>
        )}

        {/* TAB: SQUAD & POOLS */}
        {activeTab === "squad" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Assign Player to Club (SET_CLUB_PLAYER)"
                tooltip="Assigns an existing player directly to a club at save initialization using their Player Unique ID and Club Unique ID. Exported to .ddt."
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Player Unique ID</label>
                  <input type="number" value={assignPlayerId} onChange={(e) => setAssignPlayerId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
                </div>
                <IdLookupField
                  label="Destination Club"
                  value={assignClubId}
                  onChange={(e) => {
                    setAssignClubId(e.target.value);
                    if (!e.target.value) setAssignClubName("");
                  }}
                  onSelectClub={(c) => setAssignClubName(c.name)}
                  placeholder="Search club or enter ID"
                  name="assignClubId"
                />
              </div>
              <button type="button" onClick={handleAddSetClubPlayer} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Club Assignment (.DDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Add to International Pool"
                tooltip="Forces a specific player into a national team's active international selection pool at save start. Exported to .ddt."
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Player Unique ID</label>
                  <input type="number" value={intlPlayerId} onChange={(e) => setIntlPlayerId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>National Team</label>
                  <select value={intlNationId} onChange={(e) => setIntlNationId(e.target.value)} className={inputClass}>
                    {nationsData.map((n) => (
                      <option key={n.id} value={n.id}>{n.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="button" onClick={handleAddIntlPlayer} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add International Pool Rule (.DDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Delete Person From Database"
                tooltip="Removes a player, staff member, or official from the database when starting a new save using their Person Unique ID."
                badge="Test in Save"
              />
              <div>
                <label className={labelClass}>Person Unique ID</label>
                <input type="number" value={deletePersonId} onChange={(e) => setDeletePersonId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
              </div>
              <button type="button" onClick={handleAddDeletePerson} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Delete Person Rule (.EDT)
              </button>
            </div>
          </div>
        )}

        {/* TAB: BANS & FLAGS */}
        {activeTab === "flags" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Registration / Date Ban (BAN)"
                tooltip="Applies a registration or match ban to a player until a target date. You can leave First and Last Name blank and enter the Player Unique ID in the Common Name / ID field."
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Ban Type</label>
                  <select value={banType} onChange={(e) => setBanType(e.target.value)} className={inputClass}>
                    <option value="DONT_REGISTER">Don't Register</option>
                    <option value="DOMESTIC">Domestic Ban</option>
                    <option value="INTERNATIONAL">International Ban</option>
                    <option value="GLOBAL">Global Ban</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Ban End Date</label>
                  <input type="date" value={banEndDate} onChange={(e) => setBanEndDate(e.target.value)} className={inputClass} />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>First Name (Optional)</label>
                  <input type="text" value={banFirst} onChange={(e) => setBanFirst(e.target.value)} placeholder="Leave blank if using ID" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Player ID or Common Name*</label>
                  <input type="text" value={banCommonOrId} onChange={(e) => setBanCommonOrId(e.target.value)} placeholder="e.g., 8153988" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name (Optional)</label>
                  <input type="text" value={banLast} onChange={(e) => setBanLast(e.target.value)} placeholder="Leave blank if using ID" className={inputClass} />
                </div>
              </div>
              <IdLookupField
                label="Club"
                value={banClub}
                onChange={(e) => {
                  setBanClub(e.target.value);
                  if (!e.target.value) setBanClubName("");
                }}
                onSelectClub={(c) => setBanClubName(c.name)}
                placeholder="Search club or enter ID"
                name="banClub"
              />
              <button type="button" onClick={handleAddBan} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Ban Rule (.EDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Starting Match Suspension (MATCH_BAN)"
                tooltip="Applies a fixed number of suspended matches to a player at the start of a new save."
                badge="Test in Save"
              />
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Player Unique ID</label>
                  <input type="number" value={matchBanPlayerId} onChange={(e) => setMatchBanPlayerId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Matches</label>
                  <input type="number" min="1" max="50" value={matchBanCount} onChange={(e) => setMatchBanCount(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Scope</label>
                  <select value={matchBanScope} onChange={(e) => setMatchBanScope(e.target.value)} className={inputClass}>
                    <option value="DOMESTIC">Domestic</option>
                    <option value="INTERNATIONAL">International</option>
                    <option value="GLOBAL">Global</option>
                  </select>
                </div>
              </div>
              <button type="button" onClick={handleAddMatchBan} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Match Suspension (.EDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Cannot Fly (Aerophobia Flag)"
                tooltip="Flags a player as unable to travel by air (Dennis Bergkamp style), causing them to miss long-distance away trips that require flying."
                badge="Test in Save"
              />
              <div>
                <label className={labelClass}>Player Unique ID or Exact Name</label>
                <input type="text" value={noFlyPlayer} onChange={(e) => setNoFlyPlayer(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
              </div>
              <button type="button" onClick={handleAddCannotFly} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Cannot Fly Flag (.EDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Starting Player Unhappiness"
                tooltip="Sets a player's starting morale/unhappiness state when a new save begins."
                badge="Test in Save"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Player Unique ID</label>
                  <input type="number" value={unhappyPlayerId} onChange={(e) => setUnhappyPlayerId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Unhappiness Level / Code</label>
                  <input type="text" value={unhappyLevel} onChange={(e) => setUnhappyLevel(e.target.value)} placeholder="e.g., 1" className={inputClass} />
                </div>
              </div>
              <button type="button" onClick={handleAddUnhappiness} className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors">
                <Icon name="plus" /> Add Unhappiness Rule (.EDT)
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
                Tweaker Queue ({rules.length})
              </h3>
              <InfoTooltip text="Rules are automatically separated into .EDT and .DDT outputs so each command goes into the right FM27 Console folder." />
            </div>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept=".edt,.ddt,.txt" onChange={handleImport} className="hidden" />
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
              No transfer or squad rules added yet. Build one on the left or import an existing `.edt` / `.ddt` file.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {rules.map((rule) => (
                <div key={rule.id} className="flex items-start justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold uppercase ${
                          rule.fileType === "ddt"
                            ? "bg-sky-500/15 text-sky-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        .{rule.fileType}
                      </span>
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
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Output Preview</h3>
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
            {previewText}
          </pre>

          <div>
            <label className={labelClass}>File Base Name</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="fm27_transfers"
              className={inputClass}
            />
          </div>

          <button
            type="button"
            onClick={downloadZip}
            disabled={!rules.length || zipLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            {zipLoading ? "Packaging..." : <><Icon name="download" /> Download Package (.ZIP)</>}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => downloadSingleFile(edtContent, "edt")}
              disabled={!edtRules.length}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
            >
              <Icon name="file-lines" /> .EDT ({edtRules.length})
            </button>
            <button
              type="button"
              onClick={() => downloadSingleFile(ddtContent, "ddt")}
              disabled={!ddtRules.length}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
            >
              <Icon name="file-lines" /> .DDT ({ddtRules.length})
            </button>
          </div>
        </div>

        <div className={`${cardClass} space-y-2`}>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">How to Use</h4>
          <ol className="text-xs text-zinc-400 space-y-1.5 list-decimal list-inside">
            <li>Place <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.edt</code> files in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\edt\permanent</code></li>
            <li>Place <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.ddt</code> files in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\ddt</code></li>
            <li>Start a new career save so FM27 Console reads your transfer and squad rules.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}