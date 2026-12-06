import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { loadFont as loadUi } from "@remotion/google-fonts/Inter";
import { vo, type Clip } from "./vo";

// Site tokens (src/app/globals.css): white base, ink text, brand red accents, deep red buttons.
const ink = "#1D1A17";
const muted = "#737373";
const line = "#E5E5E5";
const soft = "#F5F5F5";
const brand = "#DC2626";
const primary = "#B91C1C";
const red = "#DC2626";
const green = "#15803D";
const violet = "#7C3AED";

const ui = loadUi("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] }).fontFamily;

export const FPS = 30;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });
const pop = (f: number, at: number, damping = 14) => spring({ frame: f - at, fps: FPS, config: { damping } });
function track(f: number, keys: readonly (readonly [number, number])[]) {
  return interpolate(f, keys.map((k) => k[0]), keys.map((k) => k[1]), { ...clamp, easing: ease });
}
const typed = (text: string, f: number, start: number, perFrame: number) => text.slice(0, Math.max(0, Math.floor((f - start) * perFrame)));

// Lucide icon paths, the same icon set as the app.
const icon = {
  check: <path d="M20 6 9 17l-5-5" />,
  note: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><path d="M13 8H7" /><path d="M17 12H7" /></>,
  mic: <><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><path d="M12 19v3" /></>,
  sparkles: <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />,
  send: <><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" /><path d="m21.854 2.147-10.94 10.939" /></>,
  flask: <><path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2" /><path d="M8.5 2h7" /><path d="M7 16h10" /></>,
  bell: <><path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" /></>,
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  files: <><path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" /><path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z" /><path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1" /></>,
  unlink: <><path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71" /><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71" /><path d="M8 2v3" /><path d="M2 8h3" /><path d="M16 19v3" /><path d="M19 16h3" /></>,
  userCheck: <><path d="m16 11 2 2 4-4" /><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></>,
  refresh: <><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></>,
  left: <path d="m15 18-6-6 6-6" />,
  right: <path d="m9 18 6-6-6-6" />,
  minus: <path d="M5 12h14" />,
  plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
  expand: <><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></>,
  pill: <><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" /><path d="m8.5 8.5 7 7" /></>,
  heart: <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />,
  user: <><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  lock: <><rect width="18" height="11" x="3" y="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
  alert: <><circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" /></>,
};
const Icon = ({ d, size, color, stroke = 2.4 }: { d: ReactNode; size: number; color: string; stroke?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);

// ---------- Shared pieces ----------

// White ground with a faint dot grid that drifts, like a canvas.
function Backdrop({ children }: { children?: ReactNode }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "white", backgroundImage: "radial-gradient(#E6E6E6 1.6px, transparent 1.6px)", backgroundSize: "32px 32px", backgroundPosition: `${f * 0.3}px ${f * 0.15}px` }}>
      {children}
    </AbsoluteFill>
  );
}

// Headline: Inter, heavy and tight, like the app's page titles.
const outlined = (size: number): CSSProperties => ({ fontFamily: ui, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: -size * 0.035, color: ink });
// The app's logo mark: a red rounded square with a document icon.
// The RedReports mark: a white R on a red rounded square.
const Logo = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ flexShrink: 0 }}><rect width="100" height="100" rx="22" fill={brand} /><path d="M24 22H60C72 22 78 30 78 39C78 46 75 51 70 54C75 57 78 62 78 68V78H60V68C60 63 57 60 52 60H44V78H24ZM44 37H57C60 37 62 39 62 41C62 43 60 45 57 45H44Z" fill="white" fillRule="evenodd" transform="translate(50 50) scale(1.18) translate(-51 -50)" /></svg>
);

// Plain subtitles: the sentence being spoken, small, at the bottom.
function Captions({ clip, at }: { clip: Clip; at: number }) {
  const f = useCurrentFrame();
  const t = (f - at) / FPS;
  const lines: (typeof clip.words[number])[][] = [[]];
  for (const w of clip.words) {
    const cur = lines[lines.length - 1];
    cur.push(w);
    if (/[.]$/.test(w[0]) || (cur.length >= 11 && /,$/.test(w[0]))) lines.push([]);
  }
  const live = lines.filter((l) => l.length).find((l, i, all) => t >= l[0][1] - 0.1 && t <= (all[i + 1]?.[0][1] ?? l[l.length - 1][2] + 0.5) - 0.1);
  if (!live) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", zIndex: 50 }}>
      <div style={{ maxWidth: 1300, padding: "8px 18px", borderRadius: 8, background: "rgba(29,26,23,0.78)", color: "white", fontFamily: ui, fontWeight: 500, fontSize: 28, lineHeight: 1.35, textAlign: "center" }}>
        {live.map((w) => w[0]).join(" ")}
      </div>
    </div>
  );
}

// One line of the single narration take, in its own file, stopped at its own length so lines never overlap.
const Sound = ({ clip, at }: { clip: Clip; at: number }) => (
  <Sequence from={at} durationInFrames={Math.ceil((clip.seconds + 0.1) * FPS)} layout="none"><Audio src={staticFile(clip.file)} /></Sequence>
);

