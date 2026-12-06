import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { loadFont as loadUi } from "@remotion/google-fonts/Geist";
import { loadFont as loadDisplay } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadLabel } from "@remotion/google-fonts/Tomorrow";
import { vo, type Clip } from "./vo";

// Site tokens (src/app/globals.css): white base, ink text, brand orange accents, deep orange buttons.
const ink = "#1D1A17";
const muted = "#737373";
const line = "#E5E5E5";
const soft = "#F5F5F5";
const brand = "#E87304";
const primary = "#B95004";
const red = "#DC2626";
const green = "#15803D";
const violet = "#7C3AED";

const ui = loadUi("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] }).fontFamily;
const display = loadDisplay("normal", { weights: ["700"], subsets: ["latin"] }).fontFamily;
const label = loadLabel("normal", { weights: ["600"], subsets: ["latin"] }).fontFamily;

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
  panel: <><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /><path d="m16 15-3-3 3-3" /></>,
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

// The site's .campus-title: IBM Plex Mono, uppercase, orange fill with an ink outline.
const outlined = (size: number): CSSProperties => ({
  fontFamily: display, fontWeight: 700, fontSize: size, lineHeight: 1.02, textTransform: "uppercase", color: brand,
  WebkitTextStroke: `${size * 0.09}px ${ink}`, paintOrder: "stroke fill", letterSpacing: -size * 0.02,
});
// The site's .campus-tagline: Tomorrow, uppercase, tracked.
const tag: CSSProperties = { fontFamily: label, fontWeight: 600, fontSize: 22, letterSpacing: "0.14em", textTransform: "uppercase", color: brand };

function Chapter({ n, text, at = 0, until = 1e6 }: { n: string; text: string; at?: number; until?: number }) {
  const f = useCurrentFrame();
  const p = pop(f, at, 200) * (1 - ramp(f, until, until + 8));
  return (
    <div style={{ position: "absolute", left: 80, top: 64, display: "flex", alignItems: "center", gap: 14, opacity: p, transform: `translateX(${(1 - p) * -30}px)` }}>
      <span style={{ ...tag, color: "white", background: primary, padding: "6px 12px", borderRadius: 6, letterSpacing: "0.08em" }}>{n}</span>
      <span style={tag}>{text}</span>
    </div>
  );
}

// Captions from the voiceover's word timings: the phrase being spoken, with the current word in orange.
function Captions({ clip, at, top = false }: { clip: Clip; at: number; top?: boolean }) {
  const f = useCurrentFrame();
  const t = (f - at) / FPS;
  const chunks: (typeof clip.words[number])[][] = [[]];
  for (const w of clip.words) {
    const cur = chunks[chunks.length - 1];
    cur.push(w);
    if (/[.,]$/.test(w[0]) || cur.length >= 7) chunks.push([]);
  }
  const live = chunks.filter((c) => c.length).find((c, i, all) => t >= c[0][1] - 0.12 && t <= (all[i + 1]?.[0][1] ?? c[c.length - 1][2] + 0.4) - 0.12);
  if (!live) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, [top ? "top" : "bottom"]: top ? 40 : 56, display: "flex", justifyContent: "center", zIndex: 50 }}>
      <div style={{ padding: "14px 26px", borderRadius: 14, background: "rgba(255,255,255,0.96)", boxShadow: "0 10px 40px rgba(29,26,23,0.14), 0 0 0 1px rgba(29,26,23,0.06)", fontFamily: ui, fontWeight: 600, fontSize: 40, letterSpacing: -0.5, display: "flex", gap: 12 }}>
        {live.map(([w, s]) => <span key={`${w}${s}`} style={{ color: t >= s ? (t < s + 0.35 ? primary : ink) : "#BDBDBD" }}>{w}</span>)}
      </div>
    </div>
  );
}

function Voice({ clip, at, top }: { clip: Clip; at: number; top?: boolean }) {
  return (
    <>
      <Sequence from={at} layout="none"><Audio src={staticFile(clip.file)} /></Sequence>
      <Captions clip={clip} at={at} top={top} />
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

// ---------- 1. Hook: ten pages, one result ----------

function Hook({ len }: { len: number }) {
  const f = useCurrentFrame();
  const spread = ramp(f, 22, 52);
  const lift = pop(f, 62, 13);
  const thumbW = 150;
  return (
    <Backdrop>
      <AbsoluteFill style={{ opacity: fadeOut(f, len) }}>
        <div style={{ position: "absolute", top: 120, left: 0, right: 0, textAlign: "center", ...outlined(132), opacity: ramp(f, 60, 68), transform: `scale(${0.9 + 0.1 * pop(f, 60, 12)})` }}>
          Page 6<span style={{ opacity: ramp(f, 104, 112) }}> of 10</span>
        </div>
        {Array.from({ length: 10 }, (_, i) => {
          const drop = pop(f, i * 2, 16);
          const x = interpolate(spread, [0, 1], [960 - thumbW / 2 + (i - 4.5) * 6, 960 - (10 * thumbW + 9 * 22) / 2 + i * (thumbW + 22)]);
          const rot = interpolate(spread, [0, 1], [(i - 4.5) * 2.5, 0]);
          const six = i === 5;
          const dim = six ? 1 : interpolate(lift, [0, 1], [1, 0.35]);
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 470, opacity: drop * dim, zIndex: six ? 5 : 1, transform: `translateY(${(1 - drop) * -120 - (six ? lift * 70 : 0)}px) rotate(${rot}deg) scale(${six ? 1 + lift * 0.9 : 1})`, transformOrigin: "50% 50%" }}>
              <Page n={i + 1} w={thumbW}>
                {six ? [ROW.egfr, ROW.ldl].map((y) => (
                  <div key={y} style={{ position: "absolute", left: 4, right: 4, top: (y * thumbW) / PAGE_CSS_W - 2, height: 5, borderRadius: 2, background: red, opacity: lift * (0.55 + 0.45 * Math.sin(f / 5)) }} />
                )) : null}
              </Page>
              {six ? <div style={{ position: "absolute", inset: -6, borderRadius: 4, boxShadow: `0 0 0 ${3 * lift}px ${red}`, opacity: lift }} /> : null}
            </div>
          );
        })}
      </AbsoluteFill>
      <Voice clip={vo.hook} at={8} />
    </Backdrop>
  );
}

