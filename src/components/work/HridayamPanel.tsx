import { useState, type CSSProperties } from "react";
import { HeartPulse, ShieldCheck, Stethoscope, Target, Users } from "lucide-react";
import { hridayam as H } from "../../content/work";
import { Observation, Panel, Segmented, StatTile } from "./shared";

const inr = (v: number, d = 0) => v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
type Strat = "all" | "symptom";
const PILLAR_ICONS = [Target, Stethoscope, ShieldCheck, HeartPulse];

export function HridayamPanel() {
  const [s, setS] = useState<Strat>("symptom");
  const st = H.strategies[s];
  const fMax = H.funnel[0].value;
  const cMax = Math.max(...H.costs.map((c) => c.cr));
  const cTotal = H.costs.reduce((a, c) => a + c.cr, 0);
  const sMax = Math.max(...H.stress.map((x) => x.value));
  const echoShare = (H.costs[0].cr / cTotal) * 100; // derived from the deck's cost chart

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <dl className="reveal grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3 xl:grid-cols-5">
        <StatTile label="EF ≤35% cases confirmed / yr" value={H.headline.confirmed} note="At full scale (calculated in deck)" />
        <StatTile label="AI flags that are real" value={33} suffix="%" note="vs 10.4% if everyone is screened" />
        <StatTile label="Total cost per year" prefix="₹" value={H.headline.costCr} decimals={1} suffix=" cr" note="Inside NHM budget lines" />
        <StatTile label="Per confirmed case" prefix="₹" value={H.headline.perConfirmed} note={`₹${inr(H.headline.perEcg)} per ECG screened`} />
        <StatTile label="Echo capacity use (RCSR)" value={0.74} decimals={2} note="Safe ≤ 0.8 · screen-all would be 19.7" />
      </dl>

      <div className="reveal flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-line bg-surface px-5 py-3 text-sm">
        <span className="inline-flex items-center gap-2 text-fg"><Users size={15} className="text-accent" /> Team {H.teamName}</span>
        <span className="text-muted">{H.team.join(" · ")}</span>
      </div>

      {/* Strategy toggle */}
      <Panel title="Who do we screen first?" sub="Per 1,000 adults screened, using the case's 85% sensitivity and specificity"
        action={<Segmented label="Screening strategy" value={s} onChange={setS} options={[{ id: "all", label: "Screen everyone" }, { id: "symptom", label: "Symptomatic first" }]} />}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <div className="flex items-baseline gap-3">
              <span className="num font-display text-5xl" style={{ color: s === "symptom" ? "var(--pos)" : "var(--neg)" }}>{st.ppv}%</span>
              <span className="text-sm text-muted">of AI flags are real</span>
            </div>
            <p className="mt-1 text-sm text-muted">{st.flags} flags: <b className="text-fg">{st.real} real</b>, {st.flags - st.real} false alarms</p>
            <div className="hp-dots mt-4 grid gap-[3px]" style={{ gridTemplateColumns: "repeat(23, minmax(0,1fr))" }} aria-label={`${st.real} real and ${st.flags - st.real} false flags`} role="img">
              {Array.from({ length: st.flags }, (_, i) => (
                <span key={`${s}-${i}`} className="aspect-square rounded-full" style={{ background: i < st.real ? "var(--pos)" : "color-mix(in srgb, var(--neg) 55%, transparent)", animationDelay: `${(i % 40) * 12}ms` } as CSSProperties} />
              ))}
            </div>
            <p className="mt-2 flex gap-4 text-xs text-muted"><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-pos" />real case</span><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-neg/60" />false alarm</span></p>
          </div>
          <div className="grid content-start gap-3">
            {[
              ["Negative predictive value", `${st.npv}%`],
              ["Echo referrals per district hospital per day", inr(st.perDh)],
              ["Capacity ratio (RCSR, safe ≤ 0.8)", `${st.rcsr}×`],
              ["Cost per confirmed case", `₹${inr(st.costPerCase)}`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-4 py-3">
                <span className="text-sm text-muted">{k}</span><span className="num font-display text-xl text-fg">{v}</span>
              </div>
            ))}
            <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-fg">
              <b>Decision: hybrid, phased.</b> Symptomatic adults first; add a high-risk arm district by district once RCSR ≤ 0.8. Universal screening was rejected for 10× more false alarms and about 20× the echo capacity.
            </p>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel title="From ECG to treatment, per year" sub="Clinical value funnel at full scale · unit of value = a patient on therapy">
          <ul className="grid gap-2">
            {H.funnel.map((f, i) => (
              <li key={f.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                <span className="text-sm text-muted">{f.label}</span>
                <span className="num font-mono text-sm text-fg">{inr(f.value)}</span>
                <span className="col-span-2 h-2.5 overflow-hidden rounded-full bg-surface-2">
                  <span className="hp-bar block h-full rounded-full" style={{ width: `${Math.max(3, Math.sqrt(f.value / fMax) * 100)}%`, background: i === H.funnel.length - 1 ? "var(--pos)" : "var(--accent)", "--d": `${i * 120}ms` } as CSSProperties} />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Bar lengths use a square-root scale so the later stages stay visible.</p>
        </Panel>

        <Panel title="Where ₹22.1 cr a year goes" sub="Cost structure, ₹ cr per year (deck figures)">
          <ul className="grid gap-2">
            {H.costs.map((c, i) => (
              <li key={c.item} className="grid grid-cols-[7.5rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm">
                <span className="text-muted">{c.item}</span>
                <span className="h-3 overflow-hidden rounded bg-surface-2"><span className="hp-bar block h-full rounded" style={{ width: `${(c.cr / cMax) * 100}%`, background: i === 0 ? "var(--neg)" : "var(--accent)", "--d": `${i * 90}ms` } as CSSProperties} /></span>
                <span className="num text-right font-mono text-fg">{c.cr}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Echo tests are about {inr(echoShare, 0)}% of the cost and the AI licence about {inr((H.costs[1].cr / cTotal) * 100, 0)}% (calculated from the chart). All prices are the team's stated assumptions.</p>
        </Panel>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel title="Stress test: ₹ per confirmed case" sub="What happens if things go worse than planned">
          <ul className="grid gap-2.5">
            {H.stress.map((x, i) => (
              <li key={x.label} className="grid gap-1">
                <span className="flex justify-between text-sm"><span className="text-muted">{x.label}</span><span className="num font-mono text-fg">₹{inr(x.value)}</span></span>
                <span className="h-2.5 overflow-hidden rounded-full bg-surface-2"><span className="hp-bar block h-full rounded-full" style={{ width: `${(x.value / sMax) * 100}%`, background: i === 0 ? "var(--pos)" : i === 3 ? "var(--neg)" : "var(--b4)", "--d": `${i * 120}ms` } as CSSProperties} /></span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Value test in the deck: ₹7,175 per patient on therapy ÷ ₹2.44 lakh per QALY = 0.029 QALY needed, about 11 healthy days.</p>
        </Panel>

        <Panel title="Weighted decision matrix" sub="Team judgement across yield, missed cases, echo load, cost, feasibility, equity, simplicity">
          <ul className="grid gap-2.5">
            {H.matrix.map((m, i) => (
              <li key={m.option} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm">
                <span className={i === 0 ? "font-semibold text-fg" : "text-muted"}>{m.option}</span>
                <span className="h-3 overflow-hidden rounded bg-surface-2"><span className="hp-bar block h-full rounded" style={{ width: `${(m.score / 4) * 100}%`, background: i === 0 ? "var(--pos)" : "var(--accent)", "--d": `${i * 100}ms` } as CSSProperties} /></span>
                <span className="num text-right font-mono text-fg">{m.score.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {H.targets.map((t) => (
              <div key={t.label} className="rounded-xl border border-line bg-bg p-3">
                <p className="text-xs text-muted">{t.label}</p>
                <p className="mt-1 font-display text-xl"><span className="num text-neg">{t.today}%</span><span className="mx-1.5 text-muted">→</span><span className="num text-pos">{t.target}%</span></p>
                <p className="text-[11px] text-muted">today → target</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="The PULSE model" sub="Target smart, keep the doctor in charge, prove it locally, close the loop">
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {H.pillars.map((p, i) => {
            const Icon = PILLAR_ICONS[i];
            return (
              <li key={p.t} className="rounded-xl border border-line bg-bg p-4">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent/15 text-accent"><Icon size={17} /></span>
                <p className="mt-2 font-semibold text-fg">{i + 1}. {p.t}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{p.d}</p>
              </li>
            );
          })}
        </ul>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel title="Six validation gates" sub="No patient is acted on before gates 1–2">
          <ol className="grid gap-2 text-sm">
            {H.gates.map((g, i) => (
              <li key={g} className="flex gap-3"><span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent/15 font-mono text-xs text-accent">{i + 1}</span><span className="text-muted">{g}</span></li>
            ))}
          </ol>
        </Panel>
        <Panel title="36-month roadmap" sub="Team proposal; SHD = State Health Department owns most steps">
          <ol className="grid gap-3">
            {H.roadmap.map((r) => (
              <li key={r.when} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 text-sm">
                <span className="num rounded-lg bg-accent/15 px-2 py-1 text-center font-mono text-xs font-semibold text-accent">{r.when}</span>
                <span className="text-muted">{r.what}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Observation>
        The deck's core argument is that detection is not the bottleneck: an AI that only finds more cases moves the queue to 20 district hospitals. Screening symptomatic adults first triples the share of real flags (10.4% → 33%) and keeps echo demand inside capacity (RCSR 0.74 vs 19.7).
        Every figure is the deck's own, which labels each one as a case fact, a stated assumption, a target or a calculation, backed by a {H.sources}-source evidence repository.
      </Observation>
    </div>
  );
}
