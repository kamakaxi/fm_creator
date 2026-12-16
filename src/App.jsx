import { useState, useEffect } from "react";
import Icon from "./components/Icon.jsx";
import Modal from "./components/Modal.jsx";
import HomePage from "./components/HomePage.jsx";
import TemplatesHub from "./components/TemplatesHub.jsx";
import SaveTweaker from "./components/SaveTweaker.jsx";
import RegenCreator from "./components/RegenCreator.jsx";
import RetainPlayersCreator from "./components/RetainPlayersCreator.jsx";
import ClubCreator from "./components/ClubCreator.jsx";
import { VERSION } from "./data/constants.js";

const getViewFromHash = (hash) => {
  const route = hash.replace("#", "").split("?")[0];
  if (route === "templates") return "templates";
  if (route === "tweaker") return "tweaker";
  if (route === "regen") return "regen";
  if (route === "retain") return "retain";
  if (route === "club") return "club";
  return "home";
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
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#1e293b]/95 backdrop-blur border-b border-slate-700/90 shadow-md shadow-black/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          
          <button
            type="button"
            onClick={() => changeView("home")}
            className="flex flex-col items-start justify-center leading-none text-left hover:opacity-90 transition-opacity"
          >
            <img
              src="/logo.png"
              alt="FM27 Console Creator"
              className="h-6 w-auto object-contain"
            />
            <span className="text-[11px] font-bold tracking-tight mt-1">
              <span className="text-white">FM27 Console</span>{" "}
              <span className="text-emerald-400">Creator</span>
            </span>
          </button>

          <nav className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-700 rounded-xl">
            <button
              type="button"
              onClick={() => changeView("home")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "home"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => changeView("templates")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "templates" || view === "regen" || view === "retain" || view === "club"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
              }`}
            >
              Templates
            </button>
            <button
              type="button"
              onClick={() => changeView("tweaker")}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                view === "tweaker"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
              }`}
            >
              Save Tweaker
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
        {view !== "home" && (
          <div className="mb-6">
            {(view === "regen" || view === "retain" || view === "club") && (
              <button
                type="button"
                onClick={() => changeView("templates")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-emerald-400 mb-3 transition-colors"
              >
                <Icon name="arrow-left" className="text-[10px]" />
                Back to Templates
              </button>
            )}
            <h1 className="text-2xl font-bold text-white">
              {view === "templates"
                ? "Templates"
                : view === "regen"
                ? "Regen / Newgen Creator"
                : view === "retain"
                ? "Retain Players (.ddt)"
                : view === "club"
                ? "Club Creator"
                : "Save Tweaker"}
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              {view === "templates"
                ? "Pick a dedicated generator to build custom players, clubs, AI graphics, or database retention files."
                : view === "regen"
                ? "Build custom future players and transparent AI portraits for Football Manager 27 Console."
                : view === "retain"
                ? "Filter clubs and nationalities from the database to generate a retain_players.ddt file."
                : view === "club"
                ? "Overhaul any club's name, finances, division, and custom AI logo in one pack. Note: in-game kit and titlebar colors cannot be changed with these files."
                : "Search and combine club, transfer, name, and rule tweaks into one installable FM27 Console mod pack."}
            </p>
          </div>
        )}

        {view === "home" && (
          <HomePage
            onNavigate={changeView}
            pollinationsKey={pollinationsKey}
            onConnectPollinations={connectPollinations}
          />
        )}
        {view === "templates" && <TemplatesHub onSelectTemplate={changeView} />}
        {view === "regen" && (
          <RegenCreator
            pollinationsKey={pollinationsKey}
            onConnectPollinations={connectPollinations}
          />
        )}
        {view === "retain" && <RetainPlayersCreator />}
        {view === "club" && (
          <ClubCreator
            pollinationsKey={pollinationsKey}
            onConnectPollinations={connectPollinations}
          />
        )}
        {view === "tweaker" && <SaveTweaker />}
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
            <span>
              Logos by{" "}
              <a
                href="https://football-logos.cc/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-300 hover:text-emerald-400 underline underline-offset-2 transition-colors"
              >
                football-logos.cc
              </a>
            </span>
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