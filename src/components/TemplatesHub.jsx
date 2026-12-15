import Icon from "./Icon.jsx";
import { cardClass } from "../data/constants.js";

const TEMPLATES = [
  {
    id: "regen",
    title: "Regen / Newgen Creator",
    description:
      "Design custom future youth players with exact stats, appearance, and transparent AI-generated portraits. Includes Youth Intake class generation and the Unique ID view installer.",
    icon: "user-plus",
    files: [".edt", ".ddt", "PNG"],
    scope: "New Save"
  },
  {
    id: "retain",
    title: "Retain Players",
    description:
      "Filter the 60,000+ club database by nation, reputation, cash, or facilities, retain full nationalities, or pin specific clubs so their squads load even in inactive leagues.",
    icon: "database",
    files: [".ddt"],
    scope: "New Save"
  },
  {
    id: "club",
    title: "Club Creator",
    description:
      "Take over any existing club and overhaul its name, finances, reputation, division, and heritage, complete with a transparent AI Club Logo maker. (In-game kit and titlebar colors cannot be changed with these files.)",
    icon: "shield-halved",
    files: [".lnc", ".edt", ".ddt", "PNG"],
    scope: "New / Mid-Save"
  }
];

export default function TemplatesHub({ onSelectTemplate }) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-5">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => onSelectTemplate(tpl.id)}
            className={`${cardClass} text-left group hover:border-emerald-500/50 hover:bg-zinc-900 transition-all flex flex-col justify-between gap-4`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <Icon name={tpl.icon} />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {tpl.files.map((ext) => (
                    <span
                      key={ext}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-400"
                    >
                      {ext}
                    </span>
                  ))}
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                    {tpl.scope}
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-base font-semibold text-white group-hover:text-emerald-400 transition-colors">
                  {tpl.title}
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed mt-1.5">
                  {tpl.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 pt-2 border-t border-zinc-800/80">
              <span>Open Template</span>
              <Icon name="arrow-right" className="text-[10px] group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}