// ---------- 2. Consult: an AI scribe drafts the notes ----------

const said = [
  { who: "GP", text: "How have you been since the ramipril went up?", at: 10 },
  { who: "Marcus", text: "Fine. Dad had a heart attack at sixty, so I worry.", at: 42 },
  { who: "GP", text: "Let's do your annual bloods. Kidneys and cholesterol.", at: 76 },
] as const;
const drafted = [
  { k: "Medication", v: "Ramipril, an ACE inhibitor", at: 62 },
  { k: "Family history", v: "Father, heart attack at 60", at: 92 },
  { k: "Plan", v: "Bloods: eGFR, LDL, TSH, vitamin D", at: 122 },
] as const;

function Consult({ len }: { len: number }) {
  const f = useCurrentFrame();
  const enter = pop(f, 0, 200);
  const listening = 0.5 + 0.5 * Math.sin(f / 6);
  return (
    <Backdrop>
      <Chapter n="01" text="The consult" />
      <div style={{ ...card, position: "absolute", left: 150, top: 150, width: 1620, height: 800, overflow: "hidden", opacity: enter * fadeOut(f, len), transform: `translateY(${(1 - enter) * 50}px)` }}>
        <div style={{ height: 70, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px", borderBottom: `1px solid ${line}` }}>
          <span style={{ fontSize: 22 }}><b>Consult</b> <span style={{ color: muted }}>· Marcus Bell, 51 · Annual review</span></span>
          <span style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 18px", borderRadius: 99, background: "#FDF1E6", color: primary, fontSize: 18, fontWeight: 600, boxShadow: `0 0 0 ${2 + listening * 5}px rgba(232,115,4,${0.12 + 0.1 * listening})` }}>
            <Icon d={icon.mic} size={19} color={primary} />AI scribe listening
          </span>
        </div>
        <div style={{ display: "flex", height: 730 }}>
          <div style={{ flex: 1, padding: "30px 36px", position: "relative" }}>
            <div style={{ ...tag, fontSize: 16, color: muted }}>Live transcript</div>
            <div style={{ display: "grid", gap: 24, marginTop: 22 }}>
              {said.map((l) => f >= l.at ? (
                <div key={l.at} style={{ display: "flex", gap: 16, fontSize: 27, lineHeight: 1.35 }}>
                  <span style={{ width: 104, flexShrink: 0, color: l.who === "GP" ? primary : muted, fontWeight: 600 }}>{l.who}</span>
                  <span>{typed(l.text, f, l.at, 2.2)}</span>
                </div>
              ) : null)}
            </div>
            {/* The voice, as a live waveform. */}
            <div style={{ position: "absolute", left: 36, right: 36, bottom: 40, height: 150, display: "flex", alignItems: "center", gap: 6 }}>
              {Array.from({ length: 64 }, (_, i) => {
                const h = 10 + Math.abs(Math.sin(f / 4 + i * 0.55) * Math.cos(f / 9 + i * 0.21)) * 130;
                return <div key={i} style={{ flex: 1, height: h, borderRadius: 6, background: i % 2 ? brand : primary, opacity: 0.25 + 0.75 * (h / 140) }} />;
              })}
            </div>
          </div>
          <div style={{ width: 600, background: "#FAFAFA", borderLeft: `1px solid ${line}`, padding: "30px 30px", display: "grid", alignContent: "start", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, ...tag, fontSize: 16 }}>
              <Icon d={icon.sparkles} size={18} color={brand} />Notes drafted for the GP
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
      <Voice clip={vo.consult} at={6} />
    </Backdrop>
  );
}

// ---------- 3. Lab: order out, report back ----------

function Lab({ len }: { len: number }) {
  const f = useCurrentFrame();
  const enter = pop(f, 0, 200);
  const sent = f >= 26;
  const shrink = ramp(f, 28, 40);
  const travel = ramp(f, 34, 60);
  const arrive = pop(f, 60, 10);
  const hours = ramp(f, 64, 100);
  const minutes = Math.round(interpolate(hours, [0, 1], [9 * 60 + 10, 14 * 60 + 32]));
  const clock = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  const back = pop(f, 104, 13);
  // Order card to lab along a curve.
  const P0 = [700, 560], C = [1050, 300], P2 = [1440, 560];
  const at = (t: number) => [0, 1].map((k) => (1 - t) ** 2 * P0[k] + 2 * (1 - t) * t * C[k] + t ** 2 * P2[k]);
  const [dx, dy] = at(travel);
  return (
    <Backdrop>
      <Chapter n="02" text="The lab" />
      <AbsoluteFill style={{ opacity: fadeOut(f, len) }}>
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          <path d={`M${P0[0]} ${P0[1]} Q${C[0]} ${C[1]} ${P2[0]} ${P2[1]}`} fill="none" stroke={line} strokeWidth={4} strokeDasharray="10 12" />
          <path d={`M${P0[0]} ${P0[1]} Q${C[0]} ${C[1]} ${P2[0]} ${P2[1]}`} fill="none" stroke={brand} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - travel} />
        </svg>
        <div style={{ ...card, position: "absolute", left: 190, top: 330, width: 520, padding: 32, opacity: enter * (1 - shrink), transform: `scale(${1 - shrink * 0.6})`, transformOrigin: "100% 50%" }}>
          <div style={{ fontSize: 17, color: muted }}>Lab order · DEMO-108</div>
          <div style={{ fontSize: 32, fontWeight: 600, marginTop: 4 }}>Annual health check</div>
          <div style={{ display: "grid", gap: 10, marginTop: 20 }}>
            {["eGFR", "LDL cholesterol", "TSH", "Vitamin D"].map((t, i) => {
              const on = pop(f, 2 + i * 4, 14);
              return (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22 }}>
                  <span style={{ width: 26, height: 26, borderRadius: 7, background: primary, display: "grid", placeItems: "center", transform: `scale(${on})` }}><Icon d={icon.check} size={16} color="white" stroke={3} /></span>{t}
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 24, height: 58, borderRadius: 10, background: primary, color: "white", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontSize: 21, fontWeight: 600 }}>
            <Icon d={sent ? icon.check : icon.send} size={20} color="white" />{sent ? "Sent" : "Send to lab"}
          </div>
        </div>
        {travel > 0 && travel < 1 ? <div style={{ position: "absolute", left: dx - 14, top: dy - 14, width: 28, height: 28, borderRadius: 99, background: brand, boxShadow: `0 0 0 8px rgba(232,115,4,0.2)` }} /> : null}
        {/* The lab: an analyser that spins while hours pass. */}
        <div style={{ position: "absolute", left: P2[0] - 110, top: P2[1] - 110, width: 220, height: 220 }}>
          <svg width={220} height={220} style={{ position: "absolute", transform: `rotate(${f * 4}deg)`, opacity: ramp(f, 58, 66) * (1 - ramp(f, 100, 108)) }}>
            <circle cx={110} cy={110} r={104} fill="none" stroke={brand} strokeWidth={5} strokeDasharray="6 18" strokeLinecap="round" />
          </svg>
          <div style={{ position: "absolute", inset: 22, borderRadius: 99, background: "white", boxShadow: `0 0 0 ${3 + arrive * 3}px ${travel >= 1 ? primary : line}, 0 20px 50px rgba(29,26,23,0.12)`, display: "grid", placeItems: "center", transform: `scale(${0.9 + 0.1 * arrive})` }}>
            <Icon d={icon.flask} size={70} color={travel >= 1 ? primary : muted} stroke={1.8} />
          </div>
          <div style={{ position: "absolute", top: 236, left: -60, right: -60, textAlign: "center", ...tag, fontSize: 18, color: ink }}>Synthetic Pathology</div>
          <div style={{ position: "absolute", top: 272, left: -60, right: -60, textAlign: "center", fontFamily: display, fontWeight: 700, fontSize: 54, color: ink, opacity: ramp(f, 62, 68) }}>{clock}</div>
        </div>
        {/* Ten pages fan out of the lab and the report lands. */}
        {Array.from({ length: 10 }, (_, i) => {
          const p = pop(f, 104 + i * 2, 15);
          return <div key={i} style={{ position: "absolute", left: P2[0] - 40, top: P2[1] - 56, opacity: p * (1 - ramp(f, 140, 150)), transform: `translate(${-p * (380 + i * 18)}px, ${p * (i - 4.5) * 34}px) rotate(${(i - 4.5) * 5 * p}deg)` }}><Page n={i + 1} w={80} /></div>;
        })}
        <div style={{ ...card, position: "absolute", right: 70, top: 150, width: 540, padding: "20px 22px", display: "flex", gap: 16, alignItems: "center", opacity: back, transform: `translateY(${(1 - back) * -60}px)` }}>
          <span style={{ width: 54, height: 54, borderRadius: 14, background: "#FDF1E6", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon d={icon.bell} size={26} color={primary} /></span>
          <div>
            <div style={{ fontSize: 16, color: muted }}>New report · 14:32</div>
            <div style={{ fontSize: 22, fontWeight: 600, marginTop: 2 }}>Annual health check, Marcus Bell</div>
            <div style={{ fontSize: 17, color: red, marginTop: 2, fontWeight: 500 }}>10 pages · 2 lab flags</div>
          </div>
        </div>
      </AbsoluteFill>
      <Pointer f={f} keys={[[0, 900, 900], [20, 450, 720], [30, 455, 724], [50, 700, 980]]} clicks={[26]} />
      <Voice clip={vo.lab} at={4} />
    </Backdrop>
  );
}

// ---------- 4. Today: the GP hunts ----------

const pains = [
  { d: icon.search, t: "Hunting for what matters", at: 66 },
  { d: icon.clock, t: "Squeezed between patients", at: 118 },
  { d: icon.files, t: "Ten pages, scroll by scroll", at: 160 },
  { d: icon.unlink, t: "No link to why it was ordered", at: 216 },
] as const;

function Before({ len }: { len: number }) {
  const f = useCurrentFrame();
  const enter = pop(f, 0, 200);
  const W = 700;
  const PH = (PAGE_CSS_H * W) / PAGE_CSS_W;
  const step = PH + 20;
  const target = 5 * step + (ROW.egfr * W) / PAGE_CSS_W - 300;
  const keys = [[0, 0], [40, 0.7 * step], [58, 0.5 * step], [100, 2.1 * step], [118, 1.9 * step], [168, 3.5 * step], [192, 3.2 * step], [250, target]] as const;
  const scroll = track(f, keys);
  const speed = Math.abs(track(f + 1, keys) - scroll);
  const found = pop(f, 258, 12);
  return (
    <Backdrop>
      <Chapter n="03" text="Today" />
      <div style={{ position: "absolute", left: 90, top: 150, width: 1000, height: 830, borderRadius: 12, overflow: "hidden", background: "#D9D9D9", boxShadow: "0 30px 80px rgba(29,26,23,0.15)", opacity: enter * fadeOut(f, len), transform: `translateY(${(1 - enter) * 40}px)` }}>
        <div style={{ height: 50, background: "#F2F2F2", borderBottom: "1px solid #CFCFCF", display: "flex", alignItems: "center", gap: 10, padding: "0 18px", fontFamily: ui, fontSize: 17, color: "#555" }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c }} />)}
          <span style={{ marginLeft: 14 }}>annual-health-check.pdf</span>
          <span style={{ marginLeft: "auto" }}>Page {Math.min(10, Math.floor((scroll + 300) / step) + 1)} of 10</span>
        </div>
        <div style={{ position: "absolute", top: 50, left: 0, right: 0, bottom: 0, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 150, top: 20 - scroll, display: "grid", gap: 20, filter: speed > 6 ? `blur(${Math.min(5, speed / 30)}px)` : undefined }}>
            {Array.from({ length: 10 }, (_, i) => (
              <Page key={i} n={i + 1} w={W}>
                {i === 5 ? <div style={{ position: "absolute", left: 20, right: 20, top: (ROW.egfr * W) / PAGE_CSS_W - 6, height: 30, borderRadius: 6, boxShadow: `0 0 0 ${4 * found}px ${red}`, background: `rgba(220,38,38,${0.12 * found})` }} /> : null}
              </Page>
            ))}
          </div>
        </div>
        <div style={{ position: "absolute", left: 450, top: 270, opacity: found, transform: `scale(${found})` }}>
          <span style={{ ...tag, fontSize: 18, color: "white", background: red, padding: "8px 14px", borderRadius: 8 }}>Found it. Page 6.</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1150, top: 200, width: 680, display: "grid", gap: 22 }}>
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
      <Pointer f={f} keys={[[10, 700, 600], [60, 760, 640], [120, 720, 560], [200, 780, 620], [250, 640, 470]]} clicks={[]} />
      <Voice clip={vo.before} at={4} />
    </Backdrop>
  );
}

