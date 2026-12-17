import { useState, useRef, useMemo } from "react";
import JSZip from "jszip";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { nationsData } from "../data/nations.js";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";
import { buildDbInstallBat, buildDbUninstallBat } from "../utils/installBat.js";

const toSlashDate = (iso) => (iso && iso.includes("-") ? iso.split("-").reverse().join("/") : "");

const parseBulkList = (raw) =>
  raw
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "clubs", label: "Clubs & Stadiums" },
  { id: "squads", label: "Squads & Players" },
  { id: "names", label: "Names & Teams" },
  { id: "rules", label: "Bans & Rules" }
];

const PLAYING_TIME_OPTIONS = [
  "STAR_PLAYER",
  "IMPORTANT_PLAYER",
  "REGULAR_STARTER",
  "SQUAD_PLAYER",
  "IMPACT_SUBSTITUTE",
  "FRINGE_PLAYER",
  "EMERGENCY_BACKUP",
  "BREAKTHROUGH_PROSPECT",
  "FUTURE_PROSPECT",
  "YOUNGSTER",
  "B_CLUB_REGULAR",
  "FIRST_CHOICE_KEEPER",
  "ALL_CUPS_KEEPER",
  "DOMESTIC_CUP_KEEPER",
  "CONTINENTAL_CUP_KEEPER",
  "BACKUP_KEEPER",
  "EMERGENCY_BACKUP_KEEPER",
  "SURPLUS_TO_REQUIREMENT"
];

const UNHAPPINESS_REASONS = [
  "Forced Out Wage",
  "Dislike Teammate",
  "Dislike Manager",
  "Sale Of Player",
  "Offer Contract Termination",
  "Too Many Rivals",
  "Poor Dressing Room Atmosphere",
  "Club Underachieving",
  "Settle In Area",
  "Settle In Country",
  "Homesick",
  "Stripped Of Captaincy",
  "Asking Price Too High",
  "Played Weak Position",
  "Placed In Reserves",
  "Go On Loan",
  "Improved Contract",
  "Bigger Club",
  "First Team Football",
  "New Challenge",
  "Forced Out",
  "Transfer Listed",
  "Loan Listed"
];

