import { useState, useEffect } from "react";
import Icon from "./components/Icon.jsx";
import Modal from "./components/Modal.jsx";
import RegenCreator from "./components/RegenCreator.jsx";
import RetainPlayersCreator from "./components/RetainPlayersCreator.jsx";
import ScenarioCreator from "./components/ScenarioCreator.jsx";
import RebrandStudio from "./components/RebrandStudio.jsx";
import TransfersSquadTweaker from "./components/TransfersSquadTweaker.jsx";
import ImmersionCustomizer from "./components/ImmersionCustomizer.jsx";
import { VERSION } from "./data/constants.js";

const getViewFromHash = (hash) => {
  const route = hash.replace("#", "").split("?")[0];
  if (route === "retain") return "retain";
  if (route === "scenario") return "scenario";
  if (route === "rebrand") return "rebrand";
  if (route === "transfers") return "transfers";
  if (route === "immersion") return "immersion";
  return "regen";
};

export default function App() {
  const [view, setView] = useState(getViewFromHash(window.location.hash));
  const [pollinationsKey, setPollinationsKey] = useState("");
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const connectPollinations = () => {
    const currentUrl = window.location.href.split("#")[0];
    window.location.href = `https://enter.pollinations.ai/authorize?redirect_url=${encodeURIComponent(currentUrl)}`;
  };

  const disconnectPollinations = () => {
    localStorage.removeItem("fm_pollinations_key");
    setPollinationsKey("");
  };

  const changeView = (newView) => {
  window.location.hash = newView;
  setView(newView);
  };

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const params = new URLSearchParams(hash);
    const apiKeyFromUrl = params.get("api_key");

    if (apiKeyFromUrl) {
      const isValidKey =
        /^[a-zA-Z0-9_-]+$/.test(apiKeyFromUrl) &&
        apiKeyFromUrl.length > 10 &&
        apiKeyFromUrl.length < 500;
      if (isValidKey) {
        localStorage.setItem("fm_pollinations_key", apiKeyFromUrl);
        setPollinationsKey(apiKeyFromUrl);
      }
      window.location.hash = "regen";
    } else {
      const saved = localStorage.getItem("fm_pollinations_key");
      if (saved) setPollinationsKey(saved);
    }

    const handleHashChange = () => setView(getViewFromHash(window.location.hash));
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950">
      <header className="sticky top-0 z-20 bg-zinc-950/85 backdrop-blur-xl border-b border-zinc-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <a
            href="#regen"
            onClick={(e) => {
              e.preventDefault();
              changeView("regen");
            }}
            className="flex flex-col items-start leading-none"
          >
            <img
              src="/logo.png"
              alt="FM27 Console Creator"
              className="h-7 w-auto object-contain"
            />
            <span className="text-[11px] font-bold tracking-wide mt-1">
              <span className="text-white">FM27 Console</span>{" "}
              <span className="text-emerald-400">Creator</span>
            </span>
          </a>

          <nav className="flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => changeView("regen")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "regen"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Regen Creator
            </button>
            <button
              type="button"
              onClick={() => changeView("retain")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "retain"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Retain Players
            </button>
            <button
              type="button"
              onClick={() => changeView("scenario")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "scenario"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Scenario Creator
            </button>
            <button
              type="button"
              onClick={() => changeView("rebrand")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "rebrand"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Rebrand Studio
            </button>
            <button
              type="button"
              onClick={() => changeView("transfers")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "transfers"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Transfers & Squad
            </button>
            <button
              type="button"
              onClick={() => changeView("immersion")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all ${
                view === "immersion"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Immersion
            </button>
          </nav>

          <div className="flex items-center gap-2">
            {pollinationsKey ? (
              <button
                type="button"
                onClick={disconnectPollinations}
                title="Disconnect Pollinations"
                className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-red-500/10 text-emerald-400 hover:text-red-400 border border-emerald-500/20 hover:border-red-500/30 transition-colors flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span className="hidden sm:inline">Pollinations</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={connectPollinations}
                className="text-xs px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 transition-colors"
              >
                Connect AI
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="w-8 h-8 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center text-xs transition-colors"
              title="About Pollinations AI"
            >
              <Icon name="question" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">
            {view === "regen"
              ? "Regen / Newgen Creator"
              : view === "retain"
              ? "Retain Players (.ddt)"
              : view === "scenario"
              ? "Club Scenario Creator (.edt)"
              : view === "rebrand"
              ? "Rebrand Studio (.lnc)"
              : view === "transfers"
              ? "Transfers & Squad Tweaker (.edt / .ddt)"
              : "Immersion & Text Customizer (.edt / .lnc)"}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {view === "regen"
              ? "Build custom future players and AI portraits for Football Manager 27 Console."
              : view === "retain"
              ? "Filter clubs from the database to generate a retain_players.ddt file for FM27 Console."
              : view === "scenario"
              ? "Create custom club scenarios, sugar daddies, team swaps, embargoes, and heritage rules for FM27 Console."
              : view === "rebrand"
              ? "Rename clubs, competitions, stadiums, awards, or players and customize club colors on existing or new saves."
              : view === "transfers"
              ? "Schedule future transfers and loans, assign players to clubs or national pools, and apply bans or player flags."
              : "Customize news headline adjectives, filter newgen names, toggle national team call-ups, and manage portrait visibility."}
          </p>
        </div>

        {view === "regen" && (
          <RegenCreator
            pollinationsKey={pollinationsKey}
            onConnectPollinations={connectPollinations}
          />
        )}
        {view === "retain" && <RetainPlayersCreator />}
        {view === "scenario" && <ScenarioCreator />}
        {view === "rebrand" && <RebrandStudio />}
        {view === "transfers" && <TransfersSquadTweaker />}
        {view === "immersion" && <ImmersionCustomizer />}
      </main>

      <footer className="border-t border-zinc-900 py-5 px-4 text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span>Made by SanneD · FM27 Console Creator</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
              v{VERSION}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a href="https://pollinations.ai/" target="_blank" rel="noopener noreferrer" className="hover:text-zinc-300 transition-colors">
              Pollinations AI
            </a>
            <a href="https://fmkitcreator.com/" target="_blank" rel="noopener noreferrer" className="hover:text-zinc-300 transition-colors">
              Kit Creator
            </a>
            <button type="button" onClick={() => setShowPrivacyModal(true)} className="hover:text-zinc-300 transition-colors">
              Privacy
            </button>
          </div>
        </div>
      </footer>

      <Modal isOpen={showHelpModal} onClose={() => setShowHelpModal(false)} title="Pollinations AI">
        <p>Pollinations AI powers the player face generator in FM27 Console Creator.</p>
        <p>
          Connect your Pollinations account to use your own credits. Your API key is stored locally in your browser's{" "}
          <code className="text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded">localStorage</code> and is only sent when generating a portrait.
        </p>
        <a href="https://pollinations.ai/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 text-xs font-medium">
          Visit pollinations.ai <Icon name="arrow-up-right-from-square" />
        </a>
      </Modal>

      <Modal isOpen={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} title="Privacy Notice">
        <p>This site uses no tracking cookies or analytics.</p>
        <p>
          <strong className="text-zinc-100">Local Storage:</strong> Used only on your device to save your Pollinations OAuth token and your default regen settings.
        </p>
        <p>
          <strong className="text-zinc-100">Third-Party Services:</strong> Pollinations AI handles portrait generation when connected.
        </p>
      </Modal>
    </div>
  );
}