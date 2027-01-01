import { useState } from "react";
import { ExternalLink, HeartPulse, Users } from "lucide-react";
import coverImg from "../assets/hridayam-cover.jpg";
import { hridayam as H } from "../content/work";
import { Segmented } from "./work/shared";
import { HridayamPanel } from "./work/HridayamPanel";

const base = import.meta.env.BASE_URL;
const PDF = `${base}files/Hridayam-Pulse-Deck-Mountain-of-the-Moon.pdf`;

/** A case competition entry shown in full inside the Competitions section: dashboard + the original deck. */
export function FeaturedCase() {
  const [view, setView] = useState<"dashboard" | "deck">("dashboard");
  return (
    <div id="featured-case" className="mt-14 scroll-mt-44">
      <div className="reveal grid grid-cols-[minmax(0,1fr)] items-center gap-5 rounded-2xl border border-line bg-surface p-5 md:grid-cols-[220px_minmax(0,1fr)]">
        <img src={coverImg} alt="Hridayam Pulse deck title slide" loading="lazy" className="aspect-video w-full rounded-xl border border-line object-cover" />
        <div className="min-w-0">
          <p className="ticker flex items-center gap-2 text-accent"><HeartPulse size={14} /> Featured case · Round 2 qualifier</p>
          <h3 className="mt-1 font-display text-2xl text-fg sm:text-3xl">{H.title} — Shaastra Endeavour, IIT Madras</h3>
          <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-muted">
            Can AI read the heart's pump from the ECG every PHC already takes? Our plan to find adults with EF ≤35% across 1,000 primary health centres without overwhelming 20 district hospitals.
          </p>
          <p className="mt-2 inline-flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <Users size={13} className="text-accent" /> Team {H.teamName}: {H.team.join(", ")}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Featured case view" value={view} onChange={setView} options={[{ id: "dashboard", label: "Interactive dashboard" }, { id: "deck", label: "Original deck" }]} />
        <a href={PDF} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm text-fg hover:border-accent">
          <ExternalLink size={14} /> Open deck PDF
        </a>
      </div>

      <div className="mt-5">
        {view === "dashboard" ? (
          <HridayamPanel />
        ) : (
          <div className="h-[75vh] overflow-hidden rounded-2xl border border-line bg-surface-2">
            <object data={PDF} type="application/pdf" className="h-full w-full" aria-label="Hridayam Pulse deck">
              <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">
                <p>Your browser can't show the PDF here. <a className="text-accent underline" href={PDF} target="_blank" rel="noreferrer">Open the deck</a> instead.</p>
              </div>
            </object>
          </div>
        )}
      </div>
    </div>
  );
}
