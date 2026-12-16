import { useState, useMemo } from "react";
import JSZip from "jszip";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import {
  FM_DB_PATH,
  FM_DOCS_PATH,
  PROXY_URL,
  VALID_AI_MODELS,
  cardClass,
  inputClass,
  labelClass
} from "../data/constants.js";
import { makeTransparentPortrait } from "../utils/removeBg.js";
import { buildDbInstallBat, buildDbUninstallBat } from "../utils/installBat.js";

const toSlashDate = (iso) => (iso && iso.includes("-") ? iso.split("-").reverse().join("/") : "");

const resizePng = (blob, size) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      canvas.toBlob(
        (res) => (res ? resolve(res) : reject(new Error("Resize failed"))),
        "image/png"
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image decode failed"));
    };
    img.src = url;
  });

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

export default function ClubCreator({ pollinationsKey, onConnectPollinations }) {
  const [activeTab, setActiveTab] = useState("identity");
  const [zipLoading, setZipLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Target Club
  const [clubId, setClubId] = useState("");
  const [selectedClubName, setSelectedClubName] = useState("");

  // Identity (.lnc)
  const [longName, setLongName] = useState("");
  const [shortName, setShortName] = useState("");
  const [code3, setCode3] = useState("");
  const [code6, setCode6] = useState("");

  const [primaryBg, setPrimaryBg] = useState("#059669");
  const [primaryFg, setPrimaryFg] = useState("#ffffff");
  const [primaryTrim, setPrimaryTrim] = useState("#fbbf24");

  const [stadiumId, setStadiumId] = useState("");
  const [stadiumName, setStadiumName] = useState("");
  const [currentStadiumName, setCurrentStadiumName] = useState("");

  // Finances & League (.edt / .ddt)
  const [enableBoost, setEnableBoost] = useState(false);
  const [boostBalance, setBoostBalance] = useState("50000000");
  const [boostRep, setBoostRep] = useState("7000");
  const [boostCap, setBoostCap] = useState("35000");

  const [enableSugarDaddy, setEnableSugarDaddy] = useState(false);
  const [sugarType, setSugarType] = useState("FRONT_END");
  const [sugarAlter, setSugarAlter] = useState("1");

  const [startInAdmin, setStartInAdmin] = useState(false);
  const [randomiseTeam, setRandomiseTeam] = useState(false);
  const [swapClubId, setSwapClubId] = useState("");
  const [epppCategory, setEpppCategory] = useState("");
  const [retainClubPlayers, setRetainClubPlayers] = useState(true);

  // Heritage (.edt)
  const [retireNumber, setRetireNumber] = useState("");
  const [retireFirst, setRetireFirst] = useState("");
  const [retireLast, setRetireLast] = useState("");
  const [retireReason, setRetireReason] = useState("LEGEND");

  // Free-Agent-Only Embargo (.edt)
  const [enableFreeAgentEmbargo, setEnableFreeAgentEmbargo] = useState(false);
  const [embargoStart, setEmbargoStart] = useState("2026-07-01");
  const [embargoEnd, setEmbargoEnd] = useState("2027-01-01");

  // Famous Squad Number (.edt)
  const [famousNumber, setFamousNumber] = useState("");
  const [famousFirst, setFamousFirst] = useState("");
  const [famousLast, setFamousLast] = useState("");

  // AI Logo Maker
  const [logoStyle, setLogoStyle] = useState("modern minimalist flat vector");
  const [logoShape, setLogoShape] = useState("classic European football shield");
  const [logoSymbol, setLogoSymbol] = useState("a stylized phoenix and a football");
  const [aiModel, setAiModel] = useState("flux");
  const [logoLoading, setLogoLoading] = useState(false);
  const [logoStatus, setLogoStatus] = useState("");
  const [logoPreviewUrl, setLogoPreviewUrl] = useState(null);
  const [logoBlob, setLogoBlob] = useState(null);

  // Build output files live
  const { lncLines, edtLines, ddtLines } = useMemo(() => {
    const id = parseInt(clubId, 10);
    const lnc = [];
    const edt = [];
    const ddt = [];

    if (id) {
      if (longName.trim()) lnc.push(`"CLUB_LONG_NAME_CHANGE"\t${id}\t"${longName.trim()}"\t""`);
      if (shortName.trim()) lnc.push(`"CLUB_SHORT_NAME_CHANGE"\t${id}\t"${shortName.trim()}"\t""`);
      if (code3.trim()) lnc.push(`"CLUB_3LETTER_NAME_CHANGE"\t${id}\t"${code3.trim().toUpperCase().slice(0, 3)}"\t""`);
      if (code6.trim()) lnc.push(`"CLUB_6LETTER_NAME_CHANGE"\t${id}\t"${code6.trim().slice(0, 6)}"\t""`);
      if (stadiumId.trim() && stadiumName.trim()) {
        lnc.push(`"STADIUM_NAME_CHANGE"\t${parseInt(stadiumId, 10)}\t"${stadiumName.trim()}"\t""`);
      }

      if (enableBoost) {
        edt.push(
          `"BOOST_TEAM" "${id}" ${parseInt(boostBalance, 10) || 0} ${parseInt(boostRep, 10) || 5000} ${parseInt(boostCap, 10) || 10000}`
        );
      }
      if (enableSugarDaddy) {
        edt.push(`"SUGAR_DADDY" "${sugarType}" "${id}" "${sugarAlter}"`);
      }
      if (startInAdmin) {
        edt.push(`"START_IN_ADMIN" "${id}"`);
      }
      if (randomiseTeam) {
        edt.push(`"RANDOMISE_TEAM" "${id}"`);
      }
      if (swapClubId.trim()) {
        edt.push(`"SWAP_TEAMS" "${id}" "${swapClubId.trim()}"`);
      }
      if (epppCategory) {
        const ident = selectedClubName ? `${id}-${selectedClubName}` : String(id);
        edt.push(`"STARTING_EPPP_CATEGORY" "${ident}" "${epppCategory}"`);
      }
      if (retireNumber && retireFirst.trim() && retireLast.trim()) {
        edt.push(
          `"RETIRED_SQUAD_NUMBER" "${id}" ${parseInt(retireNumber, 10)} "${retireFirst.trim()}" "${retireLast.trim()}" "${retireReason}"`
        );
      }
      if (enableFreeAgentEmbargo) {
        const clubTarget = selectedClubName || String(id);
        edt.push(
          `"ATTACHED_PLAYER_EMBARGO" "${clubTarget}" "${toSlashDate(embargoStart)}" "${toSlashDate(embargoEnd)}"`
        );
      }
      if (famousNumber && famousFirst.trim() && famousLast.trim()) {
        edt.push(
          `"FAMOUS_SQUAD_NUMBER" "${id}" ${parseInt(famousNumber, 10)} "${famousFirst.trim()}" "${famousLast.trim()}"`
        );
      }
      if (retainClubPlayers) {
        ddt.push(`"RETAIN_PLAYERS" "${id}"`);
      }
    }

    return { lncLines: lnc, edtLines: edt, ddtLines: ddt };
  }, [
    clubId, selectedClubName, longName, shortName, code3, code6,
    stadiumId, stadiumName, enableBoost, boostBalance, boostRep, boostCap,
    enableSugarDaddy, sugarType, sugarAlter, startInAdmin, randomiseTeam,
    swapClubId, epppCategory, retireNumber, retireFirst, retireLast,
    retireReason, retainClubPlayers, enableFreeAgentEmbargo, embargoStart, embargoEnd, famousNumber, famousFirst, famousLast
  ]);

  const hasAnyOutput = lncLines.length > 0 || edtLines.length > 0 || ddtLines.length > 0 || Boolean(logoBlob);

  const previewText = useMemo(() => {
    if (!clubId.trim()) return "# Select a base club to take over and customize";
    const blocks = [];
    if (lncLines.length) blocks.push(`# .LNC (Mid-Save Safe)\n${lncLines.join("\n")}`);
    if (edtLines.length) blocks.push(`# .EDT (New Save)\n${edtLines.join("\n")}`);
    if (ddtLines.length) blocks.push(`# .DDT (Retain Squad)\n${ddtLines.join("\n")}`);
    return blocks.length ? blocks.join("\n\n") : "# Adjust any settings on the left to generate commands";
  }, [clubId, lncLines, edtLines, ddtLines]);

  const generateLogo = async () => {
    if (!pollinationsKey) {
      onConnectPollinations();
      return;
    }

    setLogoLoading(true);
    try {
      setLogoStatus("Generating logo...");
      const symbolDesc = logoSymbol.trim() || "a stylized football crest emblem";
      const desc = [
        `A professional ${logoStyle} football club crest logo in the shape of a ${logoShape}.`,
        `Featuring ${symbolDesc} centered cleanly inside the badge.`,
        `Primary color ${primaryBg}, secondary color ${primaryFg}, and accent trim ${primaryTrim}.`,
        `Crisp clean edges, symmetrical sports branding, centered composition, isolated on a plain solid flat white background, no text, no letters, no numbers, no watermark, no mockup, no 3D drop shadow.`
      ].join(" ");

      const negativePrompt =
        "text, letters, words, typography, numbers, watermark, signature, blurry, low quality, photo, 3d mockup, fabric, jersey, background scenery, busy background, asymmetric, crooked";

      const randomSeed = Math.floor(Math.random() * 2147483647);
      const model = VALID_AI_MODELS.includes(aiModel) ? aiModel : "flux";
      const proxyUrl = `${PROXY_URL}/api?prompt=${encodeURIComponent(desc)}&negative_prompt=${encodeURIComponent(negativePrompt)}&model=${encodeURIComponent(model)}&width=1024&height=1024&nologo=true&safe=false&quality=hd&seed=${randomSeed}`;

      const response = await fetch(proxyUrl, {
        headers: { Authorization: `Bearer ${pollinationsKey}` }
      });

      if (!response.ok) {
        const msg = await response.text();
        throw new Error(msg || `HTTP ${response.status}`);
      }

      const rawBlob = await response.blob();
      setLogoPreviewUrl(URL.createObjectURL(rawBlob));

      setLogoStatus("Removing background...");
      const transparentBlob = await makeTransparentPortrait(rawBlob);
      setLogoBlob(transparentBlob);
      setLogoPreviewUrl(URL.createObjectURL(transparentBlob));
    } catch (err) {
      alert("Logo Gen Error: " + err.message);
    } finally {
      setLogoLoading(false);
      setLogoStatus("");
    }
  };

  const copyPreview = async () => {
    if (!clubId.trim()) return;
    await navigator.clipboard.writeText(previewText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const downloadClubZip = async () => {
    const id = parseInt(clubId, 10);
    if (!id) return alert("Select a base club first.");
    if (!hasAnyOutput) return alert("Customize at least one setting or generate a logo first.");

    setZipLoading(true);
    try {
      const zip = new JSZip();
      const baseSlug = (shortName || longName || selectedClubName || `club_${id}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

      const lncFiles = [];
      const edtFiles = [];
      const ddtFiles = [];

      if (lncLines.length) {
        const name = `${baseSlug}_rebrand.lnc`;
        zip.file(name, `# FM27 Console Creator - Club Creator\r\n${lncLines.join("\r\n")}`);
        lncFiles.push(name);
      }
      if (edtLines.length) {
        const name = `${baseSlug}_club.edt`;
        zip.file(name, `# FM27 Console Creator - Club Creator\r\n${edtLines.join("\r\n")}`);
        edtFiles.push(name);
      }
      if (ddtLines.length) {
        const name = `${baseSlug}_retain.ddt`;
        zip.file(name, `# FM27 Console Creator - Club Creator\r\n${ddtLines.join("\r\n")}`);
        ddtFiles.push(name);
      }

      if (lncFiles.length || edtFiles.length || ddtFiles.length) {
        zip.file("Install_Files.bat", buildDbInstallBat({ edtFiles, ddtFiles, lncFiles }));
        zip.file("Uninstall_Files.bat", buildDbUninstallBat({ edtFiles, ddtFiles, lncFiles }));
      }

      if (logoBlob) {
        const normalBlob = await resizePng(logoBlob, 256);
        const smallBlob = await resizePng(logoBlob, 25);

        const logosRoot = zip.folder("graphics").folder("logos").folder(baseSlug);
        const normalFolder = logosRoot.folder("normal");
        const smallFolder = logosRoot.folder("small");

        normalFolder.file(`${id}.png`, normalBlob);
        normalFolder.file(
          "config.xml",
          `<record>\n\t<boolean id="preload" value="false"/>\n\t<boolean id="amap" value="false"/>\n\t<list id="maps">\n\t\t<record from="${id}" to="graphics/pictures/club/${id}/logo"/>\n\t</list>\n</record>`
        );

        smallFolder.file(`${id}.png`, smallBlob);
        smallFolder.file(
          "config.xml",
          `<record>\n\t<boolean id="preload" value="false"/>\n\t<boolean id="amap" value="false"/>\n\t<list id="maps">\n\t\t<record from="${id}" to="graphics/pictures/club/${id}/icon"/>\n\t</list>\n</record>`
        );
      }

      const steps = [
        "FM27 CONSOLE CREATOR - CLUB CREATOR PACK",
        "",
        "1. Close Football Manager 27 Console.",
        "2. Extract this ZIP and double-click Install_Files.bat to install your .lnc / .edt / .ddt files."
      ];
      if (logoBlob) {
        steps.push(`3. Copy the 'graphics' folder into [User]${FM_DOCS_PATH} to install your custom club logo (normal + small icon).`);
      }
      steps.push("4. Start a new career (or restart FM27 Console for .lnc name/color/logo changes).");

      zip.file("ReadMe.txt", steps.join("\r\n"));

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `FM27_Club_${baseSlug}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("ZIP Error: " + err.message);
    } finally {
      setZipLoading(false);
    }
  };

  const downloadLogoOnly = async () => {
    if (!logoBlob) return;
    try {
      const id = parseInt(clubId, 10) || "CLUB_UNIQUE_ID";
      const baseSlug = (shortName || longName || selectedClubName || `club_${id}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

      const normalBlob = await resizePng(logoBlob, 256);
      const smallBlob = await resizePng(logoBlob, 25);

      const zip = new JSZip();
      const logosRoot = zip.folder("graphics").folder("logos").folder(baseSlug);
      const normalFolder = logosRoot.folder("normal");
      const smallFolder = logosRoot.folder("small");

      normalFolder.file(`${id}.png`, normalBlob);
      normalFolder.file(
        "config.xml",
        `<record>\n\t<boolean id="preload" value="false"/>\n\t<boolean id="amap" value="false"/>\n\t<list id="maps">\n\t\t<record from="${id}" to="graphics/pictures/club/${id}/logo"/>\n\t</list>\n</record>`
      );

      smallFolder.file(`${id}.png`, smallBlob);
      smallFolder.file(
        "config.xml",
        `<record>\n\t<boolean id="preload" value="false"/>\n\t<boolean id="amap" value="false"/>\n\t<list id="maps">\n\t\t<record from="${id}" to="graphics/pictures/club/${id}/icon"/>\n\t</list>\n</record>`
      );

      const idNote =
        id === "CLUB_UNIQUE_ID"
          ? "\n2. Replace CLUB_UNIQUE_ID in both config.xml files and rename the PNGs to your club's Unique ID."
          : "";

      zip.file(
        "ReadMe.txt",
        `FM27 CLUB LOGO PACK\n\n1. Extract the graphics folder to [User]${FM_DOCS_PATH}${idNote}\n3. Restart FM27 Console or reload your skin.`
      );

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `FM27_Logo_${baseSlug}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Logo Download Error: " + err.message);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Base Club & Settings */}
      <div className="lg:col-span-7 space-y-5">
        {/* Base Club Picker */}
        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">1. Choose Base Club to Overhaul</h3>
            <InfoTooltip text="FM27 Console does not allow creating brand-new Club IDs without the Pre-Game Editor, so pick any existing club here to completely rename, recolor, fund, move, and re-badge." />
          </div>
          <IdLookupField
            label="Base Club"
            value={clubId}
            onChange={(e) => {
              setClubId(e.target.value);
              if (!e.target.value) {
                setSelectedClubName("");
                setStadiumId("");
                setCurrentStadiumName("");
              }
            }}
            onSelectClub={(c) => {
              setSelectedClubName(c.name);
              if (!shortName) setShortName(c.name);
              if (/^#[0-9A-Fa-f]{6}$/.test(c.primaryColor || "")) {
                setPrimaryBg(c.primaryColor);
              }
              if (/^#[0-9A-Fa-f]{6}$/.test(c.secondaryColor || "")) {
                setPrimaryFg(c.secondaryColor);
              }
              if (c.stadiumId) {
                setStadiumId(String(c.stadiumId));
                setCurrentStadiumName(c.stadiumName || "");
              } else {
                setStadiumId("");
                setCurrentStadiumName("");
              }
            }}
            placeholder="Search club by name or enter Unique ID"
            name="baseClub"
          />
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {[
            { id: "identity", label: "Identity", icon: "shield-halved" },
            { id: "finances", label: "Finances & League", icon: "coins" },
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

        {/* TAB: IDENTITY */}
        {activeTab === "identity" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">Club Name & Scoreboard Codes</h3>
                  <InfoTooltip text="Exports to .lnc so these name changes work on both new and existing saves." />
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Mid-Save Safe
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Long Name (Official)</label>
                  <input type="text" value={longName} onChange={(e) => setLongName(e.target.value)} placeholder="e.g., AFC Deventer United" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Short Name (Tables)</label>
                  <input type="text" value={shortName} onChange={(e) => setShortName(e.target.value)} placeholder="e.g., Deventer Utd" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>3-Letter Code</label>
                  <input type="text" maxLength={3} value={code3} onChange={(e) => setCode3(e.target.value.toUpperCase())} placeholder="e.g., DEV" className={`${inputClass} uppercase font-mono`} />
                </div>
                <div>
                  <label className={labelClass}>6-Letter Code</label>
                  <input type="text" maxLength={6} value={code6} onChange={(e) => setCode6(e.target.value)} placeholder="e.g., DEVENT" className={`${inputClass} font-mono`} />
                </div>
              </div>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">Logo Color Palette</h3>
                  <InfoTooltip text="FM27 Console ignores .lnc club color overrides, so these three colors are used exclusively to style your generated AI club logo." />
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                  AI Logo Only
                </span>
              </div>

              <div
                className="rounded-xl px-4 py-3 flex items-center justify-between border-2 transition-colors"
                style={{ backgroundColor: primaryBg, color: primaryFg, borderColor: primaryTrim }}
              >
                <span className="font-bold text-sm">{shortName || longName || selectedClubName || "Club Badge Palette"}</span>
                <span className="text-[11px] font-mono opacity-85">{code3 || "CLB"}</span>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <ColorField label="Primary" value={primaryBg} onChange={setPrimaryBg} />
                <ColorField label="Secondary" value={primaryFg} onChange={setPrimaryFg} />
                <ColorField label="Trim / Accent" value={primaryTrim} onChange={setPrimaryTrim} />
              </div>
            </div>

            <div className={`${cardClass} space-y-3`}>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white">Rename Stadium (Optional)</h3>
                <InfoTooltip text="Search for the club's stadium or enter its Unique ID and a new name to rebrand their home ground." />
              </div>
              <div className="space-y-3">
                <IdLookupField
                  type="stadiums"
                  label="Stadium"
                  value={stadiumId}
                  onChange={(e) => {
                    setStadiumId(e.target.value);
                    if (!e.target.value) setCurrentStadiumName("");
                  }}
                  onSelect={(s) => setCurrentStadiumName(s.name || "")}
                  placeholder="Search stadium or enter Unique ID (optional)"
                  name="stadiumLookup"
                />
                {currentStadiumName && stadiumId && (
                  <p className="text-[11px] text-zinc-400 -mt-1.5">
                    Auto-filled stadium: <span className="text-zinc-200">{currentStadiumName}</span> (#{stadiumId})
                  </p>
                )}
                <div>
                  <label className={labelClass}>New Stadium Name</label>
                  <input type="text" value={stadiumName} onChange={(e) => setStadiumName(e.target.value)} placeholder="e.g., IJssel Arena" className={inputClass} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: FINANCES & LEAGUE */}
        {activeTab === "finances" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">Starting Balance, Reputation & Stadium</h3>
                  <InfoTooltip text="Directly overrides the club's starting cash (GBP), reputation (1-10000), and stadium capacity on a new save." />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input type="checkbox" checked={enableBoost} onChange={(e) => setEnableBoost(e.target.checked)} className="accent-emerald-500" />
                  Enable
                </label>
              </div>
              {enableBoost && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelClass}>Balance (GBP)</label>
                    <input type="number" value={boostBalance} onChange={(e) => setBoostBalance(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Reputation</label>
                    <input type="number" min="1" max="10000" value={boostRep} onChange={(e) => setBoostRep(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Stadium Cap</label>
                    <input type="number" value={boostCap} onChange={(e) => setBoostCap(e.target.value)} className={inputClass} />
                  </div>
                </div>
              )}
            </div>

            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">Sugar Daddy Owner</h3>
                  <InfoTooltip text="Assigns a wealthy owner model to fund transfers and cover losses." />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input type="checkbox" checked={enableSugarDaddy} onChange={(e) => setEnableSugarDaddy(e.target.checked)} className="accent-emerald-500" />
                  Enable
                </label>
              </div>
              {enableSugarDaddy && (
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
                    <label className={labelClass}>Immediate Cash Boost</label>
                    <select value={sugarAlter} onChange={(e) => setSugarAlter(e.target.value)} className={inputClass}>
                      <option value="1">Yes</option>
                      <option value="0">No</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white">League & Academy Options</h3>
                <InfoTooltip text="Swap your club into another club's starting division, start in administration for a rebuild challenge, or set an English EPPP academy category." />
              </div>

              <IdLookupField
                label="Swap Division With Club (Optional)"
                value={swapClubId}
                onChange={(e) => setSwapClubId(e.target.value)}
                placeholder="Search club to swap leagues with"
                name="swapClub"
              />

              <div className="grid sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className={labelClass}>EPPP Category (England Only)</label>
                  <select value={epppCategory} onChange={(e) => setEpppCategory(e.target.value)} className={inputClass}>
                    <option value="">Unchanged</option>
                    <option value="1">Category 1 (Highest)</option>
                    <option value="2">Category 2</option>
                    <option value="3">Category 3</option>
                    <option value="4">Category 4</option>
                  </select>
                </div>
                <label className="flex items-center gap-2.5 h-[42px] px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 cursor-pointer">
                  <input type="checkbox" checked={startInAdmin} onChange={(e) => setStartInAdmin(e.target.checked)} className="accent-emerald-500" />
                  Start in Administration
                </label>
              </div>

              <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={randomiseTeam}
                  onChange={(e) => setRandomiseTeam(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>
                  Randomise Squad (<code className="text-emerald-400">RANDOMISE_TEAM</code>) - replaces the club's starting players with generated ones
                </span>
              </label>

              <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 cursor-pointer">
                <input type="checkbox" checked={retainClubPlayers} onChange={(e) => setRetainClubPlayers(e.target.checked)} className="accent-emerald-500" />
                Auto-retain this club's full squad (.ddt)
              </label>
            </div>
            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">Free-Agent-Only Embargo</h3>
                  <InfoTooltip text="Blocks signing players currently under contract during the date window, forcing a free-agent and youth rebuild." />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableFreeAgentEmbargo}
                    onChange={(e) => setEnableFreeAgentEmbargo(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Enable
                </label>
              </div>
              {enableFreeAgentEmbargo && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Start Date</label>
                    <input type="date" value={embargoStart} onChange={(e) => setEmbargoStart(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>End Date</label>
                    <input type="date" value={embargoEnd} onChange={(e) => setEmbargoEnd(e.target.value)} className={inputClass} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: HERITAGE */}
        {activeTab === "heritage" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white">Retire a Squad Number (Optional)</h3>
                <InfoTooltip text="Permanently retires a shirt number at your club in honor of a legend, fans, or future star." />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={labelClass}>Shirt #</label>
                  <input type="number" min="1" max="99" value={retireNumber} onChange={(e) => setRetireNumber(e.target.value)} placeholder="e.g., 14" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>First Name</label>
                  <input type="text" value={retireFirst} onChange={(e) => setRetireFirst(e.target.value)} placeholder="First" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input type="text" value={retireLast} onChange={(e) => setRetireLast(e.target.value)} placeholder="Last" className={inputClass} />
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

            <div className={`${cardClass} space-y-4`}>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white">Famous Squad Number (Optional)</h3>
                <InfoTooltip text="Marks a shirt number as a significant/iconic number at your club without permanently locking it." />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Shirt #</label>
                  <input type="number" min="1" max="99" value={famousNumber} onChange={(e) => setFamousNumber(e.target.value)} placeholder="e.g., 9" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>First Name</label>
                  <input type="text" value={famousFirst} onChange={(e) => setFamousFirst(e.target.value)} placeholder="First" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Last Name</label>
                  <input type="text" value={famousLast} onChange={(e) => setFamousLast(e.target.value)} placeholder="Last" className={inputClass} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Command Preview */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Generated Files Preview</h3>
            <button
              type="button"
              onClick={copyPreview}
              disabled={!clubId.trim()}
              className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5 disabled:opacity-40"
            >
              <Icon name={copied ? "check" : "copy"} className={copied ? "text-emerald-400" : ""} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs font-mono text-emerald-300/90 whitespace-pre-wrap break-all max-h-48 overflow-y-auto">
            {previewText}
          </pre>
        </div>
      </div>

      {/* Right Column: AI Logo Maker & Export */}
      <div className="lg:col-span-5 space-y-5">
        <div className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">AI Club Logo Maker</h3>
              <InfoTooltip text="Generates a custom football crest using your chosen club colors, removes the background locally in your browser, and exports both normal (256px) and small (25px) PNGs with FM27 config.xml files." />
            </div>
            {pollinationsKey ? (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Connected
              </span>
            ) : (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                Account Required
              </span>
            )}
          </div>

          <div
            className="aspect-square max-w-[240px] mx-auto rounded-2xl overflow-hidden border border-zinc-800 flex items-center justify-center p-4"
            style={{
              backgroundColor: "#18181b",
              backgroundImage:
                "linear-gradient(45deg, #27272a 25%, transparent 25%), linear-gradient(-45deg, #27272a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27272a 75%), linear-gradient(-45deg, transparent 75%, #27272a 75%)",
              backgroundSize: "16px 16px",
              backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px"
            }}
          >
            {logoPreviewUrl ? (
              <img src={logoPreviewUrl} alt="Generated club logo" className="w-full h-full object-contain" />
            ) : (
              <div className="text-center text-zinc-500">
                <Icon name="shield-halved" size={40} className="mb-2 opacity-40" />
                <p className="text-xs">Logo preview</p>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Crest Style</label>
              <select value={logoStyle} onChange={(e) => setLogoStyle(e.target.value)} className={inputClass}>
                <option value="modern minimalist flat vector">Modern Minimalist</option>
                <option value="classic traditional heraldic vector">Classic Heraldic</option>
                <option value="vintage retro 1970s football badge">Vintage Retro</option>
                <option value="bold geometric esports-inspired vector">Bold Geometric</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Badge Shape</label>
              <select value={logoShape} onChange={(e) => setLogoShape(e.target.value)} className={inputClass}>
                <option value="classic European football shield">Classic Shield</option>
                <option value="circular roundel badge">Circular Badge</option>
                <option value="modern sleek angular crest">Modern Crest</option>
                <option value="diamond shaped emblem">Diamond</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Central Symbol / Icon</label>
            <input
              type="text"
              value={logoSymbol}
              onChange={(e) => setLogoSymbol(e.target.value)}
              placeholder="e.g., golden lion, crown, anchor, eagle, lighthouse"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>AI Model</label>
            <select value={aiModel} onChange={(e) => setAiModel(e.target.value)} className={inputClass}>
              <option value="flux">Flux Schnell (Cheap) - Recommended</option>
              <option value="nanobanana-pro">NanoBanana Pro (Expensive)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={generateLogo}
            disabled={logoLoading}
            className="w-full bg-zinc-100 hover:bg-white text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {logoLoading ? (
              <><div className="spinner" /> {logoStatus || "Generating..."}</>
            ) : pollinationsKey ? (
              <><Icon name="wand-magic-sparkles" /> Generate Club Logo</>
            ) : (
              <><Icon name="plug" /> Connect Pollinations to Generate</>
            )}
          </button>
          {logoBlob && (
            <button
              type="button"
              onClick={downloadLogoOnly}
              className="w-full text-xs text-zinc-400 hover:text-zinc-200 py-1.5 transition-colors"
            >
              Download Logo Pack Only (Normal + Small)
            </button>
          )}
        </div>

        {/* External Kit Maker */}
        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Custom 2D & 3D Kits
              </h3>
              <InfoTooltip text="Design custom Home, Away, and Third kits on FM Kit Creator, then drop the downloaded kit folder into your FM27 Console graphics folder." />
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
              External Tool
            </span>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            Want custom shirts to match your new badge? Build Home, Away, and Third kits with{" "}
            <strong className="text-zinc-200">FM Kit Creator</strong> and extract them into{" "}
            <code className="text-zinc-300 bg-zinc-950 px-1.5 py-0.5 rounded">[User]{FM_DOCS_PATH}\graphics\kits</code>.
          </p>

          {clubId.trim() && (
            <div className="text-xs bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 flex items-center justify-between">
              <span className="text-zinc-400">Your Club Unique ID:</span>
              <code className="font-mono font-semibold text-emerald-400">{clubId.trim()}</code>
            </div>
          )}

          <a
            href="https://fmkitcreator.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Icon name="shirt" /> Open FM Kit Creator
            <Icon name="arrow-up-right-from-square" className="text-[10px] opacity-70" />
          </a>
        </div>

        {/* Export Box */}
        <div className={`${cardClass} space-y-3`}>
          <button
            type="button"
            onClick={downloadClubZip}
            disabled={!clubId.trim() || !hasAnyOutput || zipLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            {zipLoading ? "Packaging..." : <><Icon name="download" /> Download Club Pack (.ZIP + .bat)</>}
          </button>

          <p className="text-xs text-zinc-400 leading-relaxed">
            Includes your <code className="text-zinc-200">.lnc</code>, <code className="text-zinc-200">.edt</code>, and <code className="text-zinc-200">.ddt</code> files, 1-click <code className="text-zinc-200">Install_Files.bat</code>, and your transparent <code className="text-zinc-200">normal</code> + <code className="text-zinc-200">small</code> club logos if generated.
          </p>
        </div>
      </div>
    </div>
  );
}