import { useState, useRef, useMemo } from "react";
import JSZip from "jszip";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { nationsData } from "../data/nations.js";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";
import { buildDbInstallBat, buildDbUninstallBat } from "../utils/installBat.js";

const toSlashDate = (iso) => (iso && iso.includes("-") ? iso.split("-").reverse().join("/") : "");

const parseIsoParts = (iso) => {
  if (!iso || !iso.includes("-")) return null;
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  return y && m && d ? { d, m, y } : null;
};

const hexToRgb = (hex) => {
  const clean = (hex || "#000000").replace("#", "").padEnd(6, "0");
  return `${parseInt(clean.slice(0, 2), 16) || 0} ${parseInt(clean.slice(2, 4), 16) || 0} ${parseInt(clean.slice(4, 6), 16) || 0}`;
};

const parseBulkList = (raw) =>
  raw
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "clubs", label: "Clubs & Money" },
  { id: "transfers", label: "Transfers & Squad" },
  { id: "names", label: "Names & Colors" },
  { id: "rules", label: "Bans & Rules" }
];

const TWEAKS_CATALOG = [
  // Clubs & Money
  { id: "sugar_daddy", title: "Sugar Daddy Owner", desc: "Give a club a wealthy owner (Front-End, Back-End, or Underwriter).", category: "clubs", fileType: "edt", midSave: false, keywords: "money rich owner takeover budget" },
  { id: "boost_club", title: "Boost Club (Cash, Rep & Stadium)", desc: "Override a club's starting bank balance, reputation, and stadium capacity.", category: "clubs", fileType: "edt", midSave: false, keywords: "money balance reputation capacity" },
  { id: "admin", title: "Start in Administration", desc: "Place a club into financial administration on day one.", category: "clubs", fileType: "edt", midSave: false, keywords: "bankrupt debt insolvent takeover" },
  { id: "swap_teams", title: "Swap Teams Between Divisions", desc: "Swap the starting leagues of two clubs at save creation.", category: "clubs", fileType: "edt", midSave: false, keywords: "league division move club" },
  { id: "retire_number", title: "Retire Squad Number", desc: "Permanently lock a shirt number at a club in honor of a player.", category: "clubs", fileType: "edt", midSave: false, keywords: "shirt kit jersey legend heritage" },
  { id: "eppp", title: "EPPP Academy Category (England)", desc: "Set an English club's starting youth academy category (1 to 4).", category: "clubs", fileType: "edt", midSave: false, keywords: "youth academy england" },

  // Transfers & Squad
  { id: "future_transfer", title: "Future Permanent Transfer", desc: "Schedule a pre-arranged transfer between two clubs on a set date.", category: "transfers", fileType: "edt", midSave: false, keywords: "buy sell move player fee wage" },
  { id: "loan", title: "Player Loan", desc: "Place a player on loan from a parent club to another club.", category: "transfers", fileType: "edt", midSave: false, keywords: "borrow temporary move" },
  { id: "set_club_player", title: "Assign Player to Club", desc: "Move an existing player directly to a club using Unique IDs.", category: "transfers", fileType: "ddt", midSave: false, keywords: "squad roster move transfer" },
  { id: "intl_pool", title: "Add to International Pool", desc: "Force a player into a national team's active selection pool.", category: "transfers", fileType: "ddt", midSave: false, keywords: "national team call up country" },
  { id: "delete_person", title: "Delete Person From Database", desc: "Remove a player or staff member from a new save by Unique ID.", category: "transfers", fileType: "edt", midSave: false, experimental: true, keywords: "remove player staff retire" },

  // Names & Colors (Mid-Save Safe)
  { id: "rename_club", title: "Rename Club", desc: "Change a club's long name, short name, and 3-letter or 6-letter codes.", category: "names", fileType: "lnc", midSave: true, keywords: "rebrand name scoreboard code" },
  { id: "club_colors", title: "Club Colors (Titlebar & Kits)", desc: "Override a club's titlebar or Home/Away/Third kit RGB colors.", category: "names", fileType: "lnc", midSave: true, keywords: "rebrand colour kit shirt ui" },
  { id: "rename_comp", title: "Rename Competition", desc: "Override a league or cup's display names by Competition Unique ID.", category: "names", fileType: "lnc", midSave: true, keywords: "league cup tournament rebrand" },
  { id: "rename_stadium", title: "Rename Stadium", desc: "Change a stadium's name using its Stadium Unique ID.", category: "names", fileType: "lnc", midSave: true, keywords: "ground arena sponsor" },
  { id: "rename_person", title: "Rename Player / Staff", desc: "Override any player's or staff member's display name by Unique ID.", category: "names", fileType: "lnc", midSave: true, keywords: "regen nickname rename" },
  { id: "real_nt", title: "Real National Teams (Germany / Japan)", desc: "Switch national teams between real players and greyed-out fake squads.", category: "names", fileType: "lnc", midSave: true, keywords: "germany japan fake national team" },

  // Bans & Rules
  { id: "embargo", title: "Transfer Embargo", desc: "Block a club's signings between two dates (full or age-restricted).", category: "rules", fileType: "edt", midSave: false, keywords: "ban transfer window restrict" },
  { id: "closed_doors", title: "Play Behind Closed Doors", desc: "Force a club's matches in a date window to have zero spectators.", category: "rules", fileType: "edt", midSave: false, experimental: true, keywords: "stadium ban empty fans" },
  { id: "player_ban", title: "Player Registration / Match Ban", desc: "Apply a registration or match ban to a player until a target date.", category: "rules", fileType: "edt", midSave: false, keywords: "suspend suspension dont register" },
  { id: "cannot_fly", title: "Cannot Fly (Aerophobia)", desc: "Flag a player as unable to fly to distant away matches.", category: "rules", fileType: "edt", midSave: false, experimental: true, keywords: "bergkamp travel flag" },
  { id: "adjectives", title: "Headline Adjectives", desc: "Add custom positive or negative words to English news headlines.", category: "rules", fileType: "edt", midSave: false, keywords: "media news text immersion" },
  { id: "blocked_name", title: "Block Newgen Names", desc: "Prevent specific personal names from being generated for newgens.", category: "rules", fileType: "lnc", midSave: true, experimental: true, keywords: "filter regen name immersion" }
];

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