// Frame (inside a scene) where a spoken word starts, so animations land on the word that names them.
const clean = (t: string) => t.toLowerCase().replace(/[^a-z0-9']/g, "");
function cue(clip: Clip, word: string, at: number, nth = 0) {
  const hits = clip.words.filter((w) => clean(w[0]).startsWith(clean(word)));
  const hit = hits[nth];
  if (!hit) throw new Error(`No "${word}" in clip`);
  return at + Math.round(hit[1] * FPS);
}
const frames = (clip: Clip) => Math.ceil(clip.seconds * FPS);
// Each scene starts its line after VO_IN frames and ends VO_OUT frames after the line, so there are no silent stretches.
const VO_IN = 1;
const VO_OUT = 1;

function Voice({ clip, at }: { clip: Clip; at: number }) {
  return (
    <>
      <Sound clip={clip} at={at} />
      <Captions clip={clip} at={at} />
    </>
  );
}

const Arrow = ({ press }: { press: number }) => (
  <svg width="26" height="30" viewBox="0 0 26 30" style={{ transform: `scale(${1 - press * 0.15})`, transformOrigin: "0 0", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.25))" }}>
    <path d="M2 2 L2 24 L8 18.5 L12 28 L16 26.3 L12 17 L20 17 Z" fill={ink} stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

// A cursor that moves through keyframes [frame, x, y] and clicks at the given frames.
function Pointer({ f, keys, clicks }: { f: number; keys: readonly (readonly [number, number, number])[]; clicks: readonly number[] }) {
  if (f < keys[0][0]) return null;
  const x = track(f, keys.map(([k, v]) => [k, v]));
  const y = track(f, keys.map(([k, , v]) => [k, v]));
  const press = Math.max(0, ...clicks.map((c) => 1 - Math.abs(f - c) / 4));
  const ripple = clicks.map((c) => (f - c) / 12).find((t) => t >= 0 && t <= 1);
  return (
    <div style={{ position: "absolute", left: x, top: y, zIndex: 40, pointerEvents: "none" }}>
      {ripple !== undefined ? <div style={{ position: "absolute", left: -22, top: -22, width: 44, height: 44, borderRadius: 99, border: `2px solid ${brand}`, opacity: 1 - ripple, transform: `scale(${0.4 + ripple})` }} /> : null}
      <Arrow press={press} />
    </div>
  );
}

const card: CSSProperties = { background: "white", borderRadius: 16, boxShadow: "0 30px 80px rgba(29,26,23,0.12), 0 0 0 1px rgba(29,26,23,0.07)", fontFamily: ui, color: ink };
const fadeOut = (f: number, len: number) => 1 - ramp(f, len - 10, len);

// The report pages, rendered from the real annual health check PDF (video/public/doc).
const PAGE_CSS_W = 944;
const PAGE_CSS_H = 1336;
const Page = ({ n, w, children }: { n: number; w: number; children?: ReactNode }) => (
  <div style={{ position: "relative", width: w, height: (PAGE_CSS_H * w) / PAGE_CSS_W, background: "white", boxShadow: "0 2px 10px rgba(29,26,23,0.10)" }}>
    <Img src={staticFile(`doc/page-${n}.png`)} style={{ width: "100%", height: "100%" }} />
    {children}
  </div>
);
// Row positions on page 6, in PDF CSS pixels, measured from the app.
const ROW = { egfr: 522, ldl: 688, tsh: 829, vitd: 947 };
// ---------- 1. Meet Marcus ----------

const facts = [
  { d: icon.pill, t: "Takes blood pressure tablets", at: cue(vo.patient, "tablets", VO_IN) },
  { d: icon.users, t: "Dad had a heart attack at 61", at: cue(vo.patient, "dad", VO_IN) },
] as const;

function Patient({ len }: { len: number }) {
  const f = useCurrentFrame();
  const enter = pop(f, 4, 16);
  return (
    <Backdrop>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: fadeOut(f, len) }}>
        <div style={{ ...card, width: 860, padding: "44px 48px", opacity: enter, transform: `translateY(${(1 - enter) * 40}px) scale(${0.96 + 0.04 * enter})` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <span style={{ width: 120, height: 120, borderRadius: 99, background: "#FEF2F2", color: primary, display: "grid", placeItems: "center", fontSize: 44, fontWeight: 700 }}><Icon d={icon.user} size={62} color={primary} stroke={2} /></span>
            <div>
              <div style={{ fontSize: 22, color: muted, fontWeight: 500 }}>Patient</div>
              <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: -2, lineHeight: 1.1 }}>Marcus Bell</div>
              <div style={{ fontSize: 28, color: muted, marginTop: 2 }}>51 years old</div>
            </div>
          </div>
          <div style={{ display: "grid", gap: 14, marginTop: 34 }}>
            {facts.map((x) => {
              const p = pop(f, x.at, 14);
              return (
                <div key={x.t} style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 20px", borderRadius: 12, background: soft, opacity: p, transform: `translateY(${(1 - p) * 16}px)` }}>
                  <span style={{ width: 48, height: 48, borderRadius: 12, background: "white", display: "grid", placeItems: "center", boxShadow: `0 0 0 1px ${line}` }}><Icon d={x.d} size={24} color={primary} /></span>
                  <span style={{ fontSize: 30, fontWeight: 600 }}>{x.t}</span>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
      <Voice clip={vo.patient} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- 2. Consult: an AI note-taker writes up the visit ----------

const said = [
  { who: "Doctor", text: "How have you been on the blood pressure tablets?", at: 6 },
  { who: "Marcus", text: "Fine. Dad had a heart attack at sixty-one, so I worry.", at: 36 },
  { who: "Doctor", text: "Let's check your kidneys and your cholesterol.", at: 70 },
] as const;
const drafted = [
  { k: "Medicine", v: "Blood pressure tablets", at: cue(vo.consult, "note-taker", VO_IN) },
  { k: "Family history", v: "Dad, heart attack at 61", at: cue(vo.consult, "visit", VO_IN) },
  { k: "Plan", v: "Blood test: kidneys and cholesterol", at: cue(vo.consult, "orders", VO_IN) },
] as const;

function Consult({ len }: { len: number }) {
  const f = useCurrentFrame();
  const enter = pop(f, 0, 200);
  const listening = 0.5 + 0.5 * Math.sin(f / 6);
  const solved = pop(f, cue(vo.consult, "solved", VO_IN), 13);
  return (
    <Backdrop>
      <div style={{ position: "absolute", left: 0, right: 0, top: 40, display: "flex", justifyContent: "center", zIndex: 5, opacity: solved * fadeOut(f, len), transform: `translateY(${(1 - solved) * -16}px)` }}>
        <span style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 22px", borderRadius: 99, background: "#F0FDF4", color: green, boxShadow: `0 0 0 2px ${green}`, fontFamily: ui, fontSize: 26, fontWeight: 600 }}><Icon d={icon.check} size={24} color={green} stroke={3} />Already solved today: notes write themselves</span>
      </div>
      <div style={{ ...card, position: "absolute", left: 150, top: 120, width: 1620, height: 800, overflow: "hidden", opacity: enter * fadeOut(f, len), transform: `translateY(${(1 - enter) * 50}px)` }}>
        <div style={{ height: 70, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px", borderBottom: `1px solid ${line}` }}>
          <span style={{ fontSize: 22 }}><b>Appointment</b> <span style={{ color: muted }}>· Marcus Bell, 51 · 9:10 am</span></span>
          <span style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 18px", borderRadius: 99, background: "#FEF2F2", color: primary, fontSize: 18, fontWeight: 600, boxShadow: `0 0 0 ${2 + listening * 5}px rgba(220,38,38,${0.12 + 0.1 * listening})` }}>
            <Icon d={icon.mic} size={19} color={primary} />AI note-taker listening
          </span>
        </div>
        <div style={{ display: "flex", height: 730 }}>
          <div style={{ flex: 1, padding: "30px 36px", position: "relative" }}>
            <div style={{ fontSize: 18, fontWeight: 600, color: muted }}>What was said</div>
            <div style={{ display: "grid", gap: 24, marginTop: 22 }}>
              {said.map((l) => f >= l.at ? (
                <div key={l.at} style={{ display: "flex", gap: 16, fontSize: 27, lineHeight: 1.35 }}>
                  <span style={{ width: 104, flexShrink: 0, color: l.who === "Doctor" ? primary : muted, fontWeight: 600 }}>{l.who}</span>
                  <span>{typed(l.text, f, l.at, 2.2)}</span>
                </div>
              ) : null)}
            </div>
            <div style={{ position: "absolute", left: 36, right: 36, bottom: 60, height: 150, display: "flex", alignItems: "center", gap: 6 }}>
              {Array.from({ length: 64 }, (_, i) => {
                const h = 10 + Math.abs(Math.sin(f / 4 + i * 0.55) * Math.cos(f / 9 + i * 0.21)) * 130;
                return <div key={i} style={{ flex: 1, height: h, borderRadius: 6, background: i % 2 ? brand : primary, opacity: 0.25 + 0.75 * (h / 140) }} />;
              })}
            </div>
          </div>
          <div style={{ width: 600, background: "#FAFAFA", borderLeft: `1px solid ${line}`, padding: "30px 30px", display: "grid", alignContent: "start", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 18, fontWeight: 600, color: primary }}>
              <Icon d={icon.sparkles} size={18} color={brand} />Notes written for the doctor
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, justifySelf: "start", padding: "10px 16px", borderRadius: 10, background: primary, color: "white", fontSize: 20, fontWeight: 600, opacity: pop(f, cue(vo.consult, "test", VO_IN), 13), transform: `scale(${0.8 + 0.2 * pop(f, cue(vo.consult, "test", VO_IN), 13)})`, order: 9 }}>
              <Icon d={icon.flask} size={20} color="white" />Blood test sent to the lab
            </div>
            {drafted.map((d) => {
              const p = pop(f, d.at, 15);
              return (
                <div key={d.k} style={{ padding: "18px 22px", borderRadius: 12, background: "white", boxShadow: "0 0 0 1px rgba(29,26,23,0.08)", opacity: p, transform: `translateY(${(1 - p) * 20}px) scale(${0.95 + p * 0.05})` }}>
                  <div style={{ fontSize: 17, color: muted }}>{d.k}</div>
                  <div style={{ fontSize: 25, fontWeight: 600, marginTop: 4 }}>{d.v}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <Voice clip={vo.consult} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- 3. Results back that afternoon, ten patients later ----------

const seen = ["Priya Shah", "Tom Reid", "Ana Costa", "Joe Park", "Lena Moss", "Sam Okoro", "Mia Chen", "Raj Patel", "Eve Hart", "Ben Ruiz"];
const initials = (n: string) => n.split(" ").map((w) => w[0]).join("");

function Forgot({ len }: { len: number }) {
  const f = useCurrentFrame();
  const by = cue(vo.forgot, "by", VO_IN);
  const report = cue(vo.forgot, "report", VO_IN);
  const back = pop(f, cue(vo.forgot, "results", VO_IN), 14);
  const minutes = Math.round(interpolate(ramp(f, 4, cue(vo.forgot, "results", VO_IN)), [0, 1], [9 * 60 + 20, 14 * 60 + 32]));
  const clock = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  const zero = 1 - ramp(f, by - 6, by + 4);
  const one = ramp(f, by - 2, by + 8) * (1 - ramp(f, report - 8, report + 2));
  const count = seen.filter((_, i) => f >= by + 4 + i * 5).length;
  const blur = ramp(f, by + 8, by + 60);
  const two = ramp(f, report - 4, report + 6);
  const spread = ramp(f, report, report + 24);
  const thumbW = 132;
  return (
    <Backdrop>
      <AbsoluteFill style={{ opacity: fadeOut(f, len), fontFamily: ui, color: ink }}>
        <div style={{ opacity: zero }}>
          <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", fontSize: 150, fontWeight: 800, letterSpacing: -5 }}>{clock}</div>
          <div style={{ ...card, position: "absolute", left: 960 - 290, top: 500, width: 580, padding: "22px 24px", display: "flex", gap: 16, alignItems: "center", opacity: back, transform: `translateY(${(1 - back) * 30}px)` }}>
            <span style={{ width: 56, height: 56, borderRadius: 14, background: "#FEF2F2", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon d={icon.bell} size={28} color={primary} /></span>
            <div>
              <div style={{ fontSize: 18, color: muted }}>Results back from the lab</div>
              <div style={{ fontSize: 26, fontWeight: 600, marginTop: 2 }}>Blood test, Marcus Bell</div>
            </div>
          </div>
        </div>
        <div style={{ opacity: one }}>
          <div style={{ position: "absolute", top: 140, left: 0, right: 0, textAlign: "center" }}>
            <div style={outlined(84)}><span style={{ color: brand }}>{count}</span> more patients</div>
            <div style={{ fontSize: 30, color: muted, marginTop: 6 }}>seen since Marcus's check-up</div>
          </div>
          <div style={{ ...card, position: "absolute", left: 170, top: 420, width: 300, padding: 26, textAlign: "center", opacity: 1 - 0.65 * blur, filter: `blur(${blur * 3}px) grayscale(${blur})` }}>
            <span style={{ width: 90, height: 90, margin: "0 auto", borderRadius: 99, background: "#FEF2F2", color: primary, display: "grid", placeItems: "center", fontSize: 32, fontWeight: 700 }}><Icon d={icon.user} size={46} color={primary} stroke={2} /></span>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 14 }}>Marcus Bell</div>
            <div style={{ fontSize: 20, color: muted }}>9:10 am</div>
          </div>
          {seen.map((n, i) => {
            const p = pop(f, by + 4 + i * 5, 15);
            return (
              <div key={n} style={{ ...card, position: "absolute", left: 560 + (i % 5) * 252, top: 400 + Math.floor(i / 5) * 190, width: 228, height: 160, display: "grid", placeItems: "center", alignContent: "center", gap: 8, opacity: p, transform: `scale(${0.8 + 0.2 * p})` }}>
                <span style={{ width: 56, height: 56, borderRadius: 99, background: soft, display: "grid", placeItems: "center", fontSize: 20, fontWeight: 700 }}>{initials(n)}</span>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{n}</div>
              </div>
            );
          })}
        </div>
        <div style={{ opacity: two }}>
          <div style={{ ...card, position: "absolute", left: 660, top: 130, width: 600, height: 100, padding: "0 26px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: `0 0 0 3px ${brand}, 0 30px 80px rgba(29,26,23,0.14)` }}>
            <div>
              <div style={{ fontSize: 26, fontWeight: 600 }}>Blood test</div>
              <div style={{ fontSize: 19, color: muted }}>Marcus Bell</div>
            </div>
            <span style={{ fontSize: 18, color: muted }}>To review</span>
          </div>
          {Array.from({ length: 10 }, (_, i) => {
            const x = interpolate(spread, [0, 1], [960 - thumbW / 2, 960 - (10 * thumbW + 9 * 18) / 2 + i * (thumbW + 18)]);
            return <div key={i} style={{ position: "absolute", left: x, top: 290, opacity: spread, transform: `rotate(${(1 - spread) * (i - 4.5) * 3}deg)` }}><Page n={i + 1} w={thumbW} /></div>;
          })}
          <div style={{ position: "absolute", top: 540, left: 0, right: 0, textAlign: "center", ...outlined(84), opacity: ramp(f, cue(vo.forgot, "pages", VO_IN) - 4, cue(vo.forgot, "pages", VO_IN) + 6) }}><span style={{ color: brand }}>10</span> pages long</div>
        </div>
      </AbsoluteFill>
      <Voice clip={vo.forgot} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- 4. How it works today: remember why, then search every page ----------

const pains = [
  { d: icon.unlink, t: "Why did I order this?", at: cue(vo.before, "remember", VO_IN) },
  { d: icon.files, t: "Every page, scroll by scroll", at: cue(vo.before, "search", VO_IN) },
] as const;

function Before({ len }: { len: number }) {
  const f = useCurrentFrame();
  const enter = pop(f, 0, 200);
  const W = 700;
  const PH = (PAGE_CSS_H * W) / PAGE_CSS_W;
  const step = PH + 20;
  const keys = [[0, 0], [18, 0.7 * step], [28, 0.5 * step], [52, 2.1 * step], [62, 1.9 * step], [90, 3.5 * step], [102, 3.2 * step], [len, 6 * step]] as const;
  const scroll = track(f, keys);
  const speed = Math.abs(track(f + 1, keys) - scroll);
  return (
    <Backdrop>
      <div style={{ position: "absolute", left: 90, top: 120, width: 1000, height: 830, borderRadius: 12, overflow: "hidden", background: "#D9D9D9", boxShadow: "0 30px 80px rgba(29,26,23,0.15)", opacity: enter * fadeOut(f, len), transform: `translateY(${(1 - enter) * 40}px)` }}>
        <div style={{ height: 50, background: "#F2F2F2", borderBottom: "1px solid #CFCFCF", display: "flex", alignItems: "center", gap: 10, padding: "0 18px", fontFamily: ui, fontSize: 17, color: "#555" }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c }} />)}
          <span style={{ marginLeft: 14 }}>marcus-bell-blood-test.pdf</span>
          <span style={{ marginLeft: "auto" }}>Page {Math.min(10, Math.floor((scroll + 300) / step) + 1)} of 10</span>
        </div>
        <div style={{ position: "absolute", top: 50, left: 0, right: 0, bottom: 0, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 150, top: 20 - scroll, display: "grid", gap: 20, filter: speed > 6 ? `blur(${Math.min(5, speed / 30)}px)` : undefined }}>
            {Array.from({ length: 10 }, (_, i) => <Page key={i} n={i + 1} w={W} />)}
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1150, top: 300, width: 680, display: "grid", gap: 22 }}>
        <div style={{ fontFamily: ui, fontSize: 24, fontWeight: 600, color: muted, opacity: ramp(f, 2, 10) * fadeOut(f, len) }}>How it works today</div>
        {pains.map((p) => {
          const s = pop(f, p.at, 13);
          return (
            <div key={p.t} style={{ ...card, display: "flex", alignItems: "center", gap: 20, padding: "24px 26px", opacity: s * fadeOut(f, len), transform: `translateX(${(1 - s) * 80}px)` }}>
              <span style={{ width: 60, height: 60, borderRadius: 14, background: "#FDECEC", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon d={p.d} size={30} color={red} /></span>
              <span style={{ fontSize: 30, fontWeight: 600 }}>{p.t}</span>
            </div>
          );
        })}
      </div>
      <Pointer f={f} keys={[[6, 700, 600], [30, 760, 640], [62, 720, 560], [100, 780, 620], [len, 640, 470]]} clicks={[]} />
      <Voice clip={vo.before} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- 5. RedReports: the AI reads the report against the visit ----------

const context = [
  { d: icon.pill, t: "Blood pressure tablets", row: ROW.egfr, label: "Kidney function: lower than last year", at: cue(vo.scan, "lines", VO_IN) },
  { d: icon.users, t: "Dad: heart attack at 61", row: ROW.ldl, label: "Cholesterol: above target", at: cue(vo.scan, "lines", VO_IN) + 12 },
  { d: icon.flask, t: "Asked to check kidneys and cholesterol" },
] as const;
// Page 6, zoomed and cropped around the two flagged rows.
const ZOOM = { x: 860, y: 250, w: 900, h: 480 };
const ZS = ZOOM.w / PAGE_CSS_W;
const ZOFF = 605 * ZS - ZOOM.h / 2;
const zoomRowY = (row: number) => ZOOM.y + row * ZS - ZOFF + 10 * ZS;

function Scan({ len }: { len: number }) {
  const f = useCurrentFrame();
  const left = pop(f, 4, 16);
  const r0 = cue(vo.scan, "reads", VO_IN) - 6;
  const focus = pop(f, cue(vo.scan, "finds", VO_IN), 15);
  const read = Math.min(10, Math.max(0, Math.floor((f - r0) / 4) + 1));
  const TW = 150, TH = (PAGE_CSS_H * TW) / PAGE_CSS_W;
  return (
    <Backdrop>
      <AbsoluteFill style={{ opacity: fadeOut(f, len) }}>
        <div style={{ ...card, position: "absolute", left: 100, top: 220, width: 580, padding: "26px 28px", opacity: left, transform: `translateX(${(1 - left) * -60}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Logo size={36} /><span style={{ fontSize: 24, fontWeight: 700 }}>RedReports</span></div>
          <div style={{ fontSize: 30, fontWeight: 700, marginTop: 18 }}>Marcus Bell, 51</div>
          <div style={{ fontSize: 19, color: muted, marginTop: 2 }}>From his appointment this morning</div>
          <div style={{ display: "grid", gap: 12, marginTop: 20 }}>
            {context.map((c, i) => {
              const p = pop(f, cue(vo.scan, "brings", VO_IN) + i * 8, 14);
              const hit = "at" in c ? pop(f, c.at, 14) : 0;
              return (
                <div key={c.t} style={{ height: 66, display: "flex", alignItems: "center", gap: 14, padding: "0 16px", borderRadius: 12, background: hit > 0.5 ? "#FEF2F2" : soft, boxShadow: hit > 0.5 ? `0 0 0 2px ${brand}` : undefined, opacity: p, fontSize: 22, fontWeight: 600 }}>
                  <Icon d={c.d} size={22} color={primary} />{c.t}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ position: "absolute", left: 860, top: 150, display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 99, background: "#FEF2F2", color: primary, fontFamily: ui, fontSize: 22, fontWeight: 600, opacity: ramp(f, r0 - 8, r0) * (1 - focus) }}>
          <Icon d={icon.sparkles} size={20} color={brand} />AI reading page {read} of 10
        </div>
        {Array.from({ length: 10 }, (_, i) => {
          const t = ramp(f, r0 + i * 4, r0 + i * 4 + 10);
          const done = f >= r0 + i * 4 + 10;
          const six = i === 5;
          const p = pop(f, 10 + i * 3, 16);
          return (
            <div key={i} style={{ position: "absolute", left: 860 + (i % 5) * (TW + 26), top: 230 + Math.floor(i / 5) * (TH + 34), opacity: p * (done && !six ? 0.35 : 1) * (1 - focus), overflow: "hidden" }}>
              <Page n={i + 1} w={TW}>
                {t > 0 && t < 1 ? <>
                  <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: t * TH, background: "linear-gradient(transparent 70%, rgba(220,38,38,0.18))" }} />
                  <div style={{ position: "absolute", left: -4, right: -4, top: t * TH - 2, height: 4, background: brand, boxShadow: `0 0 14px 4px rgba(220,38,38,0.55)` }} />
                </> : null}
                {six && done ? [ROW.egfr, ROW.ldl].map((y) => <div key={y} style={{ position: "absolute", left: 4, right: 4, top: (y * TW) / PAGE_CSS_W - 2, height: 5, borderRadius: 2, background: red }} />) : null}
              </Page>
              {six && done ? <div style={{ position: "absolute", inset: 0, boxShadow: `inset 0 0 0 3px ${red}` }} /> : null}
            </div>
          );
        })}
        <div style={{ ...card, position: "absolute", left: ZOOM.x, top: ZOOM.y, width: ZOOM.w, height: ZOOM.h, overflow: "hidden", opacity: focus, transform: `scale(${0.6 + 0.4 * focus})`, transformOrigin: "30% 50%" }}>
          <div style={{ position: "absolute", left: 0, top: -ZOFF }}>
            <Page n={6} w={ZOOM.w}>
              {context.map((c) => "row" in c ? (
                <div key={c.t} style={{ position: "absolute", left: 30 * ZS, top: c.row * ZS - 4, width: 876 * ZS, height: 26 * ZS, borderRadius: 4, background: `rgba(220,38,38,${0.14 * pop(f, c.at - 6, 14)})`, boxShadow: `0 0 0 ${2.5 * pop(f, c.at - 6, 14)}px ${red}` }} />
              ) : null)}
            </Page>
          </div>
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", pointerEvents: "none" }}>
          {context.map((c, i) => "row" in c ? (
            <path key={c.t} d={`M 680 ${430 + i * 78} C 780 ${430 + i * 78}, 790 ${zoomRowY(c.row)}, ${ZOOM.x + 24} ${zoomRowY(c.row)}`} fill="none" stroke={brand} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ramp(f, c.at - 6, c.at + 14)} />
          ) : null)}
        </svg>
        {context.map((c) => "row" in c ? (
          <div key={c.t} style={{ position: "absolute", left: ZOOM.x + ZOOM.w - 430, top: zoomRowY(c.row) - 58, padding: "6px 12px", borderRadius: 8, background: red, color: "white", fontFamily: ui, fontSize: 20, fontWeight: 600, whiteSpace: "nowrap", opacity: pop(f, c.at + 8, 14), transform: `translateY(${(1 - pop(f, c.at + 8, 14)) * 10}px)` }}>{c.label}</div>
        ) : null)}
      </AbsoluteFill>
      <Voice clip={vo.scan} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- 6. The decision, as a simplified version of the review screen ----------

// The decision timeline, keyed to the words: kidney line first, then "For each one...".
const EACH_AT = VO_IN + frames(vo.kidney) + 1;
const T = {
  why: cue(vo.each, "explains", EACH_AT),
  draft: cue(vo.each, "drafts", EACH_AT),
  edit: cue(vo.each, "edits", EACH_AT),
  call: cue(vo.each, "makes", EACH_AT),
};
const D2 = T.call + 9, D3 = T.call + 14, D4 = T.call + 19, SIGN = T.call + 25;
const DECIDE_LEN = Math.max(EACH_AT + frames(vo.each) + VO_OUT, SIGN + 6);

type Result = { name: string; sub: string; value: string; unit: string; flag: string; bad: boolean; why?: string; draft?: readonly [string, string]; edit?: string; active: number; typeAt?: readonly [number, number]; decided: number };
const results: readonly Result[] = [
  { name: "Kidney function", sub: "Lower than last year (68)", value: "54", unit: "eGFR", flag: "Low", bad: true, why: "His blood pressure tablets can affect the kidneys, so a drop needs a closer look.", draft: ["Down from 68 to 54 in a year, on blood pressure tablets. Repeat the test with a urine check and ", "review his medicines."], edit: "see him in two weeks.", active: 0, typeAt: [T.draft, T.draft + 30], decided: T.call + 2 },
  { name: "Cholesterol", sub: "Above target (3.5)", value: "4.9", unit: "LDL", flag: "High", bad: true, why: "His dad had a heart attack at 61, so high cholesterol matters more for him.", draft: ["Up from 3.9 to 4.9. Talk about starting a cholesterol tablet.", ""], active: T.call + 4, typeAt: [T.call + 5, T.call + 12], decided: D2 },
  { name: "Thyroid", sub: "Normal", value: "1.8", unit: "TSH", flag: "Normal", bad: false, active: D2 + 1, decided: D3 },
  { name: "Vitamin D", sub: "Normal", value: "62", unit: "nmol/L", flag: "Normal", bad: false, active: D3 + 1, decided: D4 },
];
const SIGN_READY = D4;
const SIGNED_AT = SIGN + 2;
const tone = (r: Result) => (r.bad ? red : green);
const current = (f: number) => [...results].reverse().find((r) => f >= r.active) ?? results[0];
function draftAt(r: Result, f: number) {
  if (!r.draft || !r.typeAt) return "";
  const [base, tail] = r.draft;
  const full = base + tail;
  if (f < r.typeAt[1]) return typed(full, f, r.typeAt[0], full.length / (r.typeAt[1] - r.typeAt[0]));
  if (!r.edit || f < T.edit) return full;
  if (f < T.edit + 8) return base + tail.slice(0, Math.max(0, Math.round(tail.length * (1 - (f - T.edit) / 8))));
  return base + typed(r.edit, f, T.edit + 8, r.edit.length / 14);
}

const RX = 960, RY = 150, RW = 820;

function Decide({ len }: { len: number }) {
  const f = useCurrentFrame();
  const enter = pop(f, 0, 200);
  const r = current(f);
  const idx = results.indexOf(r);
  const left = results.filter((x) => f < x.decided).length;
  const signed = f >= SIGNED_AT;
  const ready = f >= SIGN_READY;
  const show = ramp(f, 20, 34);
  const why = r.why ? pop(f, r === results[0] ? T.why : r.active + 1, 14) : 0;
  const text = draftAt(r, f);
  const edited = r.edit && f >= T.edit + 22;
  const pressed = f >= r.decided - 2;
  return (
    <Backdrop>
      <AbsoluteFill style={{ opacity: enter * fadeOut(f, len), transform: `translateY(${(1 - enter) * 40}px)`, fontFamily: ui, color: ink }}>
        <div style={{ ...card, position: "absolute", left: 140, top: RY, width: 760, height: 700, padding: "28px 30px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Logo size={34} /><span style={{ fontSize: 24, fontWeight: 700 }}>Blood test · Marcus Bell</span></div>
          <div style={{ fontSize: 19, color: muted, marginTop: 8 }}>The 4 results his doctor asked for, pulled from 10 pages</div>
          <div style={{ display: "grid", gap: 12, marginTop: 26 }}>
            {results.map((x, i) => {
              const p = pop(f, 6 + i * 5, 15);
              const on = !signed && x === r;
              const done = f >= x.decided;
              const call = x.bad ? pop(f, i === 0 ? cue(vo.kidney, "kidney", VO_IN) : cue(vo.kidney, "cholesterol", VO_IN), 12) : 1;
              return (
                <div key={x.name} style={{ height: 116, display: "flex", alignItems: "center", gap: 18, padding: "0 20px", borderRadius: 14, background: on ? `color-mix(in oklab, ${tone(x)} 8%, white)` : soft, boxShadow: on ? `0 0 0 2px ${tone(x)}` : undefined, opacity: p, transform: `translateX(${(1 - p) * -30}px)` }}>
                  <span style={{ width: 40, height: 40, borderRadius: 99, display: "grid", placeItems: "center", flexShrink: 0, background: done ? tone(x) : "white", boxShadow: `0 0 0 2px ${tone(x)}`, fontSize: 18, fontWeight: 700, transform: `scale(${done ? interpolate(pop(f, x.decided, 12), [0, 1], [0.6, 1]) : 1})` }}>
                    {done ? <Icon d={icon.check} size={22} color="white" stroke={3.2} /> : i + 1}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 26, fontWeight: 600 }}>{x.name}</div>
                    <div style={{ fontSize: 18, color: muted, marginTop: 2 }}>{x.sub}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 28, fontWeight: 700 }}>{x.value} <span style={{ fontSize: 16, color: muted, fontWeight: 500 }}>{x.unit}</span></div>
                    <span style={{ display: "inline-block", marginTop: 4, padding: "2px 10px", borderRadius: 99, fontSize: 16, fontWeight: 600, color: tone(x), background: `color-mix(in oklab, ${tone(x)} 12%, white)`, transform: `scale(${0.85 + 0.15 * call})` }}>{x.flag}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ ...card, position: "absolute", left: RX, top: RY, width: RW, height: 700, opacity: show }}>
          <div style={{ position: "absolute", left: 36, right: 36, top: 34, display: "flex", gap: 8 }}>
            {results.map((x) => <div key={x.name} style={{ flex: 1, height: 8, borderRadius: 9, background: tone(x), opacity: f >= x.decided || x === r ? 1 : 0.25 }} />)}
          </div>
          <div style={{ position: "absolute", left: 36, top: 62, fontSize: 18, color: muted }}>Result {idx + 1} of 4 · {signed ? "signed off" : `${left} left`}</div>
          <div style={{ position: "absolute", left: 36, top: 92, fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>{r.name}</div>
          <div style={{ position: "absolute", left: 36, top: 154, fontSize: 24, fontWeight: 500 }}>{r.value} {r.unit} · <span style={{ color: tone(r) }}>{r.bad ? `Lab flag: ${r.flag}` : "No lab flag"}</span></div>
          <div style={{ position: "absolute", left: 36, right: 36, top: 204, minHeight: 92, padding: "14px 18px", borderRadius: 12, background: "#FEF2F2", display: "flex", gap: 12, opacity: r.why ? why : 0, transform: `translateY(${(1 - why) * 10}px)` }}>
            <Icon d={icon.sparkles} size={22} color={brand} />
            <div style={{ fontSize: 20, lineHeight: 1.4 }}><b>Why it matters for Marcus: </b>{r.why}</div>
          </div>
          <div style={{ position: "absolute", left: 36, right: 36, top: 316, height: 150, padding: "14px 18px", borderRadius: 12, border: `2px solid ${text && !pressed ? brand : line}`, fontSize: 20, lineHeight: 1.45 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 600, color: edited ? ink : primary, marginBottom: 4 }}>
              <Icon d={edited ? icon.userCheck : icon.sparkles} size={16} color={edited ? ink : brand} />{r.bad ? (edited ? "AI draft, edited by the doctor" : "AI draft note") : "Note"}
            </div>
            {r.bad ? <span>{text}{text && !pressed && Math.floor(f / 8) % 2 ? <span style={{ borderLeft: `2px solid ${ink}`, marginLeft: 1 }} /> : null}</span> : <span style={{ color: muted }}>Normal result. Nothing to do.</span>}
          </div>
          <div style={{ position: "absolute", left: 36, right: 36, top: 490, display: "flex", gap: 14 }}>
            {[["Acknowledge", true], ["Incorrect flag", false]].map(([label, main]) => (
              <div key={String(label)} style={{ flex: 1, height: 64, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 600, background: main && pressed && !signed ? primary : "white", color: main && pressed && !signed ? "white" : main ? ink : muted, border: main && pressed && !signed ? "none" : `1.5px solid ${line}`, opacity: r.bad || main ? 1 : 0.5 }}>{label}</div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 36, right: 36, top: 600, height: 68, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, fontSize: 23, fontWeight: 600, background: ready ? primary : "white", color: ready ? "white" : "#A3A3A3", border: ready ? "none" : `1.5px solid ${line}` }}>
            <Icon d={signed ? icon.check : ready ? icon.check : icon.lock} size={22} color={ready ? "white" : "#A3A3A3"} stroke={2.6} />
            {signed ? "Signed off" : ready ? "Sign off report" : `Sign off report (${left} left)`}
          </div>
        </div>
      </AbsoluteFill>
      <Pointer f={f} keys={[[T.draft - 10, 1500, 900], [T.edit - 6, 1400, 556], [T.edit + 16, 1400, 556], [T.call - 2, 1180, 676], [D4 + 1, 1180, 676], [SIGN - 3, 1370, 788], [len, 1370, 788]]} clicks={[T.call, D2, D3, D4, SIGN]} />
      <Voice clip={vo.kidney} at={VO_IN} />
      <Voice clip={vo.each} at={EACH_AT} />
    </Backdrop>
  );
}

// ---------- 7. What doesn't add up: the note says one thing, the lab another ----------

function Conflict({ len }: { len: number }) {
  const f = useCurrentFrame();
  const head = pop(f, 4, 14);
  const a = pop(f, 6, 15);
  const b = pop(f, 12, 15);
  const quote = "Patient declined a blood test.";
  const blood = pop(f, cue(vo.conflict, "match", VO_IN) - 10, 12);
  const link = ramp(f, cue(vo.conflict, "match", VO_IN) - 4, cue(vo.conflict, "match", VO_IN) + 10);
  const badge = pop(f, cue(vo.conflict, "match", VO_IN) + 2, 11);
  const sent = pop(f, cue(vo.conflict, "lab", VO_IN), 12);
  const row = (name: string, value: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", borderRadius: 10, background: soft, fontSize: 24 }}>
      <span>{name} <span style={{ padding: "1px 8px", borderRadius: 6, fontWeight: 600, color: blood > 0.5 ? violet : ink, background: `rgba(124,58,237,${0.14 * blood})` }}>blood</span> test</span>
      <span style={{ color: muted }}>{value}</span>
    </div>
  );
  return (
    <Backdrop>
      <AbsoluteFill style={{ opacity: fadeOut(f, len), fontFamily: ui, color: ink }}>
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", fontSize: 26, color: muted, opacity: head }}>Another patient's report · sexual health check</div>
        <div style={{ ...card, position: "absolute", left: 200, top: 250, width: 640, height: 320, padding: "30px 32px", opacity: a, transform: `translateY(${(1 - a) * 30}px)`, boxShadow: link > 0 ? `0 0 0 ${3 * link}px ${violet}, ${card.boxShadow}` : card.boxShadow }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 600, color: violet }}><Icon d={icon.note} size={22} color={violet} />Doctor's note</div>
          <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.25, marginTop: 30 }}>“{typed(quote, f, 10, 2.4)}”</div>
        </div>
        <div style={{ ...card, position: "absolute", left: 1080, top: 250, width: 640, height: 320, padding: "30px 32px", opacity: b, transform: `translateY(${(1 - b) * 30}px)`, boxShadow: link > 0 ? `0 0 0 ${3 * link}px ${violet}, ${card.boxShadow}` : card.boxShadow }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 600 }}><Icon d={icon.flask} size={22} color={ink} />Lab report</div>
          <div style={{ display: "grid", gap: 12, marginTop: 26 }}>
            {row("HIV", "Negative")}
            {row("Syphilis", "Repeat")}
          </div>
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          <path d="M 840 410 L 1080 410" stroke={violet} strokeWidth={4} strokeDasharray="10 10" style={{ clipPath: `inset(0 ${(1 - link) * 100}% 0 0)` }} />
        </svg>
        <div style={{ position: "absolute", left: 960 - 46, top: 410 - 46, width: 92, height: 92, borderRadius: 99, background: violet, display: "grid", placeItems: "center", opacity: badge, transform: `scale(${badge})`, boxShadow: "0 12px 30px rgba(124,58,237,0.35)" }}>
          <Icon d={icon.alert} size={46} color="white" />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 650, display: "flex", justifyContent: "center", opacity: sent, transform: `scale(${0.8 + 0.2 * sent})` }}>
          <span style={{ fontSize: 30, fontWeight: 600, color: "white", background: violet, padding: "14px 26px", borderRadius: 12, display: "flex", gap: 12, alignItems: "center" }}><Icon d={icon.alert} size={26} color="white" />These don't match. Sent back to the doctor to check.</span>
        </div>
      </AbsoluteFill>
      <Voice clip={vo.conflict} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- 8. Every edit teaches the AI, with personal details removed ----------

function Learn({ len }: { len: number }) {
  const f = useCurrentFrame();
  const edit = pop(f, 2, 15);
  const flow = ramp(f, cue(vo.learn, "helps", VO_IN), cue(vo.learn, "ai", VO_IN));
  const ai = pop(f, cue(vo.learn, "ai", VO_IN) - 4, 13);
  const nextAt = cue(vo.learn, "better", VO_IN);
  const next = pop(f, nextAt, 14);
  const hide = ramp(f, cue(vo.learn, "personal", VO_IN), cue(vo.learn, "removed", VO_IN));
  const lock = pop(f, cue(vo.learn, "details", VO_IN), 13);
  const redact = (text: string, w: number) => (
    <span style={{ position: "relative", display: "inline-block" }}>
      <span style={{ opacity: 1 - hide }}>{text}</span>
      <span style={{ position: "absolute", left: 0, top: "16%", height: "68%", width: w * hide, borderRadius: 5, background: ink }} />
    </span>
  );
  return (
    <Backdrop>
      <AbsoluteFill style={{ opacity: fadeOut(f, len), fontFamily: ui, color: ink }}>
        <div style={{ ...card, position: "absolute", left: 960 - 440, top: 130, width: 880, padding: "26px 30px", opacity: edit, transform: `translateY(${(1 - edit) * 24}px)` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 20, fontWeight: 600, color: muted }}><Icon d={icon.userCheck} size={20} color={muted} /><span>Doctor's edit · {redact("Marcus Bell", 116)}, {redact("51", 24)}</span></span>
            <span style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", borderRadius: 99, background: soft, fontSize: 17, fontWeight: 600, opacity: lock, transform: `scale(${0.85 + 0.15 * lock})` }}><Icon d={icon.lock} size={16} color={ink} />Name and personal details removed</span>
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.4, marginTop: 14 }}>
            Repeat the test with a urine check and <span style={{ textDecoration: "line-through", color: "#A3A3A3" }}>review his medicines</span> <span style={{ fontWeight: 600, background: "#FEF2F2", borderRadius: 6, padding: "0 6px" }}>see him in two weeks.</span>
          </div>
        </div>
        <div style={{ position: "absolute", left: 958, top: 300, width: 4, height: 130 * flow, borderRadius: 2, background: brand }} />
        <div style={{ position: "absolute", left: 960 - 150, top: 440, width: 300, height: 64, borderRadius: 99, background: "#FEF2F2", boxShadow: `0 0 0 2px ${brand}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontSize: 22, fontWeight: 600, color: primary, opacity: ai, transform: `scale(${0.8 + 0.2 * ai})` }}>
          <Icon d={icon.sparkles} size={22} color={brand} />AI learns the edit
        </div>
        <div style={{ position: "absolute", left: 958, top: 504, width: 4, height: 56 * ramp(f, nextAt - 10, nextAt), borderRadius: 2, background: brand }} />
        <div style={{ ...card, position: "absolute", left: 960 - 440, top: 570, width: 880, padding: "22px 30px", opacity: next, transform: `translateY(${(1 - next) * 20}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 20, fontWeight: 600, color: green }}><Icon d={icon.check} size={20} color={green} stroke={3} />Next draft, closer to what the doctor writes</div>
          <div style={{ fontSize: 28, lineHeight: 1.4, marginTop: 10 }}>Repeat the test with a urine check and see the patient in two weeks.</div>
        </div>
      </AbsoluteFill>
      <Voice clip={vo.learn} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- 9. Close ----------

function Close() {
  const f = useCurrentFrame();
  const title = pop(f, VO_IN, 18);
  const lineIn = ramp(f, cue(vo.close, "lab", VO_IN) - 4, cue(vo.close, "lab", VO_IN) + 10);
  return (
    <Backdrop>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center", fontFamily: ui }}>
        <div style={{ ...outlined(150), display: "flex", alignItems: "center", gap: 36, opacity: title, transform: `scale(${0.94 + 0.06 * title})` }}><Logo size={140} /><span><span style={{ color: brand }}>Red</span>Reports</span></div>
        <div style={{ fontSize: 40, fontWeight: 500, color: muted, marginTop: 26, opacity: lineIn, transform: `translateY(${(1 - lineIn) * 10}px)` }}>Lab results, read in context.</div>
      </AbsoluteFill>
      <Sound clip={vo.close} at={VO_IN} />
    </Backdrop>
  );
}

// ---------- Timeline ----------

// Each scene lasts as long as its line, so the voice never stops for long. The close takes what is left of exactly 60 seconds.
const fit = (clip: Clip) => VO_IN + frames(clip) + VO_OUT;
const timed = [
  ["patient", fit(vo.patient), Patient], ["consult", fit(vo.consult), Consult], ["forgot", fit(vo.forgot), Forgot],
  ["before", fit(vo.before), Before], ["scan", fit(vo.scan), Scan], ["decide", DECIDE_LEN, Decide],
  ["conflict", fit(vo.conflict), Conflict], ["learn", fit(vo.learn), Learn],
] as const;
const DURATION = 60 * FPS;
const used = timed.reduce((sum, [, len]) => sum + len, 0);
const scenes = [...timed, ["close", DURATION - used, Close] as const];
export const TOTAL = scenes.reduce((sum, [, len]) => sum + len, 0);

export function Pitch() {
  let from = 0;
  return (
    <AbsoluteFill style={{ background: "white" }}>
      {scenes.map(([name, len, Scene]) => {
        const start = from;
        from += len;
        return <Sequence key={name} name={name} from={start} durationInFrames={len}><Scene len={len} /></Sequence>;
      })}
    </AbsoluteFill>
  );
}
