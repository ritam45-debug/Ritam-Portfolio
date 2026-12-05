import { useState, type CSSProperties } from "react";
import { ArrowUpRight, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { creditRisk as C } from "../../content/work";
import { Observation, Panel, StatTile, axis, tip } from "./shared";

const inr = (v: number, d = 0) => v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
const coef = Object.fromEntries(C.coefficients.map((c) => [c.key, c.beta])) as Record<string, number>;

/** Same model as the live app: logistic regression → PD → 300–900 score → decision → expected profit. */
export function evaluate(i: { income: number; emi: number; limit: number; used: number; loan: number; late: number; util: number; alerts: number; lgd: number; nim: number }) {
  const dti = i.income > 0 ? i.emi / i.income : 0;
  const cu = i.limit > 0 ? i.used / i.limit : 0;
  const lti = i.income > 0 ? i.loan / (12 * i.income) : 0;
  const z = C.intercept + coef.dti * dti + coef.cu * cu + coef.lti * lti + coef.late * i.late + coef.alerts * i.alerts + coef.util * i.util;
  const pd = 1 / (1 + Math.exp(-z));
  const score = Math.min(C.score.max, Math.max(C.score.min, Math.round(C.score.offset - C.score.factor * Math.log(pd / (1 - pd)))));
  const profit = (1 - pd) * (i.nim / 100) * i.loan - pd * (i.lgd / 100) * i.loan;
  const band = C.bands.find((b) => score >= b.from && score <= b.to) ?? C.bands[0];
  const contrib = C.coefficients.map((c) => ({ label: c.label, value: c.beta * ({ dti, cu, lti, late: i.late, alerts: i.alerts, util: i.util } as Record<string, number>)[c.key] }));
  return { dti, cu, lti, z, pd, score, profit, band, contrib };
}

const START = { income: 80000, emi: 15000, limit: 200000, used: 60000, loan: 500000, late: 0, util: C.defaults.util, alerts: C.defaults.alerts, lgd: C.defaults.lgd, nim: C.defaults.nim };
const TONE = { pos: "var(--pos)", warn: "var(--b4)", neg: "var(--neg)" } as const;

export function CreditRiskPanel() {
  const [f, setF] = useState(START);
  const r = evaluate(f);
  const set = (k: keyof typeof START) => (v: number) => setF((s) => ({ ...s, [k]: v }));
  const tone = TONE[r.band.tone as keyof typeof TONE];
  const Icon = r.band.tone === "pos" ? ShieldCheck : r.band.tone === "warn" ? ShieldQuestion : ShieldAlert;
  const pdoCalc = C.score.factor * Math.log(2); // derived: points to double the odds

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <dl className="reveal grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
        <StatTile label="Model" value={6} suffix=" factors" note="Logistic regression" />
        <StatTile label="AUC (stated in app)" value={C.auc} decimals={2} suffix="%" note="Discrimination power" />
        <StatTile label="Score range" value={900} prefix="300–" note="Higher score = lower risk" />
        <StatTile label="Decision bands" value={3} note="Reject · approve +2% · auto-approve" />
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Panel title="Underwrite an applicant" sub="Same model as the live app · example applicant pre-filled">
          <div className="grid grid-cols-2 gap-3">
            <Num label="Monthly income (₹)" value={f.income} onChange={set("income")} step={5000} />
            <Num label="Existing monthly EMI (₹)" value={f.emi} onChange={set("emi")} step={1000} />
            <Num label="Total credit limit (₹)" value={f.limit} onChange={set("limit")} step={10000} />
            <Num label="Credit used (₹)" value={f.used} onChange={set("used")} step={5000} />
            <Num label="Loan requested / EAD (₹)" value={f.loan} onChange={set("loan")} step={25000} />
            <Num label="Late payments (6 months)" value={f.late} onChange={set("late")} step={1} max={12} />
          </div>
          <div className="mt-4 grid gap-4">
            <Range label="On-time utility bills" value={f.util} onChange={set("util")} min={0} max={100} suffix="%" />
            <Range label="Low-balance alerts" value={f.alerts} onChange={set("alerts")} min={0} max={10} />
            <div className="grid grid-cols-2 gap-4">
              <Range label="Loss given default" value={f.lgd} onChange={set("lgd")} min={10} max={100} suffix="%" />
              <Range label="Net interest margin" value={f.nim} onChange={set("nim")} min={2} max={25} suffix="%" />
            </div>
            <button type="button" onClick={() => setF(START)} className="justify-self-start text-sm font-semibold text-accent hover:underline">Reset example</button>
          </div>
        </Panel>

        <Panel title="Underwriting verdict" sub="Updates as you type">
          <div className="grid gap-4">
            <div className="cr-verdict flex items-center gap-4 rounded-2xl border p-4" style={{ borderColor: tone, background: `color-mix(in srgb, ${tone} 10%, transparent)`, "--tone": tone } as CSSProperties}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${tone} 20%, transparent)`, color: tone }}><Icon size={24} /></span>
              <div className="min-w-0">
                <p className="ticker" style={{ color: tone }}>{r.band.label}</p>
                <p className="font-display text-xl text-fg">{r.band.decision}</p>
              </div>
              <p className="num ml-auto font-display text-4xl" style={{ color: tone }}>{r.score}</p>
            </div>

            <ScoreGauge score={r.score} />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric k="Probability of default" v={`${inr(r.pd * 100, 2)}%`} />
              <Metric k="Expected net profit" v={`₹${inr(r.profit)}`} tone={r.profit >= 0 ? "var(--pos)" : "var(--neg)"} />
              <Metric k="Debt-to-income" v={`${inr(r.dti * 100, 1)}%`} />
              <Metric k="Credit utilisation" v={`${inr(r.cu * 100, 1)}%`} />
              <Metric k="Loan-to-income" v={`${inr(r.lti, 2)}×`} />
              <Metric k="Log-odds (z)" v={inr(r.z, 3)} />
            </div>
            <p className="rounded-xl bg-surface-2 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted">
              Profit = (1 − PD) × NIM × EAD − PD × LGD × EAD = (1 − {inr(r.pd, 4)}) × {f.nim}% × ₹{inr(f.loan)} − {inr(r.pd, 4)} × {f.lgd}% × ₹{inr(f.loan)}
            </p>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Panel title="What drives this applicant's risk" sub="Each factor's push on the log-odds (β × value); right = riskier">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={r.contrib} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="2 5" horizontal={false} />
                <XAxis type="number" {...axis} tickFormatter={(v: number) => v.toFixed(1)} />
                <YAxis type="category" dataKey="label" {...axis} width={150} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <Tooltip {...tip} formatter={(v: number) => [v.toFixed(3), "Contribution to z"]} />
                <Bar dataKey="value" radius={[4, 4, 4, 4]} isAnimationActive={false} barSize={14}>
                  {r.contrib.map((c) => <Cell key={c.label} fill={c.value >= 0 ? "var(--neg)" : "var(--pos)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted">Intercept {C.intercept}. On-time utility bills is the only factor that lowers risk.</p>
        </Panel>

        <Panel title="How the model works" sub="Taken from the live app's source">
          <ol className="grid gap-3 text-sm">
            {[
              ["Ratios", "DTI = EMI ÷ income · utilisation = used ÷ limit · LTI = loan ÷ (12 × income)"],
              ["Log-odds", `z = ${C.intercept} + ${C.coefficients.map((c) => `${c.beta}·${c.key}`).join(" + ").replace(/\+ -/g, "− ")}`],
              ["Probability of default", "PD = 1 ÷ (1 + e^−z)"],
              ["Score", `${C.score.offset} − ${C.score.factor} × ln(PD ÷ (1 − PD)), capped to 300–900 (about ${pdoCalc.toFixed(0)} points per doubling of the odds, calculated)`],
              ["Decision", "≥ 625 auto-approve at 11% APR · 550–624 approve at +2% APR · < 550 auto-reject"],
            ].map(([k, v], i) => (
              <li key={k} className="flex gap-3">
                <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent/15 font-mono text-xs text-accent">{i + 1}</span>
                <div className="min-w-0"><p className="font-semibold text-fg">{k}</p><p className="break-words font-mono text-xs text-muted">{v}</p></div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Panel title="In the live app" sub="Features of the hosted version">
        <ul className="grid gap-2 text-sm text-muted sm:grid-cols-2">
          {C.features.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{x}</li>)}
        </ul>
        <a href={C.spaceUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">View on Hugging Face <ArrowUpRight size={14} /></a>
      </Panel>

      <Observation>
        The model links credit risk to bank economics: a loan is only worth making if the margin earned on good borrowers outweighs the loss on defaults.
        With the default 60% LGD and 11% NIM, expected profit turns negative once PD passes about 15.5% (calculated: 11 ÷ (11 + 60)). A learning project, not a lending decision tool.
      </Observation>
    </div>
  );
}

function ScoreGauge({ score }: { score: number }) {
  const pct = ((score - 300) / 600) * 100;
  return (
    <div>
      <div className="relative h-3 rounded-full" style={{ background: "linear-gradient(90deg, var(--neg) 0%, var(--neg) 41.5%, var(--b4) 41.5%, var(--b4) 54%, var(--pos) 54%, var(--pos) 100%)", opacity: 0.85 }}>
        <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-fg shadow transition-[left] duration-500" style={{ left: `${pct}%` }} />
      </div>
      <div className="num mt-1 flex justify-between font-mono text-[10px] text-muted"><span>300</span><span>550</span><span>625</span><span>900</span></div>
    </div>
  );
}

function Metric({ k, v, tone }: { k: string; v: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-line bg-bg p-3">
      <p className="text-[11px] text-muted">{k}</p>
      <p className="num mt-0.5 font-display text-lg" style={{ color: tone ?? "var(--fg)" }}>{v}</p>
    </div>
  );
}

function Num({ label, value, onChange, step, max }: { label: string; value: number; onChange: (v: number) => void; step: number; max?: number }) {
  return (
    <label className="grid gap-1 text-xs text-muted">
      {label}
      <input type="number" inputMode="numeric" min={0} max={max} step={step} value={value}
        onChange={(e) => onChange(Math.max(0, +e.target.value || 0))}
        className="num w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono text-sm text-fg outline-none focus:border-accent" />
    </label>
  );
}

function Range({ label, value, onChange, min, max, suffix = "" }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; suffix?: string }) {
  return (
    <label className="grid gap-1">
      <span className="flex justify-between text-xs"><span className="text-muted">{label}</span><span className="num font-mono font-semibold text-accent">{value}{suffix}</span></span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full accent-[var(--accent)]" />
    </label>
  );
}