export default function SaveTweaker() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [midSaveOnly, setMidSaveOnly] = useState(false);
  const [openId, setOpenId] = useState("sugar_daddy");

  const [rules, setRules] = useState([]);
  const [fileName, setFileName] = useState("fm27_tweaks");
  const [copied, setCopied] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const fileInputRef = useRef(null);

  // Form states
  const [clubId, setClubId] = useState("");
  const [clubName, setClubName] = useState("");
  const [clubId2, setClubId2] = useState("");
  const [clubName2, setClubName2] = useState("");

  const [sugarType, setSugarType] = useState("FRONT_END");
  const [sugarAlter, setSugarAlter] = useState("1");
  const [boostBalance, setBoostBalance] = useState("50000000");
  const [boostRep, setBoostRep] = useState("7500");
  const [boostCap, setBoostCap] = useState("40000");
  const [retireNum, setRetireNum] = useState("14");
  const [firstName, setFirstName] = useState("");
  const [commonName, setCommonName] = useState("");
  const [lastName, setLastName] = useState("");
  const [retireReason, setRetireReason] = useState("LEGEND");
  const [epppCat, setEpppCat] = useState("1");

  const [date1, setDate1] = useState("2026-07-01");
  const [date2, setDate2] = useState("2027-07-01");
  const [fee, setFee] = useState("0");
  const [wage, setWage] = useState("25000");
  const [years, setYears] = useState("4");
  const [targetId, setTargetId] = useState("");
  const [nationId, setNationId] = useState("784");

  const [longName, setLongName] = useState("");
  const [shortName, setShortName] = useState("");
  const [code3, setCode3] = useState("");
  const [code6, setCode6] = useState("");
  const [kitSlot, setKitSlot] = useState("0");
  const [fgColor, setFgColor] = useState("#ffffff");
  const [bgColor, setBgColor] = useState("#d2122e");
  const [trimColor, setTrimColor] = useState("#ffffff");
  const [ntFlag, setNtFlag] = useState("0");

  const [embargoKind, setEmbargoKind] = useState("TRANSFER_EMBARGO");
  const [embargoAge, setEmbargoAge] = useState("21");
  const [bcdScope, setBcdScope] = useState("HOME");
  const [banType, setBanType] = useState("DONT_REGISTER");
  const [adjType, setAdjType] = useState("POSITIVE_ADJECTIVES");
  const [bulkText, setBulkText] = useState("");

  const addRules = (items) => {
    setRules((prev) => [
      ...prev,
      ...items.map((item, idx) => ({
        id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
        ...item
      }))
    ]);
  };

  const removeRule = (id) => setRules((prev) => prev.filter((r) => r.id !== id));
  const clearRules = () => setRules([]);

  const filteredTweaks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TWEAKS_CATALOG.filter((t) => {
      if (category !== "all" && t.category !== category) return false;
      if (midSaveOnly && !t.midSave) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        t.keywords.includes(q)
      );
    });
  }, [search, category, midSaveOnly]);

  // --- Rule Submitters ---
  const submitTweak = (id) => {
    const cLabel = clubName || `#${clubId}`;
    const cLabel2 = clubName2 || `#${clubId2}`;

    if (id === "sugar_daddy") {
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "edt", summary: `Sugar Daddy (${sugarType}): ${cLabel}`, command: `"SUGAR_DADDY" "${sugarType}" "${clubId.trim()}" "${sugarAlter}"` }]);
    } else if (id === "boost_club") {
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "edt", summary: `Boost ${cLabel} (Rep ${boostRep})`, command: `"BOOST_TEAM" "${clubId.trim()}" ${parseInt(boostBalance, 10) || 0} ${parseInt(boostRep, 10) || 5000} ${parseInt(boostCap, 10) || 10000}` }]);
    } else if (id === "admin") {
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "edt", summary: `Administration: ${cLabel}`, command: `"START_IN_ADMIN" "${clubId.trim()}"` }]);
    } else if (id === "swap_teams") {
      if (!clubId.trim() || !clubId2.trim()) return alert("Select both clubs.");
      addRules([{ fileType: "edt", summary: `Swap ${cLabel} <-> ${cLabel2}`, command: `"SWAP_TEAMS" "${clubId.trim()}" "${clubId2.trim()}"` }]);
    } else if (id === "retire_number") {
      if (!clubId.trim() || !firstName.trim() || !lastName.trim()) return alert("Select a club and enter first and last name.");
      addRules([{ fileType: "edt", summary: `Retire #${retireNum} at ${cLabel}`, command: `"RETIRED_SQUAD_NUMBER" "${clubId.trim()}" ${parseInt(retireNum, 10) || 10} "${firstName.trim()}" "${lastName.trim()}" "${retireReason}"` }]);
    } else if (id === "eppp") {
      if (!clubId.trim()) return alert("Select an English club.");
      const ident = clubName ? `${clubId.trim()}-${clubName}` : clubId.trim();
      addRules([{ fileType: "edt", summary: `EPPP Cat ${epppCat}: ${cLabel}`, command: `"STARTING_EPPP_CATEGORY" "${ident}" "${epppCat}"` }]);
    } else if (id === "future_transfer") {
      const p = parseIsoParts(date1);
      if (!firstName.trim() || !lastName.trim() || !clubId.trim() || !clubId2.trim() || !p) return alert("Fill in player name, both clubs, and date.");
      const fromV = clubName || clubId.trim();
      const toV = clubName2 || clubId2.trim();
      addRules([{ fileType: "edt", summary: `Transfer ${firstName} ${lastName}: ${fromV} -> ${toV}`, command: `"FUTURE_TRANSFER" "${firstName.trim()}" "${commonName.trim()}" "${lastName.trim()}" "${fromV}" "${toV}" ${p.d} ${p.m} ${p.y} ${parseInt(fee, 10) || 0} ${parseInt(wage, 10) || 0} ${parseInt(years, 10) || 1}` }]);
    } else if (id === "loan") {
      const p1 = parseIsoParts(date1);
      const p2 = parseIsoParts(date2);
      if (!firstName.trim() || !lastName.trim() || !clubId.trim() || !clubId2.trim() || !p1 || !p2) return alert("Fill in player name, both clubs, and dates.");
      const fromV = clubName || clubId.trim();
      const toV = clubName2 || clubId2.trim();
      addRules([{ fileType: "edt", summary: `Loan ${firstName} ${lastName}: ${fromV} -> ${toV}`, command: `"LOAN" "${firstName.trim()}" "${commonName.trim()}" "${lastName.trim()}" "${fromV}" "${toV}" ${p1.d} ${p1.m} ${p1.y} ${p2.d} ${p2.m} ${p2.y}` }]);
    } else if (id === "set_club_player") {
      const pid = parseInt(targetId, 10);
      const cid = parseInt(clubId, 10);
      if (!pid || !cid) return alert("Enter Player Unique ID and select a club.");
      addRules([{ fileType: "ddt", summary: `Assign #${pid} -> ${cLabel}`, command: `"SET_CLUB_PLAYER" ${pid}\t${cid}` }]);
    } else if (id === "intl_pool") {
      const pid = parseInt(targetId, 10);
      const nid = parseInt(nationId, 10);
      if (!pid || !nid) return alert("Enter Player Unique ID and select a nation.");
      const nName = nationsData.find((n) => n.id === String(nid))?.name || `#${nid}`;
      addRules([{ fileType: "ddt", summary: `Intl Pool #${pid} -> ${nName}`, command: `"SET_INTERNATIONAL_PLAYER" ${pid} ${nid}` }]);
    } else if (id === "delete_person") {
      if (!targetId.trim()) return alert("Enter a Person Unique ID.");
      addRules([{ fileType: "edt", summary: `Delete Person #${targetId.trim()}`, command: `"DELETE_PERSON" "${targetId.trim()}"` }]);
    } else if (id === "rename_club") {
      const cid = parseInt(clubId, 10);
      if (!cid) return alert("Select a club first.");
      const batch = [];
      if (longName.trim()) batch.push({ fileType: "lnc", summary: `Club Long (${cLabel} -> ${longName.trim()})`, command: `"CLUB_LONG_NAME_CHANGE"\t${cid}\t"${longName.trim()}"\t""` });
      if (shortName.trim()) batch.push({ fileType: "lnc", summary: `Club Short (${cLabel} -> ${shortName.trim()})`, command: `"CLUB_SHORT_NAME_CHANGE"\t${cid}\t"${shortName.trim()}"\t""` });
      if (code3.trim()) batch.push({ fileType: "lnc", summary: `Club 3-Letter (${cLabel} -> ${code3.trim().toUpperCase()})`, command: `"CLUB_3LETTER_NAME_CHANGE"\t${cid}\t"${code3.trim().toUpperCase().slice(0, 3)}"\t""` });
      if (code6.trim()) batch.push({ fileType: "lnc", summary: `Club 6-Letter (${cLabel} -> ${code6.trim()})`, command: `"CLUB_6LETTER_NAME_CHANGE"\t${cid}\t"${code6.trim().slice(0, 6)}"\t""` });
      if (!batch.length) return alert("Fill in at least one name or code field.");
      addRules(batch);
    } else if (id === "club_colors") {
      const cid = parseInt(clubId, 10);
      if (!cid) return alert("Select a club first.");
      addRules([{ fileType: "lnc", summary: `Club Colors (${cLabel}, Slot ${kitSlot})`, command: `"CLUB_COLOUR_CHANGE"\t${cid}\t${kitSlot}\t${hexToRgb(fgColor)}\t${hexToRgb(bgColor)}\t${hexToRgb(trimColor)}` }]);
    } else if (id === "rename_comp") {
      const idNum = parseInt(targetId, 10);
      if (!idNum) return alert("Enter a Competition Unique ID.");
      const batch = [];
      if (longName.trim()) batch.push({ fileType: "lnc", summary: `Comp #${idNum} -> ${longName.trim()}`, command: `"COMP_LONG_NAME_CHANGE"\t${idNum}\t"${longName.trim()}"\t""` });
      if (shortName.trim()) batch.push({ fileType: "lnc", summary: `Comp Short #${idNum} -> ${shortName.trim()}`, command: `"COMP_SHORT_NAME_CHANGE"\t${idNum}\t"${shortName.trim()}"\t""` });
      if (!batch.length) return alert("Enter a long or short name.");
      addRules(batch);
    } else if (id === "rename_stadium") {
      const idNum = parseInt(targetId, 10);
      if (!idNum || !longName.trim()) return alert("Enter Stadium Unique ID and new name.");
      addRules([{ fileType: "lnc", summary: `Stadium #${idNum} -> ${longName.trim()}`, command: `"STADIUM_NAME_CHANGE"\t${idNum}\t"${longName.trim()}"\t""` }]);
    } else if (id === "rename_person") {
      const idNum = parseInt(targetId, 10);
      if (!idNum || !longName.trim()) return alert("Enter Person Unique ID and new display name.");
      addRules([{ fileType: "lnc", summary: `Person #${idNum} -> ${longName.trim()}`, command: `"CHANGE_PLAYER_NAME"\t${idNum}\t"${longName.trim()}"\t""` }]);
    } else if (id === "real_nt") {
      const nid = parseInt(nationId, 10);
      const nName = nationsData.find((n) => n.id === String(nid))?.name || `#${nid}`;
      addRules([{ fileType: "lnc", summary: `${nName}: ${ntFlag === "0" ? "Real Players" : "Fake Squad"}`, command: `"FAKE_NATIONAL_TEAM"\t${nid}\t${ntFlag}` }]);
    } else if (id === "embargo") {
      if (!clubId.trim()) return alert("Select a club first.");
      const cmd =
        embargoKind === "TRANSFER_EMBARGO_AGE_RESTRICTION"
          ? `"TRANSFER_EMBARGO_AGE_RESTRICTION" "${clubId.trim()}" "${toSlashDate(date1)}" "${toSlashDate(date2)}" ${parseInt(embargoAge, 10) || 21}`
          : `"TRANSFER_EMBARGO" "${clubId.trim()}" "${toSlashDate(date1)}" "${toSlashDate(date2)}" "01/01/1900"`;
      addRules([{ fileType: "edt", summary: `Embargo: ${cLabel}`, command: cmd }]);
    } else if (id === "closed_doors") {
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "edt", summary: `Closed Doors (${bcdScope}): ${cLabel}`, command: `"PLAY_BEHIND_CLOSED_DOORS" "${clubId.trim()}" "${bcdScope}" "${toSlashDate(date1)}" "${toSlashDate(date2)}"` }]);
    } else if (id === "player_ban") {
      if (!targetId.trim() || !clubId.trim()) return alert("Enter Player Unique ID and select a club.");
      addRules([{ fileType: "edt", summary: `Ban (${banType}): #${targetId.trim()}`, command: `"BAN" "${banType}" "" "${targetId.trim()}" "" "${clubId.trim()}" "${toSlashDate(date2)}"` }]);
    } else if (id === "cannot_fly") {
      if (!targetId.trim()) return alert("Enter Player Unique ID or exact name.");
      addRules([{ fileType: "edt", summary: `Cannot Fly: ${targetId.trim()}`, command: `"CANNOT_FLY" "${targetId.trim()}"` }]);
    } else if (id === "adjectives") {
      const words = parseBulkList(bulkText).map((w) => w.toLowerCase().replace(/"/g, ""));
      if (!words.length) return alert("Enter at least one adjective.");
      addRules(words.map((w) => ({ fileType: "edt", summary: `${adjType === "POSITIVE_ADJECTIVES" ? "Pos" : "Neg"}: "${w}"`, command: `"${adjType}" "${w}"` })));
      setBulkText("");
    } else if (id === "blocked_name") {
      const names = parseBulkList(bulkText).map((w) => w.replace(/"/g, ""));
      if (!names.length) return alert("Enter at least one name.");
      addRules(names.map((n) => ({ fileType: "lnc", summary: `Block Name: "${n}"`, command: `"BLOCKED_NAME"\t"${n}"` })));
      setBulkText("");
    }
  };

  // --- Unified Export ---
  const edtRules = rules.filter((r) => r.fileType === "edt");
  const ddtRules = rules.filter((r) => r.fileType === "ddt");
  const lncRules = rules.filter((r) => r.fileType === "lnc");

  const edtContent = edtRules.length ? `# FM27 Console Creator - Save Tweaker (.edt)\r\n${edtRules.map((r) => r.command).join("\r\n")}` : "";
  const ddtContent = ddtRules.length ? `# FM27 Console Creator - Save Tweaker (.ddt)\r\n${ddtRules.map((r) => r.command).join("\r\n")}` : "";
  const lncContent = lncRules.length ? `# FM27 Console Creator - Save Tweaker (.lnc)\r\n${lncRules.map((r) => r.command).join("\r\n")}` : "";

  const previewText = (() => {
    if (!rules.length) return "# Select any tweak on the left to build your Mod Pack";
    return [edtContent, ddtContent, lncContent].filter(Boolean).join("\r\n\r\n");
  })();

  const copyAll = async () => {
    if (!rules.length) return;
    await navigator.clipboard.writeText(previewText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const downloadSingle = (content, ext) => {
    if (!content) return;
    const safe = (fileName || "fm27_tweaks").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safe}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadZip = async () => {
    if (!rules.length) return;
    setZipLoading(true);
    try {
      const zip = new JSZip();
      const safe = (fileName || "fm27_tweaks").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
      const edtFiles = edtContent ? [`${safe}.edt`] : [];
      const ddtFiles = ddtContent ? [`${safe}.ddt`] : [];
      const lncFiles = lncContent ? [`${safe}.lnc`] : [];

      if (edtContent) zip.file(`${safe}.edt`, edtContent);
      if (ddtContent) zip.file(`${safe}.ddt`, ddtContent);
      if (lncContent) zip.file(`${safe}.lnc`, lncContent);

      zip.file("Install_Files.bat", buildDbInstallBat({ edtFiles, ddtFiles, lncFiles }));
      zip.file("Uninstall_Files.bat", buildDbUninstallBat({ edtFiles, ddtFiles, lncFiles }));
      zip.file(
        "ReadMe.txt",
        [
          "FM27 CONSOLE CREATOR - SAVE TWEAKER MOD PACK",
          "",
          "AUTOMATIC INSTALL:",
          "1. Close Football Manager 27 Console.",
          "2. Extract this ZIP and double-click Install_Files.bat.",
          "3. Start a new career (or restart FM27 Console for .lnc mid-save changes).",
          "",
          "UNINSTALL:",
          "Close FM27 Console and double-click Uninstall_Files.bat."
        ].join("\r\n")
      );

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `FM27_${safe}.zip`;
      a.click();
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
      const ext = file.name.split(".").pop()?.toLowerCase();
      const fileType = ext === "ddt" || ext === "lnc" ? ext : "edt";
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
      if (!lines.length) {
        setImportStatus("No commands found in that file.");
      } else {
        addRules(
          lines.map((line) => ({
            fileType,
            summary: line.match(/^"([^"]+)"/)?.[1] || "Imported Rule",
            command: line
          }))
        );
        setImportStatus(`Imported ${lines.length} rule${lines.length === 1 ? "" : "s"}.`);
      }
      setTimeout(() => setImportStatus(""), 3000);
    } catch (err) {
      setImportStatus(`Import failed: ${err.message}`);
      setTimeout(() => setImportStatus(""), 3000);
    }
  };

  const renderClubLookup = (label = "Club") => (
    <IdLookupField
      label={label}
      value={clubId}
      onChange={(e) => {
        setClubId(e.target.value);
        if (!e.target.value) setClubName("");
      }}
      onSelectClub={(c) => setClubName(c.name)}
      placeholder="Search club or enter ID"
      name="clubLookup1"
    />
  );

  const renderClubLookup2 = (label = "Second Club") => (
    <IdLookupField
      label={label}
      value={clubId2}
      onChange={(e) => {
        setClubId2(e.target.value);
        if (!e.target.value) setClubName2("");
      }}
      onSelectClub={(c) => setClubName2(c.name)}
      placeholder="Search club or enter ID"
      name="clubLookup2"
    />
  );

  const renderTweakForm = (id) => {
    switch (id) {
      case "sugar_daddy":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Owner Tier</label>
                <select value={sugarType} onChange={(e) => setSugarType(e.target.value)} className={inputClass}>
                  <option value="FRONT_END">Front-End (Huge Budgets)</option>
                  <option value="BACK_END">Back-End (Dominate Division)</option>
                  <option value="UNDERWRITER">Underwriter (Covers Losses)</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Starting Cash Boost</label>
                <select value={sugarAlter} onChange={(e) => setSugarAlter(e.target.value)} className={inputClass}>
                  <option value="1">Yes (Immediate Boost)</option>
                  <option value="0">No (Ongoing Only)</option>
                </select>
              </div>
            </div>
          </div>
        );

      case "boost_club":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Balance (GBP)</label>
                <input type="number" value={boostBalance} onChange={(e) => setBoostBalance(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Rep (1-10000)</label>
                <input type="number" min="1" max="10000" value={boostRep} onChange={(e) => setBoostRep(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Stadium Cap</label>
                <input type="number" value={boostCap} onChange={(e) => setBoostCap(e.target.value)} className={inputClass} />
              </div>
            </div>
          </div>
        );

      case "admin":
        return renderClubLookup("Club");

      case "swap_teams":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            {renderClubLookup("Club 1")}
            {renderClubLookup2("Club 2")}
          </div>
        );

      case "retire_number":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelClass}>Shirt #</label>
                <input type="number" min="1" max="99" value={retireNum} onChange={(e) => setRetireNum(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>First Name</label>
                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Johan" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Last Name</label>
                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Cruijff" className={inputClass} />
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
          </div>
        );

      case "eppp":
        return (
          <div className="grid sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">{renderClubLookup("English Club")}</div>
            <div>
              <label className={labelClass}>Category</label>
              <select value={epppCat} onChange={(e) => setEpppCat(e.target.value)} className={inputClass}>
                <option value="1">Category 1 (Highest)</option>
                <option value="2">Category 2</option>
                <option value="3">Category 3</option>
                <option value="4">Category 4</option>
              </select>
            </div>
          </div>
        );

      case "future_transfer":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Common Name</label><input type="text" value={commonName} onChange={(e) => setCommonName(e.target.value)} placeholder="Optional" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {renderClubLookup("Selling Club")}
              {renderClubLookup2("Destination Club")}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><label className={labelClass}>Date</label><input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Fee (GBP)</label><input type="number" min="0" value={fee} onChange={(e) => setFee(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Wage/wk</label><input type="number" min="0" value={wage} onChange={(e) => setWage(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Years</label><input type="number" min="1" max="10" value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "loan":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Common Name</label><input type="text" value={commonName} onChange={(e) => setCommonName(e.target.value)} placeholder="Optional" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {renderClubLookup("Parent Club")}
              {renderClubLookup2("Loan Club")}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className={labelClass}>Start Date</label><input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>End Date</label><input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "set_club_player":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className={labelClass}>Player Unique ID</label><input type="number" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} /></div>
            {renderClubLookup("Destination Club")}
          </div>
        );

      case "intl_pool":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className={labelClass}>Player Unique ID</label><input type="number" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} /></div>
            <div>
              <label className={labelClass}>National Team</label>
              <select value={nationId} onChange={(e) => setNationId(e.target.value)} className={inputClass}>
                {nationsData.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </div>
          </div>
        );

      case "delete_person":
      case "cannot_fly":
        return (
          <div>
            <label className={labelClass}>Person Unique ID</label>
            <input type="text" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="e.g., 2000092161" className={inputClass} />
          </div>
        );

      case "rename_club":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className={labelClass}>Long Name</label><input type="text" value={longName} onChange={(e) => setLongName(e.target.value)} placeholder="Official name" className={inputClass} /></div>
              <div><label className={labelClass}>Short Name</label><input type="text" value={shortName} onChange={(e) => setShortName(e.target.value)} placeholder="Table name" className={inputClass} /></div>
              <div><label className={labelClass}>3-Letter Code</label><input type="text" maxLength={3} value={code3} onChange={(e) => setCode3(e.target.value.toUpperCase())} placeholder="e.g., AJX" className={`${inputClass} uppercase font-mono`} /></div>
              <div><label className={labelClass}>6-Letter Code</label><input type="text" maxLength={6} value={code6} onChange={(e) => setCode6(e.target.value)} placeholder="e.g., AJAX" className={`${inputClass} font-mono`} /></div>
            </div>
          </div>
        );

      case "club_colors":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-3 gap-3 items-end">
              <div className="sm:col-span-2">{renderClubLookup("Club")}</div>
              <div>
                <label className={labelClass}>Slot</label>
                <select value={kitSlot} onChange={(e) => setKitSlot(e.target.value)} className={inputClass}>
                  <option value="0">Titlebar / Icon</option>
                  <option value="1">Home Kit</option>
                  <option value="2">Away Kit</option>
                  <option value="3">Third Kit</option>
                </select>
              </div>
            </div>
            <div className="rounded-xl px-4 py-2.5 flex items-center justify-between border-2" style={{ backgroundColor: bgColor, color: fgColor, borderColor: trimColor }}>
              <span className="font-bold text-xs">{clubName || "Color Preview"}</span>
              <span className="text-[10px] font-mono opacity-80">Slot {kitSlot}</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <ColorField label="Foreground" value={fgColor} onChange={setFgColor} />
              <ColorField label="Background" value={bgColor} onChange={setBgColor} />
              <ColorField label="Trim" value={trimColor} onChange={setTrimColor} />
            </div>
          </div>
        );

      case "rename_comp":
        return (
          <div className="grid sm:grid-cols-3 gap-3">
            <div><label className={labelClass}>Competition ID</label><input type="number" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="e.g., 1301394" className={inputClass} /></div>
            <div><label className={labelClass}>Long Name</label><input type="text" value={longName} onChange={(e) => setLongName(e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Short Name</label><input type="text" value={shortName} onChange={(e) => setShortName(e.target.value)} className={inputClass} /></div>
          </div>
        );

      case "rename_stadium":
      case "rename_person":
        return (
          <div className="grid sm:grid-cols-3 gap-3">
            <div><label className={labelClass}>Unique ID</label><input type="number" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="Unique ID" className={inputClass} /></div>
            <div className="sm:col-span-2"><label className={labelClass}>New Display Name</label><input type="text" value={longName} onChange={(e) => setLongName(e.target.value)} className={inputClass} /></div>
          </div>
        );

      case "real_nt":
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => addRules([{ fileType: "lnc", summary: "Germany: Real Players", command: `"FAKE_NATIONAL_TEAM"\t771\t0` }])} className="px-3 py-1.5 rounded-lg text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200">+ Unlock Germany (771)</button>
              <button type="button" onClick={() => addRules([{ fileType: "lnc", summary: "Japan: Real Players", command: `"FAKE_NATIONAL_TEAM"\t116\t0` }])} className="px-3 py-1.5 rounded-lg text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200">+ Unlock Japan (116)</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Nation</label>
                <select value={nationId} onChange={(e) => setNationId(e.target.value)} className={inputClass}>
                  {nationsData.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Mode</label>
                <select value={ntFlag} onChange={(e) => setNtFlag(e.target.value)} className={inputClass}>
                  <option value="0">0 - Real Players</option>
                  <option value="1">1 - Fake Greyed-Out</option>
                </select>
              </div>
            </div>
          </div>
        );

      case "embargo":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Type</label>
                <select value={embargoKind} onChange={(e) => setEmbargoKind(e.target.value)} className={inputClass}>
                  <option value="TRANSFER_EMBARGO">Full Embargo</option>
                  <option value="TRANSFER_EMBARGO_AGE_RESTRICTION">Age Restricted</option>
                </select>
              </div>
              <div><label className={labelClass}>Start Date</label><input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>End Date</label><input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className={inputClass} /></div>
            </div>
            {embargoKind === "TRANSFER_EMBARGO_AGE_RESTRICTION" && (
              <div><label className={labelClass}>Max Signing Age</label><input type="number" min="15" max="35" value={embargoAge} onChange={(e) => setEmbargoAge(e.target.value)} className={inputClass} /></div>
            )}
          </div>
        );

      case "closed_doors":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Scope</label>
                <select value={bcdScope} onChange={(e) => setBcdScope(e.target.value)} className={inputClass}>
                  <option value="HOME">Home</option>
                  <option value="LEAGUE">League</option>
                  <option value="DOMESTIC">Domestic</option>
                  <option value="GLOBAL">Global</option>
                </select>
              </div>
              <div><label className={labelClass}>Start Date</label><input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>End Date</label><input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "player_ban":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Ban Type</label>
                <select value={banType} onChange={(e) => setBanType(e.target.value)} className={inputClass}>
                  <option value="DONT_REGISTER">Don't Register</option>
                  <option value="DOMESTIC">Domestic</option>
                  <option value="INTERNATIONAL">International</option>
                  <option value="GLOBAL">Global</option>
                </select>
              </div>
              <div><label className={labelClass}>Player Unique ID</label><input type="text" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="e.g., 8153988" className={inputClass} /></div>
              <div><label className={labelClass}>End Date</label><input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className={inputClass} /></div>
            </div>
            {renderClubLookup("Club")}
          </div>
        );

      case "adjectives":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelClass}>Tone</label>
              <select value={adjType} onChange={(e) => setAdjType(e.target.value)} className={inputClass}>
                <option value="POSITIVE_ADJECTIVES">Positive Headlines</option>
                <option value="NEGATIVE_ADJECTIVES">Negative Headlines</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Words (comma or newline separated)</label>
              <textarea rows={2} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder="e.g., clinical, electric, fearless" className={inputClass} />
            </div>
          </div>
        );

      case "blocked_name":
        return (
          <div>
            <label className={labelClass}>Names to Block (comma or newline separated)</label>
            <textarea rows={2} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder="e.g., Ivan, John" className={inputClass} />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Search, Filters & Tweak Catalog */}
      <div className="lg:col-span-7 space-y-4">
        <div className={`${cardClass} space-y-3`}>
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tweaks (e.g., sugar daddy, rename, loan, ban, germany)..."
              className={`${inputClass} pl-9`}
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-xs pointer-events-none">
              <Icon name="magnifying-glass" />
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    category === cat.id
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={midSaveOnly}
                onChange={(e) => setMidSaveOnly(e.target.checked)}
                className="accent-emerald-500"
              />
              Works Mid-Save
            </label>
          </div>
        </div>

        {/* Tweak Accordion List */}
        <div className="space-y-2.5">
          {filteredTweaks.length === 0 ? (
            <div className={`${cardClass} text-center text-xs text-zinc-500 py-8`}>
              No tweaks match "{search}". Try clearing your search or filters.
            </div>
          ) : (
            filteredTweaks.map((tweak) => {
              const isOpen = openId === tweak.id;
              return (
                <div
                  key={tweak.id}
                  className={`bg-zinc-900/70 border rounded-2xl transition-colors ${
                    isOpen ? "border-emerald-500/40" : "border-zinc-800/90 hover:border-zinc-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : tweak.id)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">{tweak.title}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            tweak.midSave
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {tweak.midSave ? "Mid-Save Safe" : "New Save"}
                        </span>
                        {tweak.experimental && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            Test
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">{tweak.desc}</p>
                    </div>
                    <Icon
                      name="chevron-down"
                      className={`text-xs text-zinc-500 shrink-0 transition-transform ${isOpen ? "rotate-180 text-emerald-400" : ""}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-3 border-t border-zinc-800/80 space-y-3">
                      {renderTweakForm(tweak.id)}
                      <button
                        type="button"
                        onClick={() => submitTweak(tweak.id)}
                        className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <Icon name="plus" /> Add to Mod Pack (.{tweak.fileType.toUpperCase()})
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Unified Mod Pack Queue & Export */}
      <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Mod Pack Queue ({rules.length})
              </h3>
              <InfoTooltip text="Mix as many tweaks as you want. Everything exports into one ZIP with a single Install_Files.bat that puts .edt, .ddt, and .lnc files in the right FM27 Console folders." />
            </div>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept=".edt,.ddt,.lnc,.txt" onChange={handleImport} className="hidden" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <Icon name="file-import" /> Import
              </button>
              {rules.length > 0 && (
                <button type="button" onClick={clearRules} className="text-xs px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400">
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
              No tweaks added yet. Pick one on the left or import an existing `.edt`, `.ddt`, or `.lnc` file.
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {rules.map((rule) => (
                <div key={rule.id} className="flex items-start justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold uppercase ${
                          rule.fileType === "lnc"
                            ? "bg-purple-500/15 text-purple-400"
                            : rule.fileType === "ddt"
                            ? "bg-sky-500/15 text-sky-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        .{rule.fileType}
                      </span>
                      <span className="text-xs font-medium text-zinc-100 truncate">{rule.summary}</span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 truncate mt-1">{rule.command}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    title="Remove rule"
                    className="w-7 h-7 rounded-lg bg-zinc-900 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 flex items-center justify-center text-xs shrink-0"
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
              className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5 disabled:opacity-40"
            >
              <Icon name={copied ? "check" : "copy"} className={copied ? "text-emerald-400" : ""} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs font-mono text-emerald-300/90 whitespace-pre-wrap break-all max-h-40 overflow-y-auto">
            {previewText}
          </pre>

          <div>
            <label className={labelClass}>Mod Pack Name</label>
            <input type="text" value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="fm27_tweaks" className={inputClass} />
          </div>

          <button
            type="button"
            onClick={downloadZip}
            disabled={!rules.length || zipLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            {zipLoading ? "Packaging..." : <><Icon name="download" /> Download Mod Pack (.ZIP + .bat)</>}
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => downloadSingle(edtContent, "edt")} disabled={!edtRules.length} className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2 px-2 rounded-xl text-xs font-medium disabled:opacity-40">
              .EDT ({edtRules.length})
            </button>
            <button type="button" onClick={() => downloadSingle(ddtContent, "ddt")} disabled={!ddtRules.length} className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2 px-2 rounded-xl text-xs font-medium disabled:opacity-40">
              .DDT ({ddtRules.length})
            </button>
            <button type="button" onClick={() => downloadSingle(lncContent, "lnc")} disabled={!lncRules.length} className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2 px-2 rounded-xl text-xs font-medium disabled:opacity-40">
              .LNC ({lncRules.length})
            </button>
          </div>
        </div>

        <div className={`${cardClass} space-y-1.5 text-xs text-zinc-400`}>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Install Paths</h4>
          <p><span className="text-emerald-400 font-mono">.edt</span> &rarr; <code className="text-zinc-300">{FM_DB_PATH}\edt\permanent</code></p>
          <p><span className="text-sky-400 font-mono">.ddt</span> &rarr; <code className="text-zinc-300">{FM_DB_PATH}\ddt</code></p>
          <p><span className="text-purple-400 font-mono">.lnc</span> &rarr; <code className="text-zinc-300">{FM_DB_PATH}\lnc\all</code></p>
        </div>
      </div>
    </div>
  );
}