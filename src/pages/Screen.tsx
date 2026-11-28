// 会場のプロジェクター用の画面（/Screen）。横長 16:9 で映す前提。
// 左：タイムテーブル（サイトの TIMETABLE と同じデータ。いまの時間帯が光り、時刻とともに自動で進む）
// 右：上にサイトのトップの QR、下に DanceNow（App Store）の QR（public/qr-site.svg・public/qr-dancenow.svg）
// キー操作（画面には出さない）：F = 全画面の切り替え
// マウスの矢印は、動かしている間だけ出し、3秒止めると消える（映したときに矢印が残らないように）
import { memo, useEffect, useState } from "react";

export type ScreenSlot = {
  time: string;
  name: string;
  role: string;
  subs?: Record<string, string[]>;
};

const COND = "'Barlow Condensed', sans-serif";
const MONO = "'DM Mono', monospace";
const JP = '"Hiragino Sans", "Yu Gothic UI", "Yu Gothic", Meiryo, "Noto Sans JP", sans-serif';
const BG = "#07080d";
const FG = "#d6e6f2";
const CYAN = "#6de4f5";

const pad = (n: number) => String(n).padStart(2, "0");

// ── 背景（サイトの1ページ目と同じ要素：うねる波の束・照準の円・漂う光・目盛り・点・ざらつき） ──
// 座標は 1600×900 の枠で書き、画面いっぱいに広げる（preserveAspectRatio="xMidYMid slice"）
const VW = 1600;
const VH = 900;
const WAVES = 15;
const CTR = 7;
const FOCAL_X = 1030; // 照準の円の横位置（タイムテーブルの右の空き。QR にかからないよう左寄り）
const WAVE_Y = 450; // 波の束の中心の高さ（2つの QR の間を通る）

function waveParams(i: number, t: number) {
  const yBase = WAVE_Y + (i - CTR) * 17;
  const ampBase = 12 + Math.abs(Math.sin(i * 0.88)) * 16;
  const amp = ampBase + Math.sin(t * 0.54 + i * 0.55) * 8;
  const freq = 0.0082 + Math.sin(i * 0.41) * 0.0015;
  const phase = i * 0.6 + Math.cos(i * 0.28) * 1.1 + t * (0.264 + i * 0.012);
  return { yBase, amp, freq, phase };
}
function wavePath(i: number, t: number) {
  const { yBase, amp, freq, phase } = waveParams(i, t);
  let d = "";
  for (let x = 0; x <= VW; x += 16) d += `${x ? "L" : "M"}${x},${(yBase + amp * Math.sin(x * freq + phase)).toFixed(1)}`;
  return d;
}
function focalY(t: number) {
  const { yBase, amp, freq, phase } = waveParams(CTR, t);
  return yBase + amp * Math.sin(FOCAL_X * freq + phase);
}
// 散らばった小さな点（毎回同じ位置）
const DOTS: [number, number][] = Array.from({ length: 34 }, (_, i) => [
  60 + ((i * 397) % 1480),
  60 + ((i * 263 + (i % 3) * 91) % 780),
]);