// ---------- 5. With Campus Clash: the review screen, as the site draws it ----------

const SIDE = 230;
const DOC_R = 1120;
const PAGE_W = 760;
const P = PAGE_W / PAGE_CSS_W;
const PAGE_H = PAGE_CSS_H * P;
const GAP = 24;
const DOC_TOP = 96;
const DOC_X = (DOC_R - SIDE - PAGE_W) / 2;
const box = (y: number) => ({ x: 38 * P, y: y * P, w: 868 * P, h: 20 * P });

type Item = { id: keyof typeof ROW; n: number; name: string; result: string; flag?: string; reason: string; state: "flag" | "normal"; text?: string; textStart?: number; perFrame?: number; decided: number };
// The eGFR draft is what the model wrote for this report in tests/ai.
const items: readonly Item[] = [
  { id: "egfr", n: 1, name: "eGFR", result: "54 mL/min/1.73m2", flag: "Low", reason: "The lab flagged it Low: 54 against a range above 60.", state: "flag", text: "eGFR 54, down from 68 a year ago, on ramipril. Repeat eGFR with urine ACR to confirm, and review BP and medications.", textStart: 242, perFrame: 3.6, decided: 362 },
  { id: "ldl", n: 2, name: "LDL cholesterol", result: "4.9 mmol/L", flag: "High", reason: "The lab flagged it High: 4.9 against a target below 3.5.", state: "flag", text: "Family history of early heart disease. Discuss starting a statin.", textStart: 402, perFrame: 1.8, decided: 472 },
  { id: "tsh", n: 3, name: "TSH", result: "1.8 mIU/L", reason: "Inside the lab range of 0.4 to 4.0, no flag.", state: "normal", decided: 500 },
  { id: "vitd", n: 4, name: "Vitamin D", result: "62 nmol/L", reason: "Inside the lab range of 50 to 150, no flag.", state: "normal", decided: 527 },
];
const SIGNED = 572;
const colorOf = (it: Item) => (it.state === "flag" ? red : green);
const activeAt = (f: number) => items.find((it) => f < it.decided) ?? items[items.length - 1];
const noteAt = (it: Item, f: number) => (it.text && it.textStart !== undefined ? typed(it.text, f, it.textStart, it.perFrame ?? 2) : "");
const scrollAt = (f: number) => track(f, [[100, 0], [168, 5 * (PAGE_H + GAP) + ROW.egfr * P - 230]]);

