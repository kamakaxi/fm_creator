import { useState, useEffect, useRef } from "react";
import JSZip from "jszip";
import Icon from "./Icon.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { nationsData } from "../data/nations.js";
import {
  DEFAULT_REGEN_DATA,
  FM_DB_PATH,
  FM_DOCS_PATH,
  FM_YEAR,
  PROXY_URL,
  VALID_AI_MODELS,
  cardClass,
  inputClass,
  labelClass
} from "../data/constants.js";
import {
  buildRegenCommand,
  formatPositionShort,
  parseEdtRegens
} from "../utils/regenEdt.js";
import { uploadImageToCloudflare } from "../utils/upload.js";

const SKIN_TONE_DESCRIPTIONS = {
  "0": { "1-5": "Porcelain, cool rosy skin", "6-10": "Fair, ivory-toned skin", "11-15": "Light peach, sun-kissed skin", "16-20": "Tanned, bronzed skin" },
  "1": { "1-5": "Pale, creamy ivory skin", "6-10": "Light olive, warm beige skin", "11-15": "Deep olive, golden-tan skin", "16-20": "Rich bronze, sun-baked skin" },
  "2": { "1-5": "Fair, golden-ivory skin", "6-10": "Warm sand, olive-toned skin", "11-15": "Honey-bronze, amber skin", "16-20": "Rich terracotta, deep mocha skin" },
  "3": { "1-5": "Soft coffee, light cocoa skin", "6-10": "Warm walnut, caramel skin", "11-15": "Rich mahogany, deep brown skin", "16-20": "Deep ebony, obsidian skin" },
  "4": { "1-5": "Fair, warm wheat skin", "6-10": "Golden-beige, honey skin", "11-15": "Rich almond, toasted nut skin", "16-20": "Deep bronze, dark cocoa skin" },
  "5": { "1-5": "Pale gold, warm ivory skin", "6-10": "Luminous ochre, golden skin", "11-15": "Warm honey, bronze skin", "16-20": "Rich sepia, deep tanned skin" },
  "10": { "1-5": "Pale gold, rice-beige skin", "6-10": "Warm peach, golden skin", "11-15": "Toasted honey, amber skin", "16-20": "Deep bronze, sun-darkened skin" },
  "9": { "1-5": "Neutral fair skin", "6-10": "Light-medium beige skin", "11-15": "Warm tan, caramel skin", "16-20": "Rich, deep brown skin" },
  "": { "1-5": "Neutral fair skin", "6-10": "Light-medium beige skin", "11-15": "Warm tan, caramel skin", "16-20": "Rich, deep brown skin" }
};

const ETHNICITY_COLORS = {
  "0": { hue: 15, satRange: [25, 35, 30, 25], lightRange: [92, 85, 75, 60] },
  "1": { hue: 30, satRange: [30, 40, 45, 50], lightRange: [90, 80, 65, 50] },
  "2": { hue: 35, satRange: [35, 45, 50, 50], lightRange: [88, 75, 58, 42] },
  "3": { hue: 25, satRange: [35, 40, 35, 30], lightRange: [70, 55, 35, 20] },
  "4": { hue: 32, satRange: [30, 38, 42, 40], lightRange: [85, 72, 55, 38] },
  "5": { hue: 35, satRange: [35, 45, 48, 45], lightRange: [88, 75, 60, 45] },
  "10": { hue: 28, satRange: [28, 38, 42, 40], lightRange: [90, 78, 62, 48] },
  "9": { hue: 28, satRange: [30, 35, 38, 35], lightRange: [88, 75, 58, 40] },
  "": { hue: 28, satRange: [30, 35, 38, 35], lightRange: [88, 75, 58, 40] }
};

