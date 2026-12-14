import { useState, useRef } from "react";
import JSZip from "jszip";
import Icon from "./Icon.jsx";
import InfoTooltip from "./InfoTooltip.jsx";
import IdLookupField from "./IdLookupField.jsx";
import { nationsData } from "../data/nations.js";
import { FM_DB_PATH, cardClass, inputClass, labelClass } from "../data/constants.js";
import { buildDbInstallBat, buildDbUninstallBat } from "../utils/installBat.js";

const parseBulkList = (raw) =>
  raw
    .split(/[\r\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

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

export default function ImmersionCustomizer() {
  const [activeTab, setActiveTab] = useState("adjectives");
  const [rules, setRules] = useState([]);
  const [fileName, setFileName] = useState("fm27_immersion");
  const [copied, setCopied] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const fileInputRef = useRef(null);

  // Adjectives (.edt)
  const [posAdjInput, setPosAdjInput] = useState("");
  const [negAdjInput, setNegAdjInput] = useState("");

  // Name Filters (.lnc)
  const [blockedNamesInput, setBlockedNamesInput] = useState("");
  const [blockedTeamsInput, setBlockedTeamsInput] = useState("");
  const [swearWordsInput, setSwearWordsInput] = useState("");

  // National Teams & Pics (.lnc)
  const [ntNationId, setNtNationId] = useState("771");
  const [ntFlag, setNtFlag] = useState("0");
  const [disablePicId, setDisablePicId] = useState("");
  const [disablePicLabel, setDisablePicLabel] = useState("");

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
  const handleAddAdjectives = (type) => {
    const raw = type === "POSITIVE_ADJECTIVES" ? posAdjInput : negAdjInput;
    const words = parseBulkList(raw).map((w) => w.toLowerCase().replace(/"/g, ""));
    if (!words.length) return alert("Enter at least one adjective.");

    const label = type === "POSITIVE_ADJECTIVES" ? "Positive" : "Negative";
    addRules(
      words.map((word) => ({
        fileType: "edt",
        category: label,
        summary: `${label}: "${word}"`,
        command: `"${type}" "${word}"`,
        experimental: false
      }))
    );

    if (type === "POSITIVE_ADJECTIVES") setPosAdjInput("");
    else setNegAdjInput("");
  };

  const handleAddFilterList = (cmd, category, raw, clearFn) => {
    const entries = parseBulkList(raw).map((w) => w.replace(/"/g, ""));
    if (!entries.length) return alert("Enter at least one name or word.");

    addRules(
      entries.map((entry) => ({
        fileType: "lnc",
        category,
        summary: `${category}: "${entry}"`,
        command: `"${cmd}"\t"${entry}"`,
        experimental: true
      }))
    );
    clearFn("");
  };

  const handleAddFakeNationalTeam = (nationIdOverride, flagOverride) => {
    const id = parseInt(nationIdOverride ?? ntNationId, 10);
    const flag = flagOverride ?? ntFlag;
    if (!id) return alert("Select a valid nation.");

    const nationName = nationsData.find((n) => n.id === String(id))?.name || `#${id}`;
    const actionLabel = flag === "0" ? "Real Players" : "Fake Greyed-Out";
    addRules([
      {
        fileType: "lnc",
        category: "Nat. Team",
        summary: `${nationName}: ${actionLabel}`,
        command: `"FAKE_NATIONAL_TEAM"\t${id}\t${flag}`,
        experimental: false
      }
    ]);
  };

  const handleAddDisablePics = () => {
    const id = parseInt(disablePicId, 10);
    if (!id) return alert("Enter a valid Club or Nation Unique ID.");
    const label = disablePicLabel || `#${id}`;
    addRules([
      {
        fileType: "lnc",
        category: "Portraits",
        summary: `Disable Pics: ${label}`,
        command: `"DISABLE_PLAYER_PICS"\t${id}`,
        experimental: false
      }
    ]);
    setDisablePicId("");
    setDisablePicLabel("");
  };

  // --- Export / Import ---
  const edtRules = rules.filter((r) => r.fileType === "edt");
  const lncRules = rules.filter((r) => r.fileType === "lnc");

  const edtContent = edtRules.length
    ? `# FM27 Console Creator - Headline Adjectives (.edt)\r\n${edtRules.map((r) => r.command).join("\r\n")}`
    : "";

  const lncContent = lncRules.length
    ? `# FM27 Console Creator - Immersion & Filters (.lnc)\r\n${lncRules.map((r) => r.command).join("\r\n")}`
    : "";

  const previewText = (() => {
    if (!rules.length) return "# Add immersion or text rules on the left";
    const blocks = [];
    if (edtContent) blocks.push(edtContent);
    if (lncContent) blocks.push(lncContent);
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
    const safeName = (fileName || "fm27_immersion").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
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
      const safeName = (fileName || "fm27_immersion").toLowerCase().replace(/[^a-z0-9_-]/g, "_");

      if (edtContent) zip.file(`${safeName}.edt`, edtContent);
      if (lncContent) zip.file(`${safeName}.lnc`, lncContent);

      const steps = [];
      if (edtContent) {
        steps.push(`1. Place ${safeName}.edt in ${FM_DB_PATH}\\edt\\permanent (applies to new saves).`);
      }
      if (lncContent) {
        steps.push(
          `${steps.length + 1}. Place ${safeName}.lnc in ${FM_DB_PATH}\\lnc\\all (applies on game boot to both new and existing saves).`
        );
      }

      zip.file("ReadMe.txt", `FM27 CONSOLE CREATOR - IMMERSION & TEXT CUSTOMIZER\n\n${steps.join("\n")}`);

      const edtFiles = edtContent ? [`${safeName}.edt`] : [];
      const lncFiles = lncContent ? [`${safeName}.lnc`] : [];

      zip.file("Install_Files.bat", buildDbInstallBat({ edtFiles, lncFiles }));
      zip.file("Uninstall_Files.bat", buildDbUninstallBat({ edtFiles, lncFiles }));
      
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
      const isLncFile = file.name.toLowerCase().endsWith(".lnc");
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
          const fileType =
            cmdName === "POSITIVE_ADJECTIVES" || cmdName === "NEGATIVE_ADJECTIVES"
              ? "edt"
              : isLncFile ||
                cmdName === "BLOCKED_NAME" ||
                cmdName === "BLOCKED_TEAM_NAME" ||
                cmdName === "SWEAR_WORD" ||
                cmdName === "FAKE_NATIONAL_TEAM" ||
                cmdName === "DISABLE_PLAYER_PICS"
              ? "lnc"
              : "edt";
          return {
            fileType,
            category: "Imported",
            summary: cmdName,
            command: line,
            experimental: false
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
      {/* Left Column: Rule Builders */}
      <div className="lg:col-span-7 space-y-5">
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {[
            { id: "adjectives", label: "Headlines", icon: "newspaper" },
            { id: "filters", label: "Name Filters", icon: "filter" },
            { id: "national", label: "Nat. Teams & Pics", icon: "flag" }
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

        {/* TAB: HEADLINE ADJECTIVES (.EDT) */}
        {activeTab === "adjectives" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Positive Headline Adjectives"
                tooltip="Adds custom lowercase positive alliterative adjectives used in English news headlines (for example, 'amazing', 'admirable', 'unstoppable'). Separate multiple words with commas or new lines."
              />
              <div>
                <label className={labelClass}>Adjectives (comma or newline separated)</label>
                <textarea
                  rows={3}
                  value={posAdjInput}
                  onChange={(e) => setPosAdjInput(e.target.value)}
                  placeholder="e.g., clinical, electric, fearless, ruthless"
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() => handleAddAdjectives("POSITIVE_ADJECTIVES")}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Positive Adjectives (.EDT)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Negative Headline Adjectives"
                tooltip="Adds custom lowercase negative alliterative adjectives used in English news headlines (for example, 'abominable', 'appalling', 'chaotic'). Separate multiple words with commas or new lines."
              />
              <div>
                <label className={labelClass}>Adjectives (comma or newline separated)</label>
                <textarea
                  rows={3}
                  value={negAdjInput}
                  onChange={(e) => setNegAdjInput(e.target.value)}
                  placeholder="e.g., chaotic, clueless, dismal, toothless"
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() => handleAddAdjectives("NEGATIVE_ADJECTIVES")}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Negative Adjectives (.EDT)
              </button>
            </div>
          </div>
        )}

        {/* TAB: NAME FILTERS (.LNC) */}
        {activeTab === "filters" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Block Newgen Names (BLOCKED_NAME)"
                tooltip="Prevents specific personal names from being generated for newgens. Useful for filtering out repetitive or immersion-breaking names. Separate multiple names with commas or new lines."
                badge="Test in Save"
              />
              <div>
                <label className={labelClass}>Names to Block (comma or newline separated)</label>
                <textarea
                  rows={3}
                  value={blockedNamesInput}
                  onChange={(e) => setBlockedNamesInput(e.target.value)}
                  placeholder="e.g., Ivan, John"
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() => handleAddFilterList("BLOCKED_NAME", "Block Name", blockedNamesInput, setBlockedNamesInput)}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Blocked Names (.LNC)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Block Team Names (BLOCKED_TEAM_NAME)"
                tooltip="Prevents specific club or team names from being used in custom club creation."
                badge="Test in Save"
              />
              <div>
                <label className={labelClass}>Team Names to Block</label>
                <input
                  type="text"
                  value={blockedTeamsInput}
                  onChange={(e) => setBlockedTeamsInput(e.target.value)}
                  placeholder="e.g., ExampleFC, Test United"
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() => handleAddFilterList("BLOCKED_TEAM_NAME", "Block Team", blockedTeamsInput, setBlockedTeamsInput)}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Blocked Team Names (.LNC)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Profanity Filter Words (SWEAR_WORD)"
                tooltip="Adds words to FM's built-in profanity filter for manager and club naming."
                badge="Test in Save"
              />
              <div>
                <label className={labelClass}>Words to Filter</label>
                <input
                  type="text"
                  value={swearWordsInput}
                  onChange={(e) => setSwearWordsInput(e.target.value)}
                  placeholder="Comma separated words"
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() => handleAddFilterList("SWEAR_WORD", "Swear Filter", swearWordsInput, setSwearWordsInput)}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Filter Words (.LNC)
              </button>
            </div>
          </div>
        )}

        {/* TAB: NATIONAL TEAMS & PICS (.LNC) */}
        {activeTab === "national" && (
          <div className="space-y-5">
            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="National Team Real Players Toggle"
                tooltip="Controls whether a national team calls up real database players (0) or greyed-out fake players (1). Works on existing saves after restarting FM27 Console and advancing to the next international call-up date."
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAddFakeNationalTeam("771", "0")}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 transition-colors"
                >
                  + Unlock Germany (771)
                </button>
                <button
                  type="button"
                  onClick={() => handleAddFakeNationalTeam("116", "0")}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 transition-colors"
                >
                  + Unlock Japan (116)
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Nation</label>
                  <select value={ntNationId} onChange={(e) => setNtNationId(e.target.value)} className={inputClass}>
                    {nationsData.map((n) => (
                      <option key={n.id} value={n.id}>{n.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Squad Mode</label>
                  <select value={ntFlag} onChange={(e) => setNtFlag(e.target.value)} className={inputClass}>
                    <option value="0">0 - Use Real Players</option>
                    <option value="1">1 - Use Fake Greyed-Out Players</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAddFakeNationalTeam()}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add National Team Rule (.LNC)
              </button>
            </div>

            <div className={`${cardClass} space-y-4`}>
              <SectionTitle
                title="Disable Licensed Player Portraits"
                tooltip="Hides licensed player portraits for a specific club or national team using its Unique ID. Works on existing saves after restarting the game."
              />
              <IdLookupField
                label="Club (or enter Nation Unique ID directly)"
                value={disablePicId}
                onChange={(e) => {
                  setDisablePicId(e.target.value);
                  if (!e.target.value) setDisablePicLabel("");
                }}
                onSelectClub={(c) => setDisablePicLabel(c.name)}
                placeholder="Search club or enter Club/Nation ID"
                name="disablePicId"
              />
              <button
                type="button"
                onClick={handleAddDisablePics}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name="plus" /> Add Disable Portraits Rule (.LNC)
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
                Immersion Queue ({rules.length})
              </h3>
              <InfoTooltip text="Adjectives export to .edt (new saves) while Name Filters, National Teams, and Portrait toggles export to .lnc (new and existing saves)." />
            </div>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept=".edt,.lnc,.txt" onChange={handleImport} className="hidden" />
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
              No immersion rules added yet. Build one on the left or import an existing `.edt` / `.lnc` file.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {rules.map((rule) => (
                <div key={rule.id} className="flex items-start justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold uppercase ${
                          rule.fileType === "lnc"
                            ? "bg-purple-500/15 text-purple-400"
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
              placeholder="fm27_immersion"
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
              onClick={() => downloadSingleFile(lncContent, "lnc")}
              disabled={!lncRules.length}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 py-2.5 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
            >
              <Icon name="file-lines" /> .LNC ({lncRules.length})
            </button>
          </div>
        </div>

        <div className={`${cardClass} space-y-2`}>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">How to Use</h4>
          <ol className="text-xs text-zinc-400 space-y-1.5 list-decimal list-inside">
            <li>Place <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.edt</code> files in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\edt\permanent</code> (new saves only).</li>
            <li>Place <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">.lnc</code> files in <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded break-all">{FM_DB_PATH}\lnc\all</code> (works on existing and new saves after restarting FM27 Console).</li>
          </ol>
        </div>
      </div>
    </div>
  );
}