function Marks({ f }: { f: number }) {
  const active = activeAt(f);
  const signed = f >= SIGNED;
  return (
    <>
      {items.map((it, i) => {
        const b = box(ROW[it.id]);
        const show = ramp(f, 170 + i * 4, 182 + i * 4);
        const on = !signed && active.id === it.id;
        const done = f >= it.decided;
        const c = colorOf(it);
        const badge = 19;
        return (
          <div key={it.id} style={{ position: "absolute", left: b.x, top: b.y, width: b.w * show, height: b.h, borderLeft: `3px solid ${c}`, borderRadius: 3, background: on ? `color-mix(in oklab, ${c} 20%, transparent)` : "transparent", boxShadow: on ? `0 0 0 1.5px ${c}` : undefined }}>
            <div style={{ position: "absolute", left: -badge - 4, top: (b.h - badge) / 2, width: badge, height: badge, borderRadius: 99, display: "grid", placeItems: "center", background: done ? c : "white", boxShadow: `0 0 0 1.5px ${c}`, fontFamily: ui, fontSize: 11, fontWeight: 700, color: ink, opacity: show, transform: `scale(${done ? interpolate(pop(f, it.decided, 12), [0, 1], [0.6, 1]) : 1})` }}>
              {done ? <Icon d={icon.check} size={12} color="white" stroke={3.4} /> : it.n}
            </div>
          </div>
        );
      })}
      {items.map((it) => {
        const text = noteAt(it, f);
        if (!text) return null;
        const b = box(ROW[it.id]);
        const c = colorOf(it);
        const open = !signed && activeAt(f).id === it.id;
        return open ? (
          <div key={it.id} style={{ position: "absolute", top: b.y + b.h + 5, left: b.x + b.w - 340, width: 340, padding: "7px 10px", borderRadius: 8, background: "white", border: `1px solid color-mix(in oklab, ${c} 45%, transparent)`, boxShadow: "0 6px 20px rgba(29,26,23,0.12)", display: "flex", gap: 7, fontFamily: ui, fontSize: 13, lineHeight: 1.35, color: ink, zIndex: 2 }}>
            <div style={{ marginTop: 1 }}><Icon d={icon.note} size={14} color={c} /></div>
            <span>{text}</span>
          </div>
        ) : (
          <div key={it.id} style={{ position: "absolute", top: b.y + b.h / 2 - 9, left: b.x + b.w + 4, width: 18, height: 18, borderRadius: 99, background: "white", boxShadow: `0 0 0 1.5px ${c}`, display: "grid", placeItems: "center" }}>
            <Icon d={icon.note} size={11} color={c} />
          </div>
        );
      })}
    </>
  );
}

const Kbd = ({ k, on }: { k: string; on: boolean }) => <span style={{ fontSize: 11, padding: "1px 5px", borderRadius: 4, border: `1px solid ${on ? "rgba(255,255,255,0.5)" : line}`, opacity: 0.8 }}>{k}</span>;

function Panel({ f }: { f: number }) {
  const it = activeAt(f);
  const idx = items.indexOf(it);
  const left = items.filter((x) => f < x.decided).length;
  const signed = f >= SIGNED;
  const ready = left === 0;
  const show = ramp(f, 172, 190);
  const text = noteAt(it, f);
  const needs = it.state === "flag";
  const decided = f >= it.decided;
  const btn = (labelText: string, k: string, filled: boolean, off: boolean, size = 17): ReactNode => (
    <div style={{ flex: 1, height: 54, borderRadius: 10, padding: "0 14px", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: size, fontWeight: 500, background: filled ? primary : "white", color: filled ? "white" : off ? "#A3A3A3" : ink, border: filled ? "none" : `1px solid ${line}` }}>
      {labelText}<Kbd k={k} on={filled} />
    </div>
  );
  return (
    <div style={{ position: "absolute", left: DOC_R, top: 52, width: 560, bottom: 0, borderLeft: `1px solid ${line}`, background: "white", fontFamily: ui, color: ink }}>
      <div style={{ height: 44, display: "flex", gap: 6, alignItems: "center", padding: "0 16px", borderBottom: `1px solid ${line}` }}>
        <Icon d={icon.left} size={18} color={ink} />
        <div style={{ flex: 1, display: "flex", gap: 6, padding: "0 10px" }}>
          {items.map((x) => <div key={x.id} style={{ flex: 1, height: 7, borderRadius: 9, background: colorOf(x), opacity: show * (f >= x.decided || x.id === it.id ? 1 : 0.3), outline: x.id === it.id && !signed ? `1.5px solid ${ink}` : undefined, outlineOffset: 2 }} />)}
        </div>
        <Icon d={icon.right} size={18} color={ink} />
      </div>
      <div style={{ padding: "22px 24px", opacity: show }}>
        <div style={{ fontSize: 14, color: muted }}>Result {idx + 1} of 4 · {signed ? "Signed off" : `${left} left`}</div>
        <div style={{ fontSize: 34, fontWeight: 600, marginTop: 6, letterSpacing: -0.5 }}>{it.name}</div>
        <div style={{ display: "flex", gap: 12, alignItems: "baseline", marginTop: 6 }}>
          <span style={{ fontSize: 21, fontWeight: 500 }}>{it.result}</span>
          <span style={{ fontSize: 15, fontWeight: 500, color: colorOf(it) }}>{it.flag ? `Lab flag: ${it.flag}` : "No lab flag"}</span>
        </div>
        <div style={{ fontSize: 16, marginTop: 12, lineHeight: 1.45 }}>{it.reason}</div>
        <div style={{ marginTop: 18, padding: 14, borderRadius: 10, background: soft, fontSize: 14, lineHeight: 1.8 }}>
          <div><b>Ordered for:</b> Annual review for treated hypertension</div>
          <div><b>Last visit, 28 Nov 2025:</b> Blood pressure controlled on ramipril…</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 16, right: 16, top: 486, display: "grid", gap: 10, opacity: show }}>
        <div style={{ fontSize: 15, fontWeight: 500 }}>Your reasoning{needs ? "" : " (optional)"}</div>
        {it.id === "egfr" && f < 242 ? (
          <div style={{ minHeight: 50, borderRadius: 10, border: `1px dashed ${f >= 234 ? ink : line}`, padding: "10px 12px", fontSize: 15, color: muted, display: "flex", gap: 8, alignItems: "center", background: f >= 234 ? "#FDF6EF" : "white" }}>
            <Icon d={icon.sparkles} size={16} color={brand} />
            <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><b style={{ color: ink }}>Use suggestion: </b>{items[0].text}</span><Kbd k="U" on={false} />
          </div>
        ) : null}
        <div style={{ minHeight: 84, borderRadius: 10, border: `1.5px solid ${text && !decided ? brand : line}`, padding: "10px 12px", fontSize: 16, lineHeight: 1.4, color: text ? ink : "#A3A3A3" }}>
          {text || (needs ? "Why you made this call" : "Add a note if needed")}
          {text && !decided && Math.floor(f / 8) % 2 ? <span style={{ borderLeft: `2px solid ${ink}`, marginLeft: 1 }} /> : null}
        </div>
        {signed ? null : (
          <div style={{ display: "flex", gap: 10 }}>
            {needs ? <>{btn("Acknowledge", "A", decided || Boolean(text), !text)}{btn("Note as incorrectly flagged", "F", false, !text, 13)}</> : btn("Acknowledge", "A", true, false)}
          </div>
        )}
      </div>
      <div style={{ position: "absolute", left: 16, right: 16, bottom: 16, height: 56, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", fontSize: 18, fontWeight: 500, background: ready ? primary : "white", color: ready ? "white" : "#A3A3A3", border: ready ? "none" : `1px solid ${line}`, opacity: show }}>
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}>{signed ? <><Icon d={icon.check} size={18} color="white" stroke={3} />Signed off</> : ready ? "Sign off report" : `Sign off report (${left} left)`}</span>
        <Kbd k="S" on={ready} />
      </div>
    </div>
  );
}

const queue = [
  ["Wound culture", "Ruth Adeyemi", 3], ["Colon resection", "Tomas Lindqvist", 4], ["Skin biopsy", "Grace Whitfield", 3],
  ["STI screen", "Aisha Rahman", 6], ["Blood tests", "Ines Okafor", 4], ["Annual health check", "Marcus Bell", 4],
] as const;

function Sidebar({ f }: { f: number }) {
  const signed = f >= SIGNED;
  return (
    <div style={{ position: "absolute", left: 0, top: 52, width: SIDE, bottom: 0, borderRight: `1px solid ${line}`, background: "white", fontFamily: ui, color: ink, padding: "14px 10px" }}>
      <div style={{ width: 42, height: 42, borderRadius: 8, background: soft, display: "grid", placeItems: "center" }}><Icon d={icon.panel} size={18} color={ink} stroke={2} /></div>
      <div style={{ fontSize: 13, color: muted, margin: "16px 4px 10px" }}>Most urgent first · {signed ? 5 : 6} to sign off</div>
      {queue.map(([title, who, n]) => {
        const mine = title === "Annual health check";
        return (
          <div key={title} style={{ padding: "9px 10px", borderRadius: 8, background: mine ? soft : "transparent", marginBottom: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span>
              <span style={{ fontSize: 12, color: muted, whiteSpace: "nowrap" }}>{mine && signed ? "Signed off" : `${mine ? items.filter((x) => f < x.decided).length : n} to review`}</span>
            </div>
            <div style={{ fontSize: 13, color: muted, marginTop: 2 }}>{who}</div>
          </div>
        );
      })}
    </div>
  );
}

// Cursor through the review, in window coordinates: [frame, x, y].
const path = [[185, 1560, 980], [232, 1400, 592], [300, 1400, 596], [350, 1265, 689], [372, 1265, 692], [392, 1380, 610], [460, 1265, 689], [490, 1400, 689], [520, 1400, 689], [560, 1400, 901], [600, 1560, 980]] as const;
const clicks = [238, 357, 397, 468, 496, 523, 568];
// Local frame to the screen's own timeline, so each action lands on the line of voiceover that names it.
const warp = [[0, 90], [130, 205], [135, 210], [290, 232], [300, 234], [380, 280], [415, 355], [430, 362], [505, 440], [575, 540], [650, 568], [690, 615]] as const;

function Review({ len }: { len: number }) {
  const local = useCurrentFrame();
  const f = interpolate(local, warp.map((w) => w[0]), warp.map((w) => w[1]), clamp);
  const enter = pop(f, 90, 200);
  const cam = [[90, 1, 840, 472], [172, 1, 840, 472], [205, 1.42, 680, 350], [231, 1.42, 680, 350], [252, 1.18, 1050, 470], [372, 1.18, 1050, 470], [398, 1.25, 1000, 470], [470, 1.25, 1000, 470], [492, 1, 840, 472], [540, 1, 840, 472], [558, 1.35, 1350, 700], [578, 1.35, 1350, 700], [615, 1, 840, 472]] as const;
  const z = track(f, cam.map(([k, v]) => [k, v]));
  const fx = track(f, cam.map(([k, , v]) => [k, v]));
  const fy = track(f, cam.map(([k, , , v]) => [k, v]));
  const scroll = scrollAt(f);
  const speed = Math.abs(scrollAt(f + 1) - scroll);
  const page = Math.min(10, Math.floor((scroll + 300) / (PAGE_H + GAP)) + 1);
  return (
    <Backdrop>
      <div style={{ position: "absolute", width: 1680, height: 945, transformOrigin: "0 0", transform: `translate(${960 - fx * z}px, ${540 - fy * z + (1 - enter) * 60}px) scale(${z * (0.96 + enter * 0.04)})`, opacity: enter * fadeOut(local, len) }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 16, overflow: "hidden", background: "white", boxShadow: "0 40px 100px rgba(29,26,23,0.16), 0 0 0 1px rgba(29,26,23,0.07)" }}>
          <div style={{ height: 52, display: "flex", alignItems: "stretch", gap: 26, padding: "0 20px", borderBottom: `1px solid ${line}`, fontFamily: ui }}>
            <span style={{ alignSelf: "center", fontWeight: 700, fontSize: 18, color: ink, marginRight: 14 }}>Campus Clash <span style={{ fontWeight: 400, fontSize: 13, color: muted }}>Humans in the loop</span></span>
            {["Inbox", "Review", "Patients", "Summary"].map((t) => <span key={t} style={{ display: "flex", alignItems: "center", fontSize: 15, color: t === "Review" ? ink : muted, borderBottom: t === "Review" ? `2px solid ${primary}` : "2px solid transparent" }}>{t}</span>)}
            <span style={{ marginLeft: "auto", alignSelf: "center", fontSize: 13, color: muted }}>Synthetic data · Simulated suggestions</span>
          </div>
          <Sidebar f={f} />
          <div style={{ position: "absolute", left: SIDE, top: 52, width: DOC_R - SIDE, height: 44, display: "flex", alignItems: "center", gap: 22, padding: "0 18px", borderBottom: `1px solid ${line}`, fontFamily: ui, fontSize: 15, color: muted, background: "white", zIndex: 1 }}>
            <span style={{ flex: 1 }}><b style={{ color: ink, fontWeight: 600 }}>Annual health check</b> · Marcus Bell · DEMO-108 · Page {page} of 10</span>
            <span style={{ color: ink }}>Key</span>
            <Icon d={icon.minus} size={16} color={ink} /><span style={{ color: ink }}>80%</span><Icon d={icon.plus} size={16} color={ink} /><Icon d={icon.expand} size={16} color={ink} />
          </div>
          <div style={{ position: "absolute", left: SIDE, top: DOC_TOP, width: DOC_R - SIDE, bottom: 0, background: "#E8E8E8", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: DOC_X, top: 20 - scroll, display: "grid", gap: GAP, filter: speed > 4 ? `blur(${Math.min(6, speed / 25)}px)` : undefined }}>
              {Array.from({ length: 10 }, (_, i) => <Page key={i} n={i + 1} w={PAGE_W}>{i === 5 ? <Marks f={f} /> : null}</Page>)}
            </div>
          </div>
          <Panel f={f} />
        </div>
        <Pointer f={f} keys={path} clicks={clicks} />
      </div>
      <Chapter n="04" text="With Campus Clash" at={4} until={40} />
      <Voice clip={vo.opens} at={10} />
      <Voice clip={vo.egfr} at={135} />
      <Voice clip={vo.signoff} at={575} />
    </Backdrop>
  );
}

// ---------- 6. The note check, on the real app ----------

function Conflict({ len }: { len: number }) {
  const f = useCurrentFrame();
  const FIT = 1760 / 3200;
  const cam = [[0, 1, 1600, 900], [14, 1, 1600, 900], [44, 2.1, 2820, 430], [56, 2.1, 2820, 430], [86, 1.9, 1460, 755], [100, 1.9, 1460, 755], [136, 1.08, 1700, 640]] as const;
  const z = track(f, cam.map(([k, v]) => [k, v]));
  const x = track(f, cam.map(([k, , v]) => [k, v]));
  const y = track(f, cam.map(([k, , , v]) => [k, v]));
  const k = FIT * z;
  const ring = (bx: number, by: number, bw: number, bh: number, at: number) => {
    const on = pop(f, at, 12);
    return <div style={{ position: "absolute", left: bx - 14, top: by - 14, width: bw + 28, height: bh + 28, borderRadius: 18, border: `${7 / z}px solid ${violet}`, opacity: on, transform: `scale(${1.08 - 0.08 * on})` }} />;
  };
  const caught = pop(f, 104, 11);
  return (
    <Backdrop>
      <AbsoluteFill style={{ opacity: fadeOut(f, len) }}>
        <div style={{ position: "absolute", width: 3200, height: 1800, transformOrigin: "0 0", transform: `translate(${960 - x * k}px, ${540 - y * k}px) scale(${k})` }}>
          <Img src={staticFile("shots/review-conflict.png")} style={{ width: 3200, height: 1800, borderRadius: 24, boxShadow: "0 30px 120px rgba(29,26,23,0.18)" }} />
          {ring(2480, 360, 700, 100, 22)}
          {ring(560, 733, 1782, 43, 64)}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", opacity: caught, transform: `scale(${0.7 + 0.3 * caught})` }}>
          <span style={{ ...tag, fontSize: 26, color: "white", background: violet, padding: "12px 22px", borderRadius: 10, display: "flex", gap: 12, alignItems: "center" }}><Icon d={icon.check} size={24} color="white" stroke={3} />Caught before sign-off</span>
        </div>
      </AbsoluteFill>
      <Chapter n="05" text="Note check" until={14} />
      <Voice clip={vo.conflict} at={4} />
    </Backdrop>
  );
}

// ---------- 7. The loop ----------

function Loop({ len }: { len: number }) {
  const f = useCurrentFrame();
  const cx = 960, cy = 580, r = 280;
  const draw = ramp(f, 6, 90);
  const nodes = [
    { a: -90, d: icon.sparkles, t: "AI drafts", at: 8 },
    { a: 30, d: icon.userCheck, t: "GP decides", at: 34 },
    { a: 150, d: icon.refresh, t: "Edits teach the next draft", at: 60 },
  ];
  const orbit = ((f * 2.2) % 360) * (Math.PI / 180) - Math.PI / 2;
  const center = pop(f, 96, 12);
  return (
    <Backdrop>
      <Chapter n="06" text="The loop" />
      <AbsoluteFill style={{ opacity: fadeOut(f, len) }}>
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={line} strokeWidth={6} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={brand} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="round" />
          {draw >= 1 ? <circle cx={cx + r * Math.cos(orbit)} cy={cy + r * Math.sin(orbit)} r={13} fill={primary} /> : null}
        </svg>
        {nodes.map((n) => {
          const p = pop(f, n.at, 12);
          const rad = (n.a * Math.PI) / 180;
          return (
            <div key={n.t} style={{ position: "absolute", left: cx + r * Math.cos(rad) - 160, top: cy + r * Math.sin(rad) - 50, width: 320, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: p, transform: `scale(${p})` }}>
              <span style={{ width: 84, height: 84, borderRadius: 99, background: "white", boxShadow: `0 0 0 4px ${brand}, 0 14px 30px rgba(29,26,23,0.12)`, display: "grid", placeItems: "center" }}><Icon d={n.d} size={40} color={primary} stroke={2} /></span>
              <span style={{ fontFamily: ui, fontWeight: 600, fontSize: 26, color: ink, background: "white", padding: "2px 10px", borderRadius: 8, textAlign: "center" }}>{n.t}</span>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: cx - 260, top: cy - 70, width: 520, textAlign: "center", opacity: center, transform: `scale(${0.8 + 0.2 * center})` }}>
          <div style={outlined(58)}>Human in the loop</div>
          <div style={{ ...tag, fontSize: 16, color: muted, marginTop: 14 }}>Used · edited · overridden, on every decision</div>
        </div>
      </AbsoluteFill>
      <Voice clip={vo.loop} at={4} />
    </Backdrop>
  );
}

// ---------- 8. Close ----------

function Close() {
  const f = useCurrentFrame();
  const title = pop(f, 6, 12);
  return (
    <Backdrop>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        <div style={{ ...outlined(170), opacity: title, transform: `scale(${0.85 + 0.15 * title})` }}>Campus Clash</div>
        <div style={{ ...tag, fontSize: 28, marginTop: 22, opacity: ramp(f, 22, 32) }}>Humans in the loop</div>
        <div style={{ fontFamily: ui, fontWeight: 600, fontSize: 52, color: ink, marginTop: 44, display: "flex", gap: 18 }}>
          <span style={{ opacity: ramp(f, 50, 58) }}>Every result seen.</span>
          <span style={{ opacity: ramp(f, 104, 112), color: primary }}>Every call yours.</span>
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", bottom: 0, left: 0, height: 10, width: `${ramp(f, 4, 150) * 100}%`, background: brand }} />
      <Sequence from={6} layout="none"><Audio src={staticFile(vo.close.file)} /></Sequence>
    </Backdrop>
  );
}

// ---------- Timeline ----------

const scenes = [
  ["hook", 165, Hook], ["consult", 225, Consult], ["lab", 165, Lab], ["before", 330, Before],
  ["review", 690, Review], ["conflict", 175, Conflict], ["loop", 190, Loop], ["close", 180, Close],
] as const;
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