export default function RegenCreator({ pollinationsKey, onConnectPollinations }) {
  const [rData, setRData] = useState({ ...DEFAULT_REGEN_DATA });
  const [activeTab, setActiveTab] = useState("personal");
  const [faceLoading, setFaceLoading] = useState(false);
  const [faceUrl, setFaceUrl] = useState(null);
  const [faceCloudflareUrl, setFaceCloudflareUrl] = useState(null);
  const [saveNotification, setSaveNotification] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedQueue, setCopiedQueue] = useState(false);
  const [addedNotification, setAddedNotification] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const [zipLoading, setZipLoading] = useState(false);
  const [regenQueue, setRegenQueue] = useState([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem("fm_regen_settings");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!VALID_AI_MODELS.includes(parsed.aiModel)) {
          parsed.aiModel = "flux";
        }
        setRData((prev) => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Failed to load saved settings:", e);
      }
    }
  }, []);

  const updateRData = (key, val) => setRData((p) => ({ ...p, [key]: val }));

  const saveSettings = () => {
    localStorage.setItem("fm_regen_settings", JSON.stringify(rData));
    setSaveNotification(true);
    setTimeout(() => setSaveNotification(false), 2000);
  };

  const resetToDefaults = () => {
    setRData({ ...DEFAULT_REGEN_DATA });
    setFaceUrl(null);
    setFaceCloudflareUrl(null);
  };

  const currentCommand = buildRegenCommand(rData);

  const addToQueue = () => {
    const displayName =
      `${rData.firstName} ${rData.lastName}`.trim() ||
      rData.commonName.trim() ||
      `Regen #${regenQueue.length + 1}`;

    const item = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      displayName,
      data: { ...rData },
      command: currentCommand,
      faceUrl,
      faceCloudflareUrl
    };

    setRegenQueue((prev) => [...prev, item]);
    setFaceUrl(null);
    setFaceCloudflareUrl(null);
    setAddedNotification(true);
    setTimeout(() => setAddedNotification(false), 1800);
  };

  const handleImportEdt = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseEdtRegens(text);
      if (parsed.length === 0) {
        setImportStatus("No DETAILED_FUTURE_REGEN lines found in that file.");
      } else {
        setRegenQueue((prev) => [...prev, ...parsed]);
        setImportStatus(`Imported ${parsed.length} regen${parsed.length === 1 ? "" : "s"} into the queue.`);
      }
      setTimeout(() => setImportStatus(""), 3500);
    } catch (err) {
      setImportStatus(`Import failed: ${err.message}`);
      setTimeout(() => setImportStatus(""), 3500);
    }
  };

  const removeFromQueue = (id) => setRegenQueue((prev) => prev.filter((item) => item.id !== id));

  const editQueuedItem = (item) => {
    setRData({ ...item.data });
    setFaceUrl(item.faceUrl || null);
    setFaceCloudflareUrl(item.faceCloudflareUrl || null);
    setRegenQueue((prev) => prev.filter((q) => q.id !== item.id));
  };

  const clearQueue = () => setRegenQueue([]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      alert("Copy failed: " + err.message);
    }
  };

  const copyQueueCode = async () => {
    try {
      const allCommands = regenQueue.map((item) => item.command).join("\r\n");
      await navigator.clipboard.writeText(allCommands);
      setCopiedQueue(true);
      setTimeout(() => setCopiedQueue(false), 1800);
    } catch (err) {
      alert("Copy failed: " + err.message);
    }
  };

  const getExportItems = () => {
    if (regenQueue.length > 0) return regenQueue;
    const displayName =
      `${rData.firstName} ${rData.lastName}`.trim() || rData.commonName.trim() || "regen";
    return [{ id: "single", displayName, data: rData, command: currentCommand, faceUrl, faceCloudflareUrl }];
  };

  const downloadRegenEdt = () => {
    const items = getExportItems();
    const isBatch = regenQueue.length > 0;
    const fname = isBatch
      ? "fm27_regens"
      : (rData.firstName || "regen").toLowerCase().replace(/[^a-z0-9]/g, "_");
    const content = `# FM27 Console Creator\r\n${items.map((i) => i.command).join("\r\n")}`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fname}.edt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadRegenZip = async () => {
    setZipLoading(true);
    try {
      const zip = new JSZip();
      const items = getExportItems();
      const isBatch = regenQueue.length > 0;
      const baseName = isBatch
        ? "fm27_regens"
        : (rData.firstName || "regen").toLowerCase().replace(/[^a-z0-9]/g, "_");

      const edtContent = `# FM27 Console Creator\r\n${items.map((i) => i.command).join("\r\n")}`;
      zip.file(`${baseName}.edt`, edtContent);

      const itemsWithFaces = items.filter((i) => i.faceCloudflareUrl || i.faceUrl);
      if (itemsWithFaces.length > 0) {
        const imgFolder = zip.folder("graphics").folder(baseName).folder("faces");
        const mapLines = [];

        for (let idx = 0; idx < itemsWithFaces.length; idx++) {
          const item = itemsWithFaces[idx];
          const safeName =
            item.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") ||
            `regen_${idx + 1}`;
          const fileStem = isBatch ? `${String(idx + 1).padStart(2, "0")}_${safeName}` : `${safeName}_face`;
          const placeholderId = `UNIQUE_ID_${safeName.toUpperCase()}`;

          try {
            const response = await fetch(item.faceCloudflareUrl || item.faceUrl);
            if (response.ok) {
              const faceBlob = await response.blob();
              imgFolder.file(`${fileStem}.png`, faceBlob);
              mapLines.push(
                `\t\t<record from="${fileStem}" to="graphics/pictures/person/${placeholderId}/portrait"/>`
              );
            }
          } catch (err) {
            console.error(`Failed to add face for ${item.displayName}:`, err);
          }
        }

        if (mapLines.length > 0) {
          const xml = `<record>\n\t<boolean id="preload" value="false"/>\n\t<boolean id="amap" value="false"/>\n\t<list id="maps">\n${mapLines.join("\n")}\n\t</list>\n</record>`;
          imgFolder.file("config.xml", xml);
        }
      }

      zip.file(
        "ReadMe.txt",
        `FM27 CONSOLE CREATOR - INSTALL GUIDE\n\n1. EDT: Put .edt file in ${FM_DB_PATH}\\edt\\permanent\n2. GRAPHICS: Put graphics folder in [User]${FM_DOCS_PATH}\n3. Once your regen(s) spawn in-game, replace each UNIQUE_ID_* placeholder in config.xml with the player's Unique ID and reload skin.`
      );

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `FM27_${baseName}.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("ZIP Error: " + e.message);
    } finally {
      setZipLoading(false);
    }
  };

  const getSkinToneDescription = () => {
    const tone = parseInt(rData.skinTone, 10);
    const bucket = tone <= 5 ? "1-5" : tone <= 10 ? "6-10" : tone <= 15 ? "11-15" : "16-20";
    return (SKIN_TONE_DESCRIPTIONS[rData.ethnicity] || SKIN_TONE_DESCRIPTIONS[""])[bucket];
  };

  const getSkinColor = () => {
    const skinTone = parseInt(rData.skinTone, 10);
    const c = ETHNICITY_COLORS[rData.ethnicity] || ETHNICITY_COLORS[""];
    let sat, light;
    if (skinTone <= 5) {
      const p = (skinTone - 1) / 4;
      sat = c.satRange[0];
      light = c.lightRange[0] - (p * (c.lightRange[0] - c.lightRange[1])) / 2;
    } else if (skinTone <= 10) {
      const p = (skinTone - 6) / 4;
      sat = c.satRange[1];
      light = c.lightRange[1] - (p * (c.lightRange[1] - c.lightRange[2])) / 2;
    } else if (skinTone <= 15) {
      const p = (skinTone - 11) / 4;
      sat = c.satRange[2];
      light = c.lightRange[2] - (p * (c.lightRange[2] - c.lightRange[3])) / 2;
    } else {
      const p = (skinTone - 16) / 4;
      sat = c.satRange[3];
      light = c.lightRange[3] - p * 5;
    }
    return `hsl(${c.hue}, ${sat}%, ${light}%)`;
  };

  const generateFace = async () => {
    if (!pollinationsKey) {
      onConnectPollinations();
      return;
    }

    setFaceLoading(true);
    const birthYear = rData.dobRandom ? 2011 : parseInt(rData.dobInput.split("-")[0], 10);
    const age = Math.max(15, FM_YEAR - birthYear);

    const ethnicityMap = {
      "0": "Northern European and Caucasian",
      "1": "Mediterranean and Southern European",
      "2": "North African and Middle Eastern",
      "3": "African and Sub-Saharan",
      "4": "South Asian and Indian subcontinent",
      "5": "Southeast Asian",
      "9": "Mixed ethnicity",
      "10": "East Asian",
      "": "diverse"
    };

    const hairColorMap = {
      "1": "blonde hair",
      "2": "light brown hair",
      "3": "dark brown hair",
      "4": "red ginger hair",
      "5": "black hair",
      "7": "bald shaved head",
      "": "natural hair color"
    };

    const ethnicityDesc = ethnicityMap[rData.ethnicity] || "diverse";
    const hairDesc = hairColorMap[rData.hairColour] || "natural hair color";
    const skinDesc = getSkinToneDescription();
    const nationality = rData.nationRandom
      ? "international"
      : nationsData.find((n) => n.id === rData.nation)?.name || "international";
    const haircutDesc = rData.haircut ? `, ${rData.haircut}` : "";

    const desc = `A hyper-realistic, medium-shot studio portrait of a ${age} years old, professional ${rData.gender.toLowerCase()} soccer player of ${ethnicityDesc} descent from ${nationality} with ${skinDesc} looking directly at the camera. ${hairDesc}${haircutDesc}. Wearing a soccer jersey with realistic fabric texture, mesh details, and subtle stitching. The lighting is professional cinematic studio lighting: a soft key light from the front-left to define facial features, and a cool rim light backlighting the hair to separate them from the background. The skin texture is imperfect and highly detailed: visible pores, slight skin tone variations, minute stubble or peach fuzz, and natural subsurface scattering. No plastic smoothness. Expression is focused and neutral-positive. The background is a plain, solid neutral grey, out of focus. Shot on a Sony A7R IV, 85mm portrait lens, f/1.8, sharp focus on the eyes, 8k resolution, raw photo quality, Fujifilm color science.`;
    const negativePrompt = "3d render, cgi, cartoon, anime, illustration, painting, drawing, plastic skin, wax doll, smooth skin, low quality, blurry, distorted, bad anatomy, deformed, ugly, cross-eyed, strabismus, squinting, lazy eye, asymmetric eyes, malformed pupils, zombie, dead eyes, watermark, text, signature";

    try {
      const randomSeed = Math.floor(Math.random() * 2147483647);
      const model = VALID_AI_MODELS.includes(rData.aiModel) ? rData.aiModel : "flux";
      const proxyUrl = `${PROXY_URL}/api?prompt=${encodeURIComponent(desc)}&negative_prompt=${encodeURIComponent(negativePrompt)}&model=${encodeURIComponent(model)}&width=1024&height=1024&nologo=true&safe=false&quality=hd&seed=${randomSeed}`;

      const response = await fetch(proxyUrl, {
        headers: { Authorization: `Bearer ${pollinationsKey}` }
      });

      if (!response.ok) {
        const msg = await response.text();
        throw new Error(msg || `HTTP ${response.status}`);
      }

      const blob = await response.blob();
      setFaceUrl(URL.createObjectURL(blob));
      setFaceCloudflareUrl(null);

      try {
        const cloudflareUrl = await uploadImageToCloudflare(
          blob,
          `${rData.firstName || "regen"}_${rData.lastName || "face"}.png`
        );
        setFaceCloudflareUrl(cloudflareUrl);
      } catch (err) {
        console.error("Cloudflare cutout upload failed:", err);
      }
    } catch (e) {
      alert("Face Gen Error: " + e.message);
    } finally {
      setFaceLoading(false);
    }
  };

  const downloadFace = async () => {
    try {
      const response = await fetch(faceCloudflareUrl || faceUrl);
      const blob = await response.blob();
      const zip = new JSZip();
      const tempId = `newgen_${Date.now()}`;
      const imgFolder = zip.folder("graphics").folder("newgens").folder("faces");
      imgFolder.file(`${tempId}.png`, blob);
      imgFolder.file(
        "config.xml",
        `<record>\n\t<boolean id="preload" value="false"/>\n\t<boolean id="amap" value="false"/>\n\t<list id="maps">\n\t\t<record from="${tempId}" to="graphics/pictures/person/PLAYER_UNIQUE_ID/portrait"/>\n\t</list>\n</record>`
      );
      imgFolder.file(
        "ReadMe.txt",
        `FM27 PORTRAIT PACK\n\n1. Extract the graphics folder to [User]${FM_DOCS_PATH}\n2. Replace PLAYER_UNIQUE_ID in config.xml with your player's Unique ID.\n3. Reload skin in FM27.`
      );

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `FM27_Portrait_${tempId}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Download failed: " + err.message);
    }
  };

  const skinColor = getSkinColor();

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Form & Queue */}
      <div className="lg:col-span-7 space-y-5">
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {[
            { id: "personal", label: "Personal", icon: "user" },
            { id: "appearance", label: "Appearance", icon: "palette" },
            { id: "football", label: "Football", icon: "futbol" }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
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

        {activeTab === "personal" && (
          <div className={`${cardClass} space-y-4`}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>First Name</label>
                <input type="text" value={rData.firstName} onChange={(e) => updateRData("firstName", e.target.value)} placeholder="e.g., Robin" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Last Name</label>
                <input type="text" value={rData.lastName} onChange={(e) => updateRData("lastName", e.target.value)} placeholder="e.g., van Dijk" className={inputClass} />
              </div>
            </div>

            <div>
              <label className={labelClass}>Common Name / Nickname (Optional)</label>
              <input type="text" value={rData.commonName} onChange={(e) => updateRData("commonName", e.target.value)} placeholder="Optional" className={inputClass} />
            </div>

            <div className="grid sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className={labelClass}>Date of Birth</label>
                <input type="date" value={rData.dobInput} disabled={rData.dobRandom} onChange={(e) => updateRData("dobInput", e.target.value)} className={inputClass} />
              </div>
              <label className="flex items-center gap-2.5 h-[42px] px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 cursor-pointer">
                <input type="checkbox" checked={rData.dobRandom} onChange={(e) => updateRData("dobRandom", e.target.checked)} className="accent-emerald-500" />
                Random Date
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className={labelClass}>Nationality</label>
                <select value={rData.nation} disabled={rData.nationRandom} onChange={(e) => updateRData("nation", e.target.value)} className={inputClass}>
                  {nationsData.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2.5 h-[42px] px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 cursor-pointer">
                <input type="checkbox" checked={rData.nationRandom} onChange={(e) => updateRData("nationRandom", e.target.checked)} className="accent-emerald-500" />
                Random Nation
              </label>
            </div>

            <div>
              <label className={labelClass}>City of Birth</label>
              <input type="text" value={rData.birthCity} onChange={(e) => updateRData("birthCity", e.target.value)} placeholder="e.g., Amsterdam" className={inputClass} />
            </div>

            <IdLookupField
              label="Favourite Club ID"
              value={rData.favTeam}
              onChange={(e) => updateRData("favTeam", e.target.value)}
              placeholder="Search club or enter ID"
              name="favTeam"
            />
          </div>
        )}

        {activeTab === "appearance" && (
          <div className={`${cardClass} space-y-4`}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Ethnicity</label>
                <select value={rData.ethnicity} onChange={(e) => updateRData("ethnicity", e.target.value)} className={inputClass}>
                  <option value="">Random</option>
                  <option value="0">Northern European & Caucasian</option>
                  <option value="1">Mediterranean & Southern European</option>
                  <option value="2">North African & Middle Eastern</option>
                  <option value="3">African & Sub-Saharan</option>
                  <option value="4">South Asian</option>
                  <option value="5">Southeast Asian</option>
                  <option value="9">Mixed Ethnicity</option>
                  <option value="10">East Asian</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Hair Colour</label>
                <select value={rData.hairColour} onChange={(e) => updateRData("hairColour", e.target.value)} className={inputClass}>
                  <option value="">Random</option>
                  <option value="1">Blond</option>
                  <option value="2">Light Brown</option>
                  <option value="3">Dark Brown</option>
                  <option value="4">Red</option>
                  <option value="5">Black</option>
                  <option value="7">Bald</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-zinc-400">Skin Tone ({rData.skinTone})</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500">{getSkinToneDescription()}</span>
                  <span className="w-4 h-4 rounded-full border border-zinc-600" style={{ backgroundColor: skinColor }} />
                </div>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                value={rData.skinTone}
                onChange={(e) => updateRData("skinTone", e.target.value)}
                disabled={rData.skinToneRandom}
                style={{
                  background: `linear-gradient(to right, ${skinColor} 0%, ${skinColor} ${((rData.skinTone - 1) / 19) * 100}%, #27272a ${((rData.skinTone - 1) / 19) * 100}%, #27272a 100%)`,
                  "--thumb-color": skinColor
                }}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer skin-tone-slider disabled:opacity-40"
              />
              <label className="inline-flex items-center gap-2 text-xs text-zinc-400 mt-2 cursor-pointer">
                <input type="checkbox" checked={rData.skinToneRandom} onChange={(e) => updateRData("skinToneRandom", e.target.checked)} className="accent-emerald-500" />
                Random Skin Tone
              </label>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Height (cm)</label>
                <input type="number" value={rData.height} onChange={(e) => updateRData("height", e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Weight (kg)</label>
                <input type="number" value={rData.weight} onChange={(e) => updateRData("weight", e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Gender</label>
                <select value={rData.gender} onChange={(e) => updateRData("gender", e.target.value)} className={inputClass}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelClass}>Haircut (AI Portrait Only)</label>
              <input
                type="text"
                value={rData.haircut}
                onChange={(e) => updateRData("haircut", e.target.value)}
                placeholder="e.g., short fade, long ponytail, curly afro"
                className={inputClass}
              />
            </div>
          </div>
        )}

        {activeTab === "football" && (
          <div className={`${cardClass} space-y-4`}>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Position</label>
                <select value={rData.position} onChange={(e) => updateRData("position", e.target.value)} className={inputClass}>
                  <option value="">Random</option>
                  <optgroup label="Goalkeeper">
                    <option value="GOALKEEPER">Goalkeeper (GK)</option>
                  </optgroup>
                  <optgroup label="Defence">
                    <option value="DEFENDER_LEFT_SIDE">Left Back (DL)</option>
                    <option value="DEFENDER_CENTRAL">Centre Back (DC)</option>
                    <option value="DEFENDER_RIGHT_SIDE">Right Back (DR)</option>
                  </optgroup>
                  <optgroup label="Midfield">
                    <option value="MIDFIELDER_LEFT_SIDE">Left Mid (ML)</option>
                    <option value="MIDFIELDER_CENTRAL">Centre Mid (MC)</option>
                    <option value="MIDFIELDER_RIGHT_SIDE">Right Mid (MR)</option>
                  </optgroup>
                  <optgroup label="Attacking Mid">
                    <option value="ATTACKING_MIDFIELDER_LEFT_SIDE">Left Winger (AML)</option>
                    <option value="ATTACKING_MIDFIELDER_CENTRAL">Attacking Mid (AMC)</option>
                    <option value="ATTACKING_MIDFIELDER_RIGHT_SIDE">Right Winger (AMR)</option>
                  </optgroup>
                  <optgroup label="Attack">
                    <option value="ATTACKER_CENTRAL">Striker (ST)</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className={labelClass}>Preferred Foot</label>
                <select value={rData.foot} onChange={(e) => updateRData("foot", e.target.value)} className={inputClass}>
                  <option value="">Random</option>
                  <option value="0">Right Only</option>
                  <option value="1">Left Only</option>
                  <option value="3">Right (Left Weak)</option>
                  <option value="2">Left (Right Weak)</option>
                  <option value="4">Both</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Current Ability (1-200)</label>
                <input type="number" min="1" max="200" value={rData.ca} onChange={(e) => updateRData("ca", e.target.value)} className={inputClass} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-zinc-400">Potential Ability</label>
                  <button
                    type="button"
                    onClick={() => updateRData("paMode", rData.paMode === "dynamic" ? "custom" : "dynamic")}
                    className="text-[11px] px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                  >
                    Switch to {rData.paMode === "dynamic" ? "Custom" : "Dynamic"}
                  </button>
                </div>
                {rData.paMode === "dynamic" ? (
                  <select value={rData.pa_dynamic} onChange={(e) => updateRData("pa_dynamic", e.target.value)} className={inputClass}>
                    <option value="-10">170-200 (World Class)</option>
                    <option value="-95">160-190</option>
                    <option value="-9">150-180</option>
                    <option value="-85">140-170</option>
                    <option value="-8">130-160</option>
                  </select>
                ) : (
                  <input type="number" min="1" max="200" value={rData.pa_custom} onChange={(e) => updateRData("pa_custom", e.target.value)} className={inputClass} />
                )}
              </div>
            </div>

            <IdLookupField
              label="Target Club ID (Youth Intake)"
              value={rData.clubId}
              onChange={(e) => updateRData("clubId", e.target.value)}
              placeholder="Search club or enter ID"
              name="clubId"
            />
          </div>
        )}

        {/* Regen Queue */}
        {regenQueue.length > 0 && (
          <div className={`${cardClass} space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Regen Queue ({regenQueue.length})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyQueueCode}
                  className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5 transition-colors"
                >
                  <Icon name={copiedQueue ? "check" : "copy"} className={copiedQueue ? "text-emerald-400" : ""} />
                  {copiedQueue ? "Copied All" : "Copy All"}
                </button>
                <button
                  type="button"
                  onClick={clearQueue}
                  className="text-xs px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {regenQueue.map((item) => {
                const thumb = item.faceCloudflareUrl || item.faceUrl;
                const paLabel = item.data.paMode === "dynamic" ? item.data.pa_dynamic : item.data.pa_custom;
                return (
                  <div key={item.id} className="flex items-center justify-between gap-3 bg-zinc-950 border border-zinc-800 rounded-xl p-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {thumb ? (
                        <img src={thumb} alt={item.displayName} className="w-10 h-10 rounded-lg object-cover border border-zinc-800 shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-600 shrink-0">
                          <Icon name="user" className="text-xs" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-zinc-100 truncate">{item.displayName}</div>
                        <div className="text-xs text-zinc-400">
                          {formatPositionShort(item.data.position)} · CA {item.data.ca} / PA {paLabel}
                          {item.data.clubId ? ` · Club #${item.data.clubId}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => editQueuedItem(item)}
                        title="Load back into editor"
                        className="w-7 h-7 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 flex items-center justify-center text-xs transition-colors"
                      >
                        <Icon name="pen" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromQueue(item.id)}
                        title="Remove from queue"
                        className="w-7 h-7 rounded-lg bg-zinc-900 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 flex items-center justify-center text-xs transition-colors"
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Preview Code */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">EDT Command Preview</h3>
            <button
              type="button"
              onClick={copyCode}
              className="text-xs px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5 transition-colors"
            >
              <Icon name={copied ? "check" : "copy"} className={copied ? "text-emerald-400" : ""} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 text-xs font-mono text-emerald-300/90 break-all leading-relaxed">
            {currentCommand}
          </div>
        </div>

        {/* Install Guide */}
        <details className={`${cardClass} group`}>
          <summary className="text-sm font-semibold text-zinc-200 cursor-pointer list-none flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Icon name="circle-info" className="text-emerald-400" />
              FM27 Install Guide
            </span>
            <Icon name="chevron-down" className="text-xs text-zinc-500 group-open:rotate-180 transition-transform" />
          </summary>
          <ol className="mt-3 space-y-2 text-xs text-zinc-400 list-decimal list-inside">
            <li>Place the <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.edt</code> file in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">{FM_DB_PATH}\edt\permanent</code></li>
            <li>Start a new career. Your player(s) will spawn during Youth Intake.</li>
            <li>For AI portraits, extract <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">graphics</code> to <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">{FM_DOCS_PATH}</code>, replace each <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">UNIQUE_ID_*</code> in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">config.xml</code> once they appear in-game, and reload your skin.</li>
          </ol>
        </details>
      </div>

      {/* Right Column: Portrait & Export */}
      <div className="lg:col-span-5 space-y-5">
        <div className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">AI Face Generator</h3>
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

          <div className="aspect-square max-w-[260px] mx-auto rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center">
            {faceCloudflareUrl || faceUrl ? (
              <img src={faceCloudflareUrl || faceUrl} alt="Generated player face" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center text-zinc-600 p-6">
                <Icon name="user" size={40} className="mb-2 opacity-40" />
                <p className="text-xs">Portrait preview</p>
              </div>
            )}
          </div>

          <div>
            <label className={labelClass}>AI Model</label>
            <select value={rData.aiModel} onChange={(e) => updateRData("aiModel", e.target.value)} className={inputClass}>
              <option value="flux">Flux Schnell (Cheap) - Recommended</option>
              <option value="nanobanana-pro">NanoBanana Pro (Expensive)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={generateFace}
            disabled={faceLoading}
            className="w-full bg-zinc-100 hover:bg-white text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {faceLoading ? (
              <><div className="spinner" /> Generating...</>
            ) : pollinationsKey ? (
              <><Icon name="wand-magic-sparkles" /> Generate Face</>
            ) : (
              <><Icon name="plug" /> Connect Pollinations to Generate</>
            )}
          </button>

          {(faceCloudflareUrl || faceUrl) && (
            <button
              type="button"
              onClick={downloadFace}
              className="w-full text-xs text-zinc-400 hover:text-zinc-200 py-1.5 transition-colors"
            >
              Download Portrait Pack Only
            </button>
          )}
        </div>

        <div className={`${cardClass} space-y-2.5`}>
          <input ref={fileInputRef} type="file" accept=".edt,.txt" onChange={handleImportEdt} className="hidden" />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={addToQueue}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Icon name={addedNotification ? "check" : "plus"} className={addedNotification ? "text-emerald-400" : ""} />
              {addedNotification ? "Added!" : "Add to Queue"}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Icon name="file-import" />
              Import .EDT
            </button>
          </div>

          {importStatus && (
            <div className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2 text-center">
              {importStatus}
            </div>
          )}

          <button
            type="button"
            onClick={downloadRegenZip}
            disabled={zipLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {zipLoading ? (
              "Packaging..."
            ) : regenQueue.length > 0 ? (
              <><Icon name="download" /> Download Queue ZIP ({regenQueue.length})</>
            ) : (
              <><Icon name="download" /> Download Full ZIP</>
            )}
          </button>

          <button
            type="button"
            onClick={downloadRegenEdt}
            className="w-full bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Icon name="file-lines" />
            {regenQueue.length > 0 ? `Download Queue .EDT (${regenQueue.length})` : ".EDT Only"}
          </button>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={saveSettings}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Icon name={saveNotification ? "check" : "floppy-disk"} className={saveNotification ? "text-emerald-400" : ""} />
              {saveNotification ? "Saved!" : "Save Defaults"}
            </button>
            <button
              type="button"
              onClick={resetToDefaults}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Icon name="rotate-left" />
              Reset Form
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}