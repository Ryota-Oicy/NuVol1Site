// 会場のプロジェクター用の画面（/Screen）。横長 16:9 で映す前提。
// 左：タイムテーブル（サイトの TIMETABLE と同じデータ。いまの時間帯が光り、時刻とともに自動で進む）
// 右：上にサイトのトップの QR、下に DanceNow（App Store）の QR（public/qr-site.svg・public/qr-dancenow.svg）
// キー操作（画面には出さない）：F = 全画面の切り替え
import { useEffect, useState } from "react";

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

export default function Screen({
  timetable,
  getActiveSlotIndex,
}: {
  timetable: ScreenSlot[];
  getActiveSlotIndex: () => number;
}) {
  const [activeIdx, setActiveIdx] = useState(() => getActiveSlotIndex());
  const [now, setNow] = useState(() => new Date());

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
    <div className="sc-root">
      <style>{css}</style>
      <div className="sc-bg" aria-hidden />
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
    display: flex; font-family: ${MONO}; cursor: none; }
  .sc-bg { position: absolute; inset: 0; background: radial-gradient(ellipse at 35% 45%, rgba(109,228,245,0.07), transparent 60%); }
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

  @media (prefers-reduced-motion: reduce) { .is-active .sc-dot { animation: none; } }
`;