const TWEAKS_CATALOG = [
  // Clubs & Stadiums
  { id: "sugar_daddy", title: "Sugar Daddy Owner", desc: "Give a club a wealthy owner (Front-End, Back-End, or Underwriter).", category: "clubs", fileType: "edt", midSave: false, keywords: "money rich owner takeover budget" },
  { id: "admin", title: "Start in Administration", desc: "Place a club into financial administration on day one.", category: "clubs", fileType: "edt", midSave: false, keywords: "bankrupt debt insolvent takeover" },
  { id: "swap_teams", title: "Swap Teams Between Divisions", desc: "Swap the starting leagues of two clubs at save creation.", category: "clubs", fileType: "edt", midSave: false, keywords: "league division move club" },
  { id: "randomise_team", title: "Randomise Squad", desc: "Replace a club's starting players with randomly generated ones.", category: "clubs", fileType: "edt", midSave: false, keywords: "random squad players fake generate" },
  { id: "expected_position", title: "Expected League Position", desc: "Override a club's expected league finish in the database summary.", category: "clubs", fileType: "ddt", midSave: false, keywords: "prediction table position finish" },
  { id: "stadium_move", title: "Schedule Stadium Move", desc: "Schedule a permanent move to a new stadium with capacity bounds (max 99,000).", category: "clubs", fileType: "edt", midSave: false, keywords: "ground arena capacity move" },
  { id: "ground_share", title: "Ground Share Stadium", desc: "Configure a club to ground-share another stadium until a target date.", category: "clubs", fileType: "edt", midSave: false, keywords: "stadium share ground venue" },
  { id: "training_stadium", title: "Training Ground & Facilities", desc: "Change a club's training ground and set training/youth facility ratings (1-20).", category: "clubs", fileType: "edt", midSave: false, keywords: "training youth facilities upgrade" },
  { id: "likely_friendly", title: "Likely Pre-Season Friendly", desc: "Increase the probability of a pre-season friendly between two clubs.", category: "clubs", fileType: "edt", midSave: false, keywords: "friendly pre-season match" },
  { id: "retire_number", title: "Retire Squad Number", desc: "Permanently lock a shirt number at a club in honor of a player.", category: "clubs", fileType: "edt", midSave: false, keywords: "shirt kit jersey legend heritage" },
  { id: "famous_number", title: "Famous Squad Number", desc: "Mark a shirt number as iconic at a club without locking it.", category: "clubs", fileType: "edt", midSave: false, keywords: "shirt kit jersey iconic famous heritage" },
  { id: "eppp", title: "EPPP Academy Category (England)", desc: "Set an English club's starting youth academy category (1 to 4).", category: "clubs", fileType: "edt", midSave: false, keywords: "youth academy england" },

  // Squads & Players
  { id: "set_club_player", title: "Assign Player to Club", desc: "Move any player (by Unique ID) directly into a club's squad at save start.", category: "squads", fileType: "ddt", midSave: false, keywords: "transfer move sign player squad" },
  { id: "set_intl_player", title: "Force International Call-Up", desc: "Force an eligible player into their national team's active international pool.", category: "squads", fileType: "ddt", midSave: false, keywords: "national team callup international" },
  { id: "playing_time", title: "Set Playing Time Promise", desc: "Override a player's agreed starting playing time at their club.", category: "squads", fileType: "edt", midSave: false, keywords: "squad status star player contract promise" },
  { id: "player_unhappiness", title: "Starting Player Unhappiness", desc: "Set an initial unhappiness reason and severity for a player.", category: "squads", fileType: "edt", midSave: false, keywords: "unhappy morale transfer listed wont play" },
  { id: "delete_person", title: "Delete Player / Staff", desc: "Remove a person from the database by Unique ID at save creation.", category: "squads", fileType: "edt", midSave: false, keywords: "remove delete retire person player" },

  // Names & Teams (Mid-Save Safe)
  { id: "rename_club", title: "Rename Club", desc: "Change a club's long, short, continental, international, or scoreboard codes.", category: "names", fileType: "lnc", midSave: true, keywords: "rebrand name scoreboard code" },
  { id: "rename_comp", title: "Rename Competition", desc: "Override a league or cup's display names by Competition Unique ID.", category: "names", fileType: "lnc", midSave: true, keywords: "league cup tournament rebrand" },
  { id: "rename_stadium", title: "Rename Stadium", desc: "Change a stadium's name using its Stadium Unique ID.", category: "names", fileType: "lnc", midSave: true, keywords: "ground arena sponsor" },
  { id: "rename_person", title: "Rename Player / Staff", desc: "Override a person's first, common, and last name by Unique ID.", category: "names", fileType: "lnc", midSave: true, keywords: "regen nickname rename" },
  { id: "real_nt", title: "Real National Teams (Germany / Japan)", desc: "Switch national teams between real players and fake squads (Men, Women, or Both).", category: "names", fileType: "lnc", midSave: true, keywords: "germany japan fake national team" },
  { id: "disable_pics", title: "Toggle Nation Player Portraits", desc: "Enable (0) or disable (1) licensed player portraits for a nation.", category: "names", fileType: "lnc", midSave: true, keywords: "face portrait picture nation" },

  // Bans & Rules
  { id: "embargo", title: "Transfer Embargo", desc: "Block a club's signings (Full, FFP, Age-Restricted, or Free-Agent-Only).", category: "rules", fileType: "edt", midSave: false, keywords: "ban transfer window restrict free agent attached ffp" },
  { id: "closed_doors", title: "Play Behind Closed Doors", desc: "Force matches behind closed doors by date window or match count.", category: "rules", fileType: "edt", midSave: false, keywords: "stadium ban empty fans spectators" },
  { id: "player_ban", title: "Player Date Ban", desc: "Apply a global, international, or registration ban to a player until a date.", category: "rules", fileType: "edt", midSave: false, keywords: "suspend ban player register" },
  { id: "match_ban", title: "Player Match Suspension", desc: "Suspend a player for a set number of matches in a competition.", category: "rules", fileType: "edt", midSave: false, keywords: "suspend ban matches red card" },
  { id: "no_takeover", title: "Block Takeover Type (Nation)", desc: "Prevent specific takeover types (Rich Individual, Consortium, PLC, etc.) in a nation.", category: "rules", fileType: "edt", midSave: false, keywords: "takeover owner block nation" },
  { id: "adjectives", title: "Headline Adjectives", desc: "Add custom positive or negative words to English news headlines.", category: "rules", fileType: "edt", midSave: false, keywords: "media news text immersion" },
  { id: "blocked_name", title: "Block Newgen Name", desc: "Prevent a specific First + Last name combination from generating for newgens.", category: "rules", fileType: "lnc", midSave: true, keywords: "filter regen name immersion" }
];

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

  // Shared club / entity states
  const [clubId, setClubId] = useState("");
  const [clubName, setClubName] = useState("");
  const [clubId2, setClubId2] = useState("");
  const [clubName2, setClubName2] = useState("");
  const [targetId, setTargetId] = useState("");
  const [targetName, setTargetName] = useState("");
  const [compId, setCompId] = useState("");
  const [stadiumId1, setStadiumId1] = useState("");
  const [stadiumId2, setStadiumId2] = useState("");
  const [nationId, setNationId] = useState("771");

  // Club & Stadium tweak states
  const [sugarType, setSugarType] = useState("FRONT_END");
  const [sugarAlter, setSugarAlter] = useState("1");
  const [expectedPos, setExpectedPos] = useState("1");
  const [stadCap, setStadCap] = useState("50000");
  const [stadSeated, setStadSeated] = useState("50000");
  const [stadMin, setStadMin] = useState("45000");
  const [stadMax, setStadMax] = useState("60000");
  const [trainFac, setTrainFac] = useState("18");
  const [youthFac, setYouthFac] = useState("18");
  const [friendlyPerc, setFriendlyPerc] = useState("80");
  const [retireNum, setRetireNum] = useState("14");
  const [retireReason, setRetireReason] = useState("LEGEND");
  const [epppCat, setEpppCat] = useState("1");

  // Person & Player states
  const [firstName, setFirstName] = useState("");
  const [commonName, setCommonName] = useState("");
  const [lastName, setLastName] = useState("");
  const [playingTime, setPlayingTime] = useState("STAR_PLAYER");
  const [unhappyReason, setUnhappyReason] = useState("New Challenge");
  const [unhappySeverity, setUnhappySeverity] = useState("Public");
  const [unhappyOption, setUnhappyOption] = useState("1");

  // Names & Licensing states
  const [longName, setLongName] = useState("");
  const [shortName, setShortName] = useState("");
  const [continentalName, setContinentalName] = useState("");
  const [internationalName, setInternationalName] = useState("");
  const [code3, setCode3] = useState("");
  const [code6, setCode6] = useState("");
  const [ntFlag, setNtFlag] = useState("0");
  const [ntGender, setNtGender] = useState("");
  const [picsFlag, setPicsFlag] = useState("0");

  // Bans & Rules states
  const [date1, setDate1] = useState("2026-07-01");
  const [date2, setDate2] = useState("2027-07-01");
  const [embargoKind, setEmbargoKind] = useState("TRANSFER_EMBARGO");
  const [embargoAge, setEmbargoAge] = useState("21");
  const [closedDoorsCount, setClosedDoorsCount] = useState("0");
  const [closedDoorsVenue, setClosedDoorsVenue] = useState("HOME");
  const [closedDoorsBanType, setClosedDoorsBanType] = useState("DOMESTIC");
  const [banType, setBanType] = useState("GLOBAL");
  const [matchBanType, setMatchBanType] = useState("DOMESTIC");
  const [matchBanCount, setMatchBanCount] = useState("3");
  const [noTakeoverKind, setNoTakeoverKind] = useState("NO_RICH_INDIVIDUAL_TAKEOVER");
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

  const fillNameFromPlayer = (p) => {
    setTargetName(p.name || "");
    const parts = String(p.name || "").trim().split(/\s+/);
    if (parts.length >= 2) {
      setFirstName(parts[0]);
      setLastName(parts.slice(1).join(" "));
    } else if (parts.length === 1) {
      setFirstName(parts[0]);
      setLastName("");
    }
  };

  // --- Rule Submitters ---
  const submitTweak = (id) => {
    const cLabel = clubName || `#${clubId}`;
    const cLabel2 = clubName2 || `#${clubId2}`;
    const nName = nationsData.find((n) => n.id === String(nationId))?.name || `#${nationId}`;

    if (id === "sugar_daddy") {
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "edt", summary: `Sugar Daddy (${sugarType}): ${cLabel}`, command: `"SUGAR_DADDY" "${sugarType}" "${clubId.trim()}" "${sugarAlter}"` }]);
    } else if (id === "admin") {
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "edt", summary: `Administration: ${cLabel}`, command: `"START_IN_ADMIN" "${clubId.trim()}"` }]);
    } else if (id === "randomise_team") {
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "edt", summary: `Randomise Squad: ${cLabel}`, command: `"RANDOMISE_TEAM" "${clubId.trim()}"` }]);
    } else if (id === "swap_teams") {
      if (!clubId.trim() || !clubId2.trim()) return alert("Select both clubs.");
      addRules([{ fileType: "edt", summary: `Swap ${cLabel} <-> ${cLabel2}`, command: `"SWAP_TEAMS" "${clubId.trim()}" "${clubId2.trim()}"` }]);
    } else if (id === "expected_position") {
      const pos = Math.max(1, Math.min(127, parseInt(expectedPos, 10) || 1));
      if (!clubId.trim()) return alert("Select a club first.");
      addRules([{ fileType: "ddt", summary: `Expected Pos #${pos}: ${cLabel}`, command: `"DB_SUMMARY_EXPECTED_POSITION" "${clubId.trim()}" "${pos}"` }]);
    } else if (id === "stadium_move") {
      if (!clubId.trim() || !stadiumId1.trim() || !stadiumId2.trim()) return alert("Select club, current stadium, and new stadium.");
      const cap = Math.min(99000, parseInt(stadCap, 10) || 30000);
      const seated = Math.min(99000, parseInt(stadSeated, 10) || cap);
      const minC = parseInt(stadMin, 10) || cap;
      const maxC = parseInt(stadMax, 10) || cap;
      addRules([{ fileType: "edt", summary: `Stadium Move: ${cLabel} -> #${stadiumId2}`, command: `"STADIUM_MOVE" "${clubId.trim()}" "${stadiumId1.trim()}" "${stadiumId2.trim()}" "${toSlashDate(date1)}" "${cap}" "${seated}" "${minC}" "${maxC}"` }]);
    } else if (id === "ground_share") {
      if (!clubId.trim() || !stadiumId1.trim()) return alert("Select a club and stadium.");
      const cap = parseInt(stadCap, 10) || 30000;
      const seated = parseInt(stadSeated, 10) || cap;
      addRules([{ fileType: "edt", summary: `Ground Share: ${cLabel} @ #${stadiumId1}`, command: `"GROUND_SHARE" "${clubId.trim()}" "${stadiumId1.trim()}" "${toSlashDate(date2)}" "${cap}" "${seated}"` }]);
    } else if (id === "training_stadium") {
      if (!clubId.trim() || !stadiumId2.trim()) return alert("Select a club and new training stadium.");
      const tf = Math.max(1, Math.min(20, parseInt(trainFac, 10) || 15));
      const yf = Math.max(1, Math.min(20, parseInt(youthFac, 10) || 15));
      addRules([{ fileType: "edt", summary: `Training Ground (${tf}/${yf}): ${cLabel}`, command: `"TRAINING_STADIUM_CHANGE" "${clubId.trim()}" "${stadiumId1.trim()}" "${stadiumId2.trim()}" "${toSlashDate(date1)}" "${tf}" "${yf}"` }]);
    } else if (id === "likely_friendly") {
      if (!clubId.trim() || !clubId2.trim()) return alert("Select both clubs.");
      const pct = Math.max(1, Math.min(100, parseInt(friendlyPerc, 10) || 80));
      addRules([{ fileType: "edt", summary: `Friendly (${pct}%): ${cLabel} vs ${cLabel2}`, command: `"LIKELY_PRE_SEASON_FRIENDLY" "${clubId.trim()}" "${clubId2.trim()}" "${pct}"` }]);
    } else if (id === "retire_number") {
      if (!clubId.trim() || !firstName.trim() || !lastName.trim()) return alert("Select a club and enter first and last name.");
      const num = Math.max(1, Math.min(99, parseInt(retireNum, 10) || 10));
      addRules([{ fileType: "edt", summary: `Retire #${num} at ${cLabel}`, command: `"RETIRED_SQUAD_NUMBER" "${clubId.trim()}" "${num}" "${firstName.trim()}" "${lastName.trim()}" "${retireReason}"` }]);
    } else if (id === "famous_number") {
      if (!clubId.trim() || !targetId.trim() || !firstName.trim() || !lastName.trim()) return alert("Select a club, player Unique ID, and first/last name.");
      const num = Math.max(1, Math.min(99, parseInt(retireNum, 10) || 9));
      addRules([{ fileType: "edt", summary: `Famous #${num} at ${cLabel}`, command: `"FAMOUS_SQUAD_NUMBER" "${clubId.trim()}" "${num}" "${targetId.trim()}" "${firstName.trim()}" "${lastName.trim()}"` }]);
    } else if (id === "eppp") {
      if (!clubId.trim()) return alert("Select an English club.");
      const ident = clubName ? `${clubId.trim()}-${clubName}` : clubId.trim();
      addRules([{ fileType: "edt", summary: `EPPP Cat ${epppCat}: ${cLabel}`, command: `"STARTING_EPPP_CATEGORY" "${ident}" "${epppCat}"` }]);
    } else if (id === "set_club_player") {
      if (!targetId.trim() || !clubId.trim()) return alert("Select a player and a destination club.");
      addRules([{ fileType: "ddt", summary: `Move ${targetName || `#${targetId}`} -> ${cLabel}`, command: `"SET_CLUB_PLAYER" "${targetId.trim()}" "${clubId.trim()}" "${targetName || ""}"` }]);
    } else if (id === "set_intl_player") {
      if (!targetId.trim()) return alert("Select a player first.");
      addRules([{ fileType: "ddt", summary: `Intl Pool: ${targetName || `#${targetId}`} (${nName})`, command: `"SET_INTERNATIONAL_PLAYER" "${targetId.trim()}" "${nName}"` }]);
    } else if (id === "playing_time") {
      if (!clubId.trim() || !firstName.trim() || !lastName.trim()) return alert("Select a club and enter player first/last name.");
      addRules([{ fileType: "edt", summary: `Playing Time (${playingTime}): ${firstName} ${lastName}`, command: `"PLAYING_TIME" "${firstName.trim()}" "${commonName.trim()}" "${lastName.trim()}" "${clubId.trim()}" "${playingTime}" "" "" "" ""` }]);
    } else if (id === "player_unhappiness") {
      if (!targetId.trim() || !clubId.trim()) return alert("Select a player and club.");
      addRules([{ fileType: "edt", summary: `Unhappy (${unhappyReason}): ${targetName || `#${targetId}`}`, command: `"STARTING_PLAYER_UNHAPPINESS" "${targetId.trim()}" "${clubId.trim()}" "${unhappyReason}" "${unhappySeverity}" "${parseInt(unhappyOption, 10) || 1}"` }]);
    } else if (id === "delete_person") {
      if (!targetId.trim()) return alert("Select a player or enter a Person Unique ID.");
      addRules([{ fileType: "edt", summary: `Delete Person: ${targetName || `#${targetId}`}`, command: `"DELETE_PERSON" "${targetId.trim()}"` }]);
    } else if (id === "rename_club") {
      const cid = parseInt(clubId, 10);
      if (!cid) return alert("Select a club first.");
      const batch = [];
      if (longName.trim()) batch.push({ fileType: "lnc", summary: `Club Long (${cLabel} -> ${longName.trim()})`, command: `"CLUB_LONG_NAME_CHANGE"\t${cid}\t"${longName.trim()}"\t""` });
      if (shortName.trim()) batch.push({ fileType: "lnc", summary: `Club Short (${cLabel} -> ${shortName.trim()})`, command: `"CLUB_SHORT_NAME_CHANGE"\t${cid}\t"${shortName.trim()}"\t""` });
      if (continentalName.trim()) batch.push({ fileType: "lnc", summary: `Club Continental (${cLabel} -> ${continentalName.trim()})`, command: `"CLUB_CONTINENTAL_NAME_CHANGE"\t${cid}\t"${continentalName.trim()}"\t""` });
      if (internationalName.trim()) batch.push({ fileType: "lnc", summary: `Club International (${cLabel} -> ${internationalName.trim()})`, command: `"CLUB_INTERNATIONAL_NAME_CHANGE"\t${cid}\t"${internationalName.trim()}"\t""` });
      if (code3.trim()) batch.push({ fileType: "lnc", summary: `Club 3-Letter (${cLabel} -> ${code3.trim().toUpperCase()})`, command: `"CLUB_3LETTER_NAME_CHANGE"\t${cid}\t"${code3.trim().toUpperCase().slice(0, 3)}"\t""` });
      if (code6.trim()) batch.push({ fileType: "lnc", summary: `Club 6-Letter (${cLabel} -> ${code6.trim()})`, command: `"CLUB_6LETTER_NAME_CHANGE"\t${cid}\t"${code6.trim().slice(0, 6)}"\t""` });
      if (!batch.length) return alert("Fill in at least one name or code field.");
      addRules(batch);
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
      if (!idNum || (!firstName.trim() && !commonName.trim() && !lastName.trim())) {
        return alert("Enter Person Unique ID and at least one name field.");
      }
      const display = commonName.trim() || `${firstName.trim()} ${lastName.trim()}`.trim();
      addRules([{ fileType: "lnc", summary: `Person #${idNum} -> ${display}`, command: `"CHANGE_PLAYER_NAME"\t${idNum}\t"${firstName.trim()}"\t"${commonName.trim()}"\t"${lastName.trim()}"` }]);
    } else if (id === "real_nt") {
      const nid = parseInt(nationId, 10);
      const genderSuffix = ntGender ? `\t"${ntGender}"` : "";
      const genderLabel = ntGender ? ` (${ntGender})` : "";
      addRules([{ fileType: "lnc", summary: `${nName}${genderLabel}: ${ntFlag === "0" ? "Real Players" : "Fake Squad"}`, command: `"FAKE_NATIONAL_TEAM"\t${nid}\t${ntFlag}${genderSuffix}` }]);
    } else if (id === "disable_pics") {
      const nid = parseInt(nationId, 10);
      addRules([{ fileType: "lnc", summary: `${nName} Portraits: ${picsFlag === "0" ? "Enabled" : "Disabled"}`, command: `"DISABLE_PLAYER_PICS"\t${nid}\t${picsFlag}` }]);
    } else if (id === "embargo") {
      if (!clubId.trim()) return alert("Select a club first.");
      let cmd = `"TRANSFER_EMBARGO" "${clubId.trim()}" "${toSlashDate(date1)}" "${toSlashDate(date2)}" "01/01/1900"`;
      let label = `Embargo: ${cLabel}`;
      if (embargoKind === "FFP_EMBARGO") {
        cmd = `"FFP_EMBARGO" "${clubId.trim()}" "${toSlashDate(date1)}" "${toSlashDate(date2)}"`;
        label = `FFP Embargo: ${cLabel}`;
      } else if (embargoKind === "TRANSFER_EMBARGO_AGE_RESTRICTION") {
        cmd = `"TRANSFER_EMBARGO_AGE_RESTRICTION" "${clubId.trim()}" "${toSlashDate(date1)}" "${toSlashDate(date2)}" "${parseInt(embargoAge, 10) || 21}"`;
        label = `Age Embargo (U${parseInt(embargoAge, 10) || 21}): ${cLabel}`;
      } else if (embargoKind === "ATTACHED_PLAYER_EMBARGO") {
        const clubTarget = clubName || clubId.trim();
        cmd = `"ATTACHED_PLAYER_EMBARGO" "${clubTarget}" "${toSlashDate(date1)}" "${toSlashDate(date2)}"`;
        label = `Free-Agent-Only Embargo: ${cLabel}`;
      }
      addRules([{ fileType: "edt", summary: label, command: cmd }]);
    } else if (id === "closed_doors") {
      if (!clubId.trim()) return alert("Select a club first.");
      const cnt = Math.max(0, Math.min(20, parseInt(closedDoorsCount, 10) || 0));
      addRules([{
        fileType: "edt",
        summary: `Closed Doors (${cnt === 0 ? "Date Range" : `${cnt} matches`}): ${cLabel}`,
        command: `"PLAY_BEHIND_CLOSED_DOORS" "${clubId.trim()}" "${compId.trim()}" "${toSlashDate(date1)}" "${toSlashDate(date2)}" "${cnt}" "${closedDoorsVenue}" "${closedDoorsBanType}"`
      }]);
    } else if (id === "player_ban") {
      if (!clubId.trim() || (!firstName.trim() && !commonName.trim() && !lastName.trim())) return alert("Enter player name and club.");
      addRules([{ fileType: "edt", summary: `Ban (${banType}): ${commonName || `${firstName} ${lastName}`.trim()}`, command: `"BAN" "${banType}" "${firstName.trim()}" "${commonName.trim()}" "${lastName.trim()}" "${clubId.trim()}" "${toSlashDate(date2)}"` }]);
    } else if (id === "match_ban") {
      if (!clubId.trim() || (!firstName.trim() && !commonName.trim() && !lastName.trim())) return alert("Enter player name and club.");
      const cnt = Math.max(1, Math.min(255, parseInt(matchBanCount, 10) || 1));
      addRules([{ fileType: "edt", summary: `Match Ban (${cnt}x ${matchBanType}): ${commonName || `${firstName} ${lastName}`.trim()}`, command: `"MATCH_BAN" "${matchBanType}" "${firstName.trim()}" "${commonName.trim()}" "${lastName.trim()}" "${clubId.trim()}" "${cnt}" "${compId.trim()}"` }]);
    } else if (id === "no_takeover") {
      addRules([{ fileType: "edt", summary: `${noTakeoverKind.replace(/^NO_/, "No ").replace(/_/g, " ")}: ${nName}`, command: `"${noTakeoverKind}" "${nName}"` }]);
    } else if (id === "adjectives") {
      const words = parseBulkList(bulkText)
        .map((w) => w.toLowerCase().replace(/["0-9]/g, "").trim())
        .filter(Boolean);
      if (!words.length) return alert("Enter at least one word (letters only).");
      addRules(words.map((w) => ({ fileType: "edt", summary: `${adjType === "POSITIVE_ADJECTIVES" ? "Pos" : "Neg"}: "${w}"`, command: `"${adjType}" "${w}"` })));
      setBulkText("");
    } else if (id === "blocked_name") {
      if (!firstName.trim() && !lastName.trim()) return alert("Enter a first name, last name, or both.");
      addRules([{ fileType: "lnc", summary: `Block Name: "${firstName.trim()} ${lastName.trim()}"`.trim(), command: `"BLOCKED_NAME"\t"${firstName.trim()}"\t"${lastName.trim()}"` }]);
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
      const fileType = ext === "lnc" ? "lnc" : ext === "ddt" ? "ddt" : "edt";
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

      case "admin":
      case "randomise_team":
        return renderClubLookup("Club");

      case "swap_teams":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            {renderClubLookup("Club 1")}
            {renderClubLookup2("Club 2")}
          </div>
        );

      case "expected_position":
        return (
          <div className="grid sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">{renderClubLookup("Club")}</div>
            <div>
              <label className={labelClass}>Expected Position (1-127)</label>
              <input type="number" min="1" max="127" value={expectedPos} onChange={(e) => setExpectedPos(e.target.value)} className={inputClass} />
            </div>
          </div>
        );

      case "stadium_move":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid sm:grid-cols-2 gap-3">
              <IdLookupField type="stadiums" label="Current Stadium" value={stadiumId1} onChange={(e) => setStadiumId1(e.target.value)} name="stadOld" />
              <IdLookupField type="stadiums" label="New Stadium" value={stadiumId2} onChange={(e) => setStadiumId2(e.target.value)} name="stadNew" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div><label className={labelClass}>Move Date</label><input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Capacity</label><input type="number" max="99000" value={stadCap} onChange={(e) => setStadCap(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Seated</label><input type="number" max="99000" value={stadSeated} onChange={(e) => setStadSeated(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Min Cap</label><input type="number" value={stadMin} onChange={(e) => setStadMin(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Max Cap</label><input type="number" value={stadMax} onChange={(e) => setStadMax(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "ground_share":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              {renderClubLookup("Club")}
              <IdLookupField type="stadiums" label="Shared Stadium" value={stadiumId1} onChange={(e) => setStadiumId1(e.target.value)} name="stadShare" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className={labelClass}>End Date</label><input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Capacity</label><input type="number" value={stadCap} onChange={(e) => setStadCap(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Seated</label><input type="number" value={stadSeated} onChange={(e) => setStadSeated(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "training_stadium":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid sm:grid-cols-2 gap-3">
              <IdLookupField type="stadiums" label="Old Training Ground (Optional)" value={stadiumId1} onChange={(e) => setStadiumId1(e.target.value)} placeholder="Leave blank if unknown" name="trainOld" />
              <IdLookupField type="stadiums" label="New Training Ground" value={stadiumId2} onChange={(e) => setStadiumId2(e.target.value)} name="trainNew" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className={labelClass}>Move Date</label><input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Training (1-20)</label><input type="number" min="1" max="20" value={trainFac} onChange={(e) => setTrainFac(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Youth (1-20)</label><input type="number" min="1" max="20" value={youthFac} onChange={(e) => setYouthFac(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "likely_friendly":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              {renderClubLookup("Club 1")}
              {renderClubLookup2("Club 2")}
            </div>
            <div>
              <label className={labelClass}>Probability (1-100%)</label>
              <input type="number" min="1" max="100" value={friendlyPerc} onChange={(e) => setFriendlyPerc(e.target.value)} className={inputClass} />
            </div>
          </div>
        );

      case "retire_number":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><label className={labelClass}>Shirt #</label><input type="number" min="1" max="99" value={retireNum} onChange={(e) => setRetireNum(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Johan" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Cruijff" className={inputClass} /></div>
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

      case "famous_number":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              {renderClubLookup("Club")}
              <IdLookupField
                type="players"
                label="Player"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                onSelect={fillNameFromPlayer}
                placeholder="Search player or enter ID"
                name="famousPlayer"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className={labelClass}>Shirt #</label><input type="number" min="1" max="99" value={retireNum} onChange={(e) => setRetireNum(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last" className={inputClass} /></div>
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

      case "set_club_player":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <IdLookupField
              type="players"
              label="Player"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              onSelect={fillNameFromPlayer}
              placeholder="Search player or enter ID"
              name="movePlayer"
            />
            {renderClubLookup("Destination Club")}
          </div>
        );

      case "set_intl_player":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <IdLookupField
              type="players"
              label="Player"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              onSelect={fillNameFromPlayer}
              placeholder="Search player or enter ID"
              name="intlPlayer"
            />
            <div>
              <label className={labelClass}>National Team</label>
              <select value={nationId} onChange={(e) => setNationId(e.target.value)} className={inputClass}>
                {nationsData.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </div>
          </div>
        );

      case "playing_time":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <IdLookupField
                type="players"
                label="Player (Auto-fills name)"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                onSelect={fillNameFromPlayer}
                placeholder="Search player"
                name="ptPlayer"
              />
              {renderClubLookup("Club")}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Common Name</label><input type="text" value={commonName} onChange={(e) => setCommonName(e.target.value)} placeholder="Optional" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} /></div>
            </div>
            <div>
              <label className={labelClass}>Agreed Playing Time</label>
              <select value={playingTime} onChange={(e) => setPlayingTime(e.target.value)} className={inputClass}>
                {PLAYING_TIME_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt.replace(/_/g, " ")}</option>)}
              </select>
            </div>
          </div>
        );

      case "player_unhappiness":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <IdLookupField
                type="players"
                label="Player"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                onSelect={fillNameFromPlayer}
                placeholder="Search player or enter ID"
                name="unhappyPlayer"
              />
              {renderClubLookup("Club")}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Reason</label>
                <select value={unhappyReason} onChange={(e) => setUnhappyReason(e.target.value)} className={inputClass}>
                  {UNHAPPINESS_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Severity</label>
                <select value={unhappySeverity} onChange={(e) => setUnhappySeverity(e.target.value)} className={inputClass}>
                  <option value="Public">Public</option>
                  <option value="Listed">Listed</option>
                  <option value="Won't Play">Won't Play</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Option / Length</label>
                <input type="number" min="1" value={unhappyOption} onChange={(e) => setUnhappyOption(e.target.value)} className={inputClass} />
              </div>
            </div>
          </div>
        );

      case "delete_person":
        return (
          <IdLookupField
            type="players"
            label="Player / Staff to Delete"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            onSelect={fillNameFromPlayer}
            placeholder="Search player name or enter Unique ID"
            name="deletePerson"
          />
        );

      case "rename_club":
        return (
          <div className="space-y-3">
            {renderClubLookup("Club")}
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className={labelClass}>Long Name</label><input type="text" value={longName} onChange={(e) => setLongName(e.target.value)} placeholder="Official name" className={inputClass} /></div>
              <div><label className={labelClass}>Short Name</label><input type="text" value={shortName} onChange={(e) => setShortName(e.target.value)} placeholder="Table name" className={inputClass} /></div>
              <div><label className={labelClass}>Continental Name (Optional)</label><input type="text" value={continentalName} onChange={(e) => setContinentalName(e.target.value)} placeholder="e.g., AFC Ajax" className={inputClass} /></div>
              <div><label className={labelClass}>International Name (Optional)</label><input type="text" value={internationalName} onChange={(e) => setInternationalName(e.target.value)} placeholder="e.g., Ajax Amsterdam" className={inputClass} /></div>
              <div><label className={labelClass}>3-Letter Code</label><input type="text" maxLength={3} value={code3} onChange={(e) => setCode3(e.target.value.toUpperCase())} placeholder="e.g., AJX" className={`${inputClass} uppercase font-mono`} /></div>
              <div><label className={labelClass}>6-Letter Code</label><input type="text" maxLength={6} value={code6} onChange={(e) => setCode6(e.target.value)} placeholder="e.g., AJAX" className={`${inputClass} font-mono`} /></div>
            </div>
          </div>
        );

      case "rename_comp":
        return (
          <div className="space-y-3">
            <IdLookupField type="competitions" label="Competition" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="Search competition or enter ID (e.g., 29)" name="compLookup" />
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className={labelClass}>Long Name</label><input type="text" value={longName} onChange={(e) => setLongName(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Short Name</label><input type="text" value={shortName} onChange={(e) => setShortName(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "rename_stadium":
        return (
          <div className="space-y-3">
            <IdLookupField type="stadiums" label="Stadium" value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="Search stadium or enter Unique ID" name="stadiumLookup" />
            <div><label className={labelClass}>New Display Name</label><input type="text" value={longName} onChange={(e) => setLongName(e.target.value)} className={inputClass} /></div>
          </div>
        );

      case "rename_person":
        return (
          <div className="space-y-3">
            <IdLookupField type="players" label="Player / Staff" value={targetId} onChange={(e) => setTargetId(e.target.value)} onSelect={fillNameFromPlayer} placeholder="Search player name or enter Unique ID" name="personLookup" />
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Common Name</label><input type="text" value={commonName} onChange={(e) => setCommonName(e.target.value)} placeholder="Optional" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "real_nt":
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => addRules([{ fileType: "lnc", summary: "Germany: Real Players", command: `"FAKE_NATIONAL_TEAM"\t771\t0` }])} className="px-3 py-1.5 rounded-lg text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200">+ Unlock Germany (771)</button>
              <button type="button" onClick={() => addRules([{ fileType: "lnc", summary: "Japan: Real Players", command: `"FAKE_NATIONAL_TEAM"\t116\t0` }])} className="px-3 py-1.5 rounded-lg text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200">+ Unlock Japan (116)</button>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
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
              <div>
                <label className={labelClass}>Team</label>
                <select value={ntGender} onChange={(e) => setNtGender(e.target.value)} className={inputClass}>
                  <option value="">Both (Men & Women)</option>
                  <option value="MALE">Men Only</option>
                  <option value="FEMALE">Women Only</option>
                </select>
              </div>
            </div>
          </div>
        );

      case "disable_pics":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Nation</label>
              <select value={nationId} onChange={(e) => setNationId(e.target.value)} className={inputClass}>
                {nationsData.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Licensed Portraits</label>
              <select value={picsFlag} onChange={(e) => setPicsFlag(e.target.value)} className={inputClass}>
                <option value="0">0 - Enable Portraits</option>
                <option value="1">1 - Disable Portraits</option>
              </select>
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
                  <option value="FFP_EMBARGO">FFP Embargo</option>
                  <option value="ATTACHED_PLAYER_EMBARGO">Free-Agent-Only (No Contracted Signings)</option>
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
            <div className="grid sm:grid-cols-2 gap-3">
              {renderClubLookup("Club")}
              <IdLookupField type="competitions" label="Competition (Optional)" value={compId} onChange={(e) => setCompId(e.target.value)} placeholder="Search competition or leave blank" name="cdComp" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div><label className={labelClass}>Start Date</label><input type="date" value={date1} onChange={(e) => setDate1(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>End Date</label><input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Matches (0=Dates)</label><input type="number" min="0" max="20" value={closedDoorsCount} onChange={(e) => setClosedDoorsCount(e.target.value)} className={inputClass} /></div>
              <div>
                <label className={labelClass}>Venue</label>
                <select value={closedDoorsVenue} onChange={(e) => setClosedDoorsVenue(e.target.value)} className={inputClass}>
                  <option value="HOME">Home</option>
                  <option value="AWAY">Away</option>
                  <option value="BOTH">Both</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Scope</label>
                <select value={closedDoorsBanType} onChange={(e) => setClosedDoorsBanType(e.target.value)} className={inputClass}>
                  <option value="DOMESTIC">Domestic</option>
                  <option value="LEAGUE">League</option>
                  <option value="CUP">Cup</option>
                  <option value="CONTINENTAL">Continental</option>
                  <option value="INTERNATIONAL">International</option>
                </select>
              </div>
            </div>
          </div>
        );

      case "player_ban":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <IdLookupField type="players" label="Player (Auto-fills name)" value={targetId} onChange={(e) => setTargetId(e.target.value)} onSelect={fillNameFromPlayer} name="banPlayer" />
              {renderClubLookup("Club")}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Common Name</label><input type="text" value={commonName} onChange={(e) => setCommonName(e.target.value)} placeholder="Optional" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Ban Type</label>
                <select value={banType} onChange={(e) => setBanType(e.target.value)} className={inputClass}>
                  <option value="GLOBAL">Global</option>
                  <option value="INTERNATIONAL">International</option>
                  <option value="DONT_REGISTER">Do Not Register</option>
                </select>
              </div>
              <div><label className={labelClass}>Ban Until</label><input type="date" value={date2} onChange={(e) => setDate2(e.target.value)} className={inputClass} /></div>
            </div>
          </div>
        );

      case "match_ban":
        return (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <IdLookupField type="players" label="Player (Auto-fills name)" value={targetId} onChange={(e) => setTargetId(e.target.value)} onSelect={fillNameFromPlayer} name="mbanPlayer" />
              {renderClubLookup("Club")}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div><label className={labelClass}>First Name</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} /></div>
              <div><label className={labelClass}>Common Name</label><input type="text" value={commonName} onChange={(e) => setCommonName(e.target.value)} placeholder="Optional" className={inputClass} /></div>
              <div><label className={labelClass}>Last Name</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} /></div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>Ban Scope</label>
                <select value={matchBanType} onChange={(e) => setMatchBanType(e.target.value)} className={inputClass}>
                  <option value="DOMESTIC">Domestic</option>
                  <option value="LEAGUE">League</option>
                  <option value="CUP">Cup</option>
                  <option value="CONTINENTAL">Continental</option>
                  <option value="INTERNATIONAL">International</option>
                  <option value="INTERNATIONAL+FRIENDLY">International + Friendly</option>
                </select>
              </div>
              <div><label className={labelClass}>Matches</label><input type="number" min="1" max="255" value={matchBanCount} onChange={(e) => setMatchBanCount(e.target.value)} className={inputClass} /></div>
              <IdLookupField type="competitions" label="Competition" value={compId} onChange={(e) => setCompId(e.target.value)} placeholder="Comp ID" name="mbanComp" />
            </div>
          </div>
        );

      case "no_takeover":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Nation</label>
              <select value={nationId} onChange={(e) => setNationId(e.target.value)} className={inputClass}>
                {nationsData.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Takeover Type to Block</label>
              <select value={noTakeoverKind} onChange={(e) => setNoTakeoverKind(e.target.value)} className={inputClass}>
                <option value="NO_RICH_INDIVIDUAL_TAKEOVER">Rich Individual / Sugar Daddy</option>
                <option value="NO_CONSORTIUM_TAKEOVER">Consortium</option>
                <option value="NO_PLC_TAKEOVER">PLC</option>
                <option value="NO_FANS_TRUST_TAKEOVER">Fans Trust</option>
                <option value="NO_LOCAL_BUSINESSMAN_TAKEOVER">Local Businessman</option>
              </select>
            </div>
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
              <label className={labelClass}>Words (comma or newline separated, no numbers)</label>
              <textarea rows={2} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder="e.g., clinical, electric, fearless" className={inputClass} />
            </div>
          </div>
        );

      case "blocked_name":
        return (
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className={labelClass}>First Name (Optional)</label><input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="e.g., John" className={inputClass} /></div>
            <div><label className={labelClass}>Last Name (Optional)</label><input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="e.g., Smith" className={inputClass} /></div>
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
              placeholder="Search tweaks (e.g., sugar daddy, rename, transfer, stadium, ban, germany)..."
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
          <p><span className="text-emerald-400 font-mono">.edt</span> → <code className="text-zinc-300">{FM_DB_PATH}\edt\permanent</code></p>
          <p><span className="text-sky-400 font-mono">.ddt</span> → <code className="text-zinc-300">{FM_DB_PATH}\ddt</code></p>
          <p><span className="text-purple-400 font-mono">.lnc</span> → <code className="text-zinc-300">{FM_DB_PATH}\lnc\all</code></p>
        </div>
      </div>
    </div>
  );
}