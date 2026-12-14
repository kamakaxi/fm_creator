import Icon from "./Icon.jsx";
import { cardClass } from "../data/constants.js";

export default function HomePage({
  onNavigate,
  pollinationsKey,
  onConnectPollinations
}) {
  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-zinc-900/70 border border-zinc-800/90 rounded-3xl p-6 sm:p-10">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <Icon name="futbol" className="text-[11px]" />
            Built for Football Manager 27 Console (PC)
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
            Custom players, squads, and mod packs without the Pre-Game Editor.
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            FM27 Console does not include the full PC Pre-Game Editor, but the game still reads native{" "}
            <code className="text-emerald-400 bg-zinc-950 px-1.5 py-0.5 rounded text-xs">.edt</code>,{" "}
            <code className="text-sky-400 bg-zinc-950 px-1.5 py-0.5 rounded text-xs">.ddt</code>, and{" "}
            <code className="text-purple-400 bg-zinc-950 px-1.5 py-0.5 rounded text-xs">.lnc</code>{" "}
            database files. This tool lets you build them visually in your browser and install them in one click.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate("templates")}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-5 rounded-xl text-sm flex items-center gap-2 transition-colors"
            >
              <Icon name="layer-group" className="text-xs" />
              Browse Templates
            </button>
            <button
              type="button"
              onClick={() => onNavigate("tweaker")}
              className="bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-semibold py-2.5 px-5 rounded-xl text-sm flex items-center gap-2 transition-colors"
            >
              <Icon name="sliders" className="text-xs" />
              Open Save Tweaker
            </button>
          </div>
        </div>
      </section>

      {/* What You Can Build */}
      <section className="grid md:grid-cols-3 gap-5">
        <div className={`${cardClass} space-y-2.5`}>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Icon name="user-plus" className="text-sm" />
          </div>
          <h2 className="text-sm font-semibold text-white">Dedicated Templates</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Create custom regens with exact stats, appearance, and transparent portraits, or filter 60,000+ clubs to retain players from inactive leagues.
          </p>
        </div>

        <div className={`${cardClass} space-y-2.5`}>
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
            <Icon name="sliders" className="text-sm" />
          </div>
          <h2 className="text-sm font-semibold text-white">All-in-One Save Tweaker</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Search and stack club takeovers, transfers, loans, embargoes, and mid-save safe rebrands into a single custom mod pack.
          </p>
        </div>

        <div className={`${cardClass} space-y-2.5`}>
          <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
            <Icon name="download" className="text-sm" />
          </div>
          <h2 className="text-sm font-semibold text-white">1-Click Windows Installers</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Every ZIP includes an <code className="text-zinc-300">Install_Files.bat</code> and{" "}
            <code className="text-zinc-300">Uninstall_Files.bat</code> that locate your FM27 Console folder and place each file where it belongs.
          </p>
        </div>
      </section>

      {/* Pollinations AI Section */}
      <section className={`${cardClass} flex flex-col md:flex-row md:items-center justify-between gap-6`}>
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              AI Portraits via Pollinations
            </span>
            {pollinationsKey && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Connected
              </span>
            )}
          </div>
          <h2 className="text-base font-semibold text-white">
            Optional AI face generation, transparent cutouts in your browser
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            The Regen Creator uses{" "}
            <a
              href="https://pollinations.ai/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:underline"
            >
              Pollinations AI
            </a>{" "}
            (Flux Schnell or NanoBanana Pro) to generate realistic headshots matching your player's age, nationality, build, and hairstyle. Background removal runs locally in your browser so every portrait exports as a clean 512x512 transparent PNG. Connecting a Pollinations account is completely optional: all database tools work without it.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!pollinationsKey ? (
            <button
              type="button"
              onClick={onConnectPollinations}
              className="bg-zinc-100 hover:bg-white text-zinc-950 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center gap-2 transition-colors"
            >
              <Icon name="plug" /> Connect Pollinations
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate("regen")}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center gap-2 transition-colors"
            >
              <Icon name="wand-magic-sparkles" /> Open Regen Creator
            </button>
          )}
        </div>
      </section>
    </div>
  );
}