function Backdrop({ t }: { t: number }) {
  const fy = focalY(t);
  const blob = (cx: number, cy: number, rx: number, ry: number, k: number, fill: string) => (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx + Math.sin(t * (0.3 + k * 0.05)) * rx * 0.09}
      ry={ry + Math.cos(t * (0.23 + k * 0.04)) * ry * 0.1}
      fill={fill}
      transform={`rotate(${Math.sin(t * (0.15 + k * 0.03)) * 14},${cx},${cy})`}
    />
  );
  return (
    <svg className="sc-svg" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden>
      <defs>
        <filter id="sc-glow-sm" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="sc-glow-lg" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="14" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        {/* タイムテーブルの文字の上では波を薄くする */}
        <linearGradient id="sc-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.38" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="sc-mask"><rect width={VW} height={VH} fill="url(#sc-fade)" /></mask>
      </defs>

      {/* 漂う光 */}
      {blob(420, 300, 640, 420, 0, "rgba(20,50,88,0.22)")}
      {blob(1150, 520, 520, 360, 1, "rgba(10,32,68,0.16)")}
      {blob(800, 760, 600, 260, 2, "rgba(8,24,52,0.12)")}

      {/* 波の束と照準の円 */}
      <g mask="url(#sc-mask)">
        {Array.from({ length: WAVES }, (_, i) => {
          const dist = Math.abs(i - CTR);
          const ctr = dist === 0;
          const near = dist <= 2;
          const op = ctr ? 0.8 : near ? 0.3 - (dist - 1) * 0.07 : Math.max(0.05, 0.14 - dist * 0.018);
          return (
            <path key={i} d={wavePath(i, t)} stroke={CYAN} strokeWidth={ctr ? 1.6 : near ? 1 : 0.6} opacity={op} filter={ctr ? "url(#sc-glow-sm)" : undefined} />
          );
        })}
        <g className="sc-focal">
        <circle cx={FOCAL_X} cy={fy} r="96" stroke="rgba(109,228,245,0.16)" strokeWidth="1" strokeDasharray="5 13" />
        <circle cx={FOCAL_X} cy={fy} r="52" stroke={CYAN} strokeWidth="1.2" filter="url(#sc-glow-sm)" opacity="0.45" />
        <circle cx={FOCAL_X} cy={fy} r="8" fill={CYAN} opacity="0.6" filter="url(#sc-glow-lg)" />
        <circle cx={FOCAL_X} cy={fy} r="3" fill="#dff4ff" />
        {[[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy], k) => (
          <line key={k} x1={FOCAL_X + dx * 60} y1={fy + dy * 60} x2={FOCAL_X + dx * 76} y2={fy + dy * 76} stroke="rgba(109,228,245,0.45)" strokeWidth="1" />
        ))}
        </g>
      </g>

      {/* 左右の目盛り */}
      {Array.from({ length: 31 }, (_, i) => {
        const y = 90 + i * 24;
        const len = i % 5 === 0 ? 22 : 11;
        return (
          <g key={i} stroke="rgba(109,228,245,0.26)" strokeWidth="0.8">
            <line x1="22" y1={y} x2={22 + len} y2={y} />
            <line x1={VW - 22 - len} y1={y} x2={VW - 22} y2={y} />
          </g>
        );
      })}
      {/* 散らばった点 */}
      {DOTS.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="2.4" height="2.4" fill="rgba(109,228,245,0.4)" />
      ))}
      {/* 外枠の細い線 */}
      <rect x="16" y="16" width={VW - 32} height={VH - 32} stroke="rgba(109,228,245,0.07)" strokeWidth="1" />
    </svg>
  );
}

// ざらつき（動かない別の層にして、波が動くたびに描き直さないようにする）
const Grain = memo(function Grain() {
  return (
    <svg className="sc-svg" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <filter id="sc-grain" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="linearRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.68" numOctaves="4" stitchTiles="stitch" result="n" />
          <feColorMatrix type="saturate" values="0" in="n" result="g" />
          <feBlend in="SourceGraphic" in2="g" mode="overlay" result="b" />
          <feComposite in="b" in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <rect width={VW} height={VH} fill="rgba(7,8,13,0.5)" filter="url(#sc-grain)" />
    </svg>
  );
});

export default function Screen({
  timetable,
  getActiveSlotIndex,
}: {
  timetable: ScreenSlot[];
  getActiveSlotIndex: () => number;
}) {
  const [activeIdx, setActiveIdx] = useState(() => getActiveSlotIndex());
  const [now, setNow] = useState(() => new Date());
  const [t, setT] = useState(0);
  const [idle, setIdle] = useState(false);

  // マウスを3秒止めたら矢印を消す
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), 3000);
    const onMove = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), 3000);
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  // 背景の動き（1ページ目と同じく約24コマ/秒）
  useEffect(() => {
    let frame = 0;
    let last = 0;
    const animate = (ms: number) => {
      frame = requestAnimationFrame(animate);
      if (ms - last < 42) return;
      last = ms;
      setT((p) => p + 0.036);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  // 時計といまの時間帯（数秒ごとに見直す）
  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date());
      setActiveIdx(getActiveSlotIndex());
    }, 5000);
    return () => clearInterval(id);
  }, [getActiveSlotIndex]);

  // F：全画面
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.documentElement.lang = "ja";
    document.title = "Nú Vol.1 — SCREEN";
  }, []);

  return (
    <div className={`sc-root${idle ? " is-idle" : ""}`}>
      <style>{css}</style>
      <Backdrop t={t} />
      <Grain />
      <div className="sc-corner sc-tl" />
      <div className="sc-corner sc-tr" />
      <div className="sc-corner sc-bl" />
      <div className="sc-corner sc-br" />

      <main className="sc-main">
        <div className="sc-meta">
          <span>Dance Party -Nú- Vol.1</span>
          <span className="sc-clock">
            NOW <b>{pad(now.getHours())}:{pad(now.getMinutes())}</b>
          </span>
        </div>
        <h1 className="sc-title">TIMETABLE</h1>
        <div className="sc-rule" />

        <div className="sc-tt">
          {timetable.map((slot, i) => {
            const active = i === activeIdx;
            const past = i < activeIdx;
            const dj = slot.name.trim() === "DJ TIME";
            const lines = slot.name.split("/").map((s) => s.trim());
            return (
              <div key={i} className={`sc-slot${active ? " is-active" : ""}${past ? " is-past" : ""}${dj ? " is-dj" : ""}`}>
                <div className="sc-time">{slot.time}</div>
                <div className="sc-dotcol">
                  <div className="sc-dot" />
                  {i < timetable.length - 1 && <div className="sc-line" />}
                </div>
                <div className="sc-names">
                  {lines.map((line, j) => (
                    <div key={j}>
                      <div className="sc-name">
                        {line}
                        {active && j === 0 && <span className="sc-now">NOW</span>}
                      </div>
                      {slot.subs?.[line] && (
                        <div className="sc-subs">
                          {slot.subs[line].map((s, k) => (
                            <span key={k}>
                              {k > 0 && <i>/</i>}
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* 光る Nú（1ページ目のロゴと同じ作り） */}
        <div className="sc-logo" aria-hidden>
          <div className="sc-nu">
            <span className="sc-nu-g1">Nú</span>
            <span className="sc-nu-g2">Nú</span>
            <span className="sc-nu-main">Nú</span>
          </div>
          <div className="sc-presented">PRESENTED BY NIYANG</div>
        </div>
      </main>

      <aside className="sc-rail">
        <div className="sc-qr-card">
          <img className="sc-qr" src="/qr-site.svg" alt="イベントサイトの QR コード" />
          <div className="sc-qr-label">EVENT SITE</div>
          <div className="sc-qr-sub">タイムテーブルなど</div>
        </div>
        <div className="sc-qr-card">
          <img className="sc-qr" src="/qr-dancenow.svg" alt="DanceNow（App Store）の QR コード" />
          <div className="sc-qr-label">DanceNow</div>
          <div className="sc-qr-sub">App Store（iPhone・iPad）</div>
        </div>
      </aside>
    </div>
  );
}

// 大きさは画面の高さ（vh）を基準にして、どのプロジェクターでも同じ割合で収まるようにする
const css = `
  .sc-root { position: relative; width: 100vw; height: 100vh; height: 100dvh; overflow: hidden; background: ${BG}; color: ${FG};
    display: flex; font-family: ${MONO}; }
  .sc-root.is-idle, .sc-root.is-idle * { cursor: none; }
  .sc-svg { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; }

  .sc-logo { position: absolute; right: 2vw; bottom: 6.5vh; text-align: right; pointer-events: none; }
  .sc-nu { position: relative; display: inline-block; font-family: ${COND}; font-weight: 800; font-size: 24vh; line-height: 0.83;
    letter-spacing: -0.028em; color: ${FG}; user-select: none; }
  .sc-nu span { display: block; }
  .sc-nu-g1, .sc-nu-g2 { position: absolute; inset: 0; color: ${CYAN}; }
  .sc-nu-g1 { filter: blur(4vh); animation: scNuWide 5s ease-in-out infinite; }
  .sc-nu-g2 { filter: blur(1.1vh); animation: scNuMid 5s ease-in-out infinite; }
  .sc-nu-main { position: relative; }
  .sc-presented { font-size: 1.5vh; letter-spacing: 0.42em; color: rgba(109,228,245,0.58); margin-top: 1.6vh; margin-right: -0.42em; }
  @keyframes scNuWide { 0%,100% { opacity: 0.2; } 50% { opacity: 0.36; } }
  @keyframes scNuMid { 0%,100% { opacity: 0.1; } 50% { opacity: 0.22; } }
  /* 横幅が足りない画面（4:3 など）では、タイムテーブルと重ならないようロゴを出さない */
  @media (max-aspect-ratio: 16/10) { .sc-logo { display: none; } }
  /* 16:10 より縦長の画面では照準の円がタイムテーブルの文字にかかるため出さない */
  @media (max-aspect-ratio: 16/10) { .sc-focal { display: none; } }
  .sc-corner { position: absolute; width: 3.7vh; height: 3.7vh; border: 0 solid rgba(109,228,245,0.4); }
  .sc-tl { left: 3.3vh; top: 3.3vh; border-left-width: 2px; border-top-width: 2px; }
  .sc-tr { right: 3.3vh; top: 3.3vh; border-right-width: 2px; border-top-width: 2px; }
  .sc-bl { left: 3.3vh; bottom: 3.3vh; border-left-width: 2px; border-bottom-width: 2px; }
  .sc-br { right: 3.3vh; bottom: 3.3vh; border-right-width: 2px; border-bottom-width: 2px; }

  .sc-main { position: relative; z-index: 1; flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 5.5vh 3vw 4vh 5vw; }
  .sc-meta { display: flex; justify-content: space-between; align-items: baseline; font-size: 1.8vh; letter-spacing: 0.14em; color: rgba(109,228,245,0.62); }
  .sc-clock b { font-weight: 500; font-size: 2.6vh; color: ${CYAN}; margin-left: 0.6em; letter-spacing: 0.08em; }
  .sc-title { margin: 1.6vh 0 0; font-family: ${COND}; font-weight: 800; font-size: 8vh; line-height: 1; letter-spacing: -0.02em; }
  .sc-rule { width: 8vh; height: 2px; background: ${CYAN}; opacity: 0.5; margin: 1.4vh 0 2.6vh; }

  .sc-tt { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; }
  .sc-slot { display: flex; gap: 2.4vh; align-items: stretch; }
  .sc-time { width: 11vh; flex-shrink: 0; height: 4.2vh; display: flex; align-items: center; font-size: 2.7vh; letter-spacing: 0.08em; color: rgba(109,228,245,0.55); }
  .sc-dotcol { width: 1.6vh; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; }
  .sc-dot { width: 1vh; height: 1vh; border-radius: 50%; background: rgba(109,228,245,0.35); margin-top: 1.6vh; flex-shrink: 0; transition: all 0.6s; }
  .sc-line { width: 1px; flex: 1; background: rgba(109,228,245,0.18); margin-top: 0.5vh; min-height: 0.6vh; }
  .sc-names { padding-bottom: 0.2vh; }
  .sc-name { height: 4.2vh; display: flex; align-items: center; gap: 1.4vh; font-family: ${COND}; font-weight: 600; font-size: 3.7vh; line-height: 1; color: rgba(214,230,242,0.72); transition: color 0.6s; }
  .sc-subs { font-family: ${JP}; font-size: 2.1vh; color: rgba(214,230,242,0.5); padding: 0 0 0.5vh 2vh; display: flex; flex-wrap: wrap; gap: 0 1.2vh; }
  .sc-subs i { font-style: normal; color: rgba(109,228,245,0.45); margin-right: 1.2vh; }
  .is-dj .sc-name { font-weight: 500; color: rgba(214,230,242,0.42); }
  .is-past .sc-name, .is-past .sc-time, .is-past .sc-subs { opacity: 0.45; }

  .is-active .sc-time { color: ${CYAN}; }
  .is-active .sc-dot { width: 1.6vh; height: 1.6vh; margin-top: 1.3vh; background: ${CYAN}; box-shadow: 0 0 1.6vh ${CYAN}; animation: scPulse 2s ease-in-out infinite; }
  .is-active .sc-name { color: ${FG}; font-weight: 700; text-shadow: 0 0 2vh rgba(109,228,245,0.35); }
  .is-active .sc-subs { color: rgba(214,230,242,0.85); }
  .sc-now { font-family: ${MONO}; font-weight: 500; font-size: 1.5vh; letter-spacing: 0.3em; padding: 0.4vh 0.9vh 0.4vh 1.2vh; color: ${BG}; background: ${CYAN}; border-radius: 0.4vh; }
  @keyframes scPulse { 0%,100% { box-shadow: 0 0 1vh ${CYAN}; } 50% { box-shadow: 0 0 2.6vh ${CYAN}; } }

  .sc-rail { position: relative; z-index: 1; width: 36vh; flex-shrink: 0; display: flex; flex-direction: column; justify-content: center; gap: 5vh; padding-right: 7vh; }
  .sc-qr-card { text-align: center; }
  .sc-qr { display: block; width: 27vh; height: 27vh; margin: 0 auto; border-radius: 1vh; box-shadow: 0 0 0 2px rgba(109,228,245,0.45), 0 0 3vh rgba(109,228,245,0.22); }
  .sc-qr-label { font-family: ${COND}; font-weight: 700; font-size: 3.6vh; letter-spacing: 0.04em; margin-top: 1.4vh; }
  .sc-qr-sub { font-family: ${JP}; font-size: 1.8vh; color: rgba(109,228,245,0.75); margin-top: 0.3vh; }

  @media (prefers-reduced-motion: reduce) { .is-active .sc-dot, .sc-nu-g1, .sc-nu-g2 { animation: none; } }
`;
