export const VERSION = "2.2.1";
export const FM_YEAR = 2027;
export const FM_DB_PATH = "\\XboxGames\\Football Manager 27 Console\\Content\\shared\\data\\database\\db\\2700";
export const FM_DOCS_PATH = "\\Documents\\Sports Interactive\\Football Manager 27 Console\\";
export const PROXY_URL = window.location.origin;

export const DEFAULT_REGEN_DATA = {
  firstName: "",
  lastName: "",
  commonName: "",
  dobInput: "2011-01-01",
  dobRandom: false,
  nation: "784",
  nationRandom: false,
  birthCity: "Amsterdam",
  skinTone: "10",
  skinToneRandom: false,
  ethnicity: "",
  hairColour: "1",
  haircut: "",
  jerseyColor: "",
  gender: "MALE",
  height: "175",
  weight: "68",
  foot: "3",
  position: "MIDFIELDER_CENTRAL",
  ca: "85",
  paMode: "dynamic",
  pa_dynamic: "-10",
  pa_custom: "170",
  clubId: "",
  favTeam: "",
  aiModel: "flux"
};

export const VALID_AI_MODELS = ["flux", "nanobanana-pro"];
export const DYNAMIC_PA_VALUES = ["-10", "-95", "-9", "-85", "-8"];

export const inputClass =
  "w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all disabled:opacity-50";
export const labelClass = "block text-xs font-medium text-zinc-400 mb-1.5";
export const cardClass = "bg-zinc-900/70 border border-zinc-800/90 rounded-2xl p-5";