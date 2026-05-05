"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  completeLevel1,
  loadProgress,
  type GameProgress,
} from "@/lib/game/levelProgress";
import { getLevel1GoalSeconds } from "@/lib/game/raceGoalSeconds";

type Phase = "menu" | "countdown" | "play" | "dead" | "cleared";

const LANES = 3;
const SWIPE_MIN = 28;
const PLAYER_Y_FRAC = 0.78;

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function RacerGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<Phase>("menu");
  const prevPhaseRef = useRef<Phase>("menu");
  const laneRef = useRef(1);
  const tickRef = useRef(0);
  const speedRef = useRef(1);
  const distRef = useRef(0);
  const obstaclesRef = useRef<
    { lane: number; y: number; h: number; w: number }[]
  >([]);
  const spawnAccRef = useRef(0);
  const rngRef = useRef<() => number>(() => 0.5);
  const levelRef = useRef<1 | 2>(1);
  /** Elapsed seconds in countdown phase (0 → ~2.8 then play). */
  const countdownTRef = useRef(0);
  const chromaUntilRef = useRef(0);

  const goalSeconds = getLevel1GoalSeconds();

  const [ui, setUi] = useState({
    phase: "menu" as Phase,
    lane: 1,
    seconds: 0,
    level: 1 as 1 | 2,
    progress: { level2Unlocked: false } as GameProgress,
  });

  const syncUi = useCallback(() => {
    setUi((s) => ({
      ...s,
      phase: phaseRef.current,
      lane: laneRef.current,
      level: levelRef.current,
      seconds: tickRef.current,
      progress: loadProgress(),
    }));
  }, []);

  useEffect(() => {
    setUi((s) => ({ ...s, progress: loadProgress() }));
  }, []);

  const startRun = useCallback(
    (level: 1 | 2) => {
      levelRef.current = level;
      laneRef.current = 1;
      tickRef.current = 0;
      distRef.current = 0;
      obstaclesRef.current = [];
      spawnAccRef.current = 0;
      rngRef.current = mulberry32(level === 2 ? 0xace123 : 0xbeef42);
      speedRef.current = level === 2 ? 1.35 : 1;
      countdownTRef.current = 0;
      phaseRef.current = "countdown";
      syncUi();
    },
    [syncUi],
  );

  const goMenu = useCallback(() => {
    phaseRef.current = "menu";
    obstaclesRef.current = [];
    syncUi();
  }, [syncUi]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let lastT = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const laneCenterX = (lane: number, w: number) => {
      const margin = w * 0.12;
      const usable = w - margin * 2;
      return margin + (usable / (LANES - 1)) * lane;
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      let phase = phaseRef.current;
      if (phase !== prevPhaseRef.current) {
        prevPhaseRef.current = phase;
        syncUi();
      }

      const level = levelRef.current;
      const palette =
        level === 2
          ? { road: "#0a0518", edge: "#ff00aa", dash: "#00ffd5", sky: "#120018" }
          : { road: "#050510", edge: "#00e5ff", dash: "#d6ff4a", sky: "#03060c" };

      if (phase === "menu") {
        distRef.current += dt * 18;
      }

      ctx.fillStyle = palette.sky;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = level === 2 ? "#2a0033" : "#001a22";
      for (let i = 0; i < 8; i++) {
        const x = ((distRef.current * 0.08 + i * 130) % (w + 80)) - 40;
        ctx.fillRect(x, h * 0.08, 36 + (i % 3) * 20, h * 0.22);
      }

      const roadW = w * 0.76;
      const roadX = (w - roadW) / 2;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, palette.road);
      grad.addColorStop(1, "#000000");
      ctx.fillStyle = grad;
      ctx.fillRect(roadX, 0, roadW, h);

      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 3;
      ctx.shadowColor = palette.edge;
      ctx.shadowBlur = 18;
      ctx.strokeRect(roadX, 0, roadW, h);
      ctx.shadowBlur = 0;

      const dashOffset = (distRef.current * 120) % 60;
      ctx.strokeStyle = palette.dash;
      ctx.setLineDash([22, 28]);
      ctx.lineDashOffset = -dashOffset;
      ctx.beginPath();
      for (let i = 1; i < LANES; i++) {
        const lx = roadX + (roadW / LANES) * i;
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const scanY = (now * 0.12) % h;
      const band = ctx.createLinearGradient(0, scanY, 0, scanY + 40);
      band.addColorStop(0, "transparent");
      band.addColorStop(0.5, "rgba(255,255,255,0.06)");
      band.addColorStop(1, "transparent");
      ctx.fillStyle = band;
      ctx.fillRect(roadX, scanY - 20, roadW, 60);

      if (phase === "countdown") {
        countdownTRef.current += dt;
        const t = countdownTRef.current;
        let label = "3";
        if (t < 0.65) label = "3";
        else if (t < 1.3) label = "2";
        else if (t < 1.95) label = "1";
        else if (t < 2.55) label = "GO";
        else {
          phaseRef.current = "play";
          phase = "play";
          lastT = now;
        }
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, 0, w, h);
        ctx.font = "bold 64px system-ui,sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = palette.edge;
        ctx.shadowColor = palette.edge;
        ctx.shadowBlur = 20;
        if (phase === "countdown") {
          ctx.fillText(label, w / 2, h * 0.45);
        }
        ctx.shadowBlur = 0;
      }

      if (phase === "play") {
        tickRef.current += dt;
        distRef.current += dt * 110 * speedRef.current;
        speedRef.current += dt * (level === 2 ? 0.035 : 0.022);

        const spawnEvery =
          level === 2 ? 0.55 / speedRef.current : 0.72 / speedRef.current;
        spawnAccRef.current += dt;
        while (spawnAccRef.current >= spawnEvery) {
          spawnAccRef.current -= spawnEvery;
          const lane = Math.floor(rngRef.current() * LANES);
          obstaclesRef.current.push({
            lane,
            y: -40,
            h: 28 + rngRef.current() * 18,
            w: roadW / LANES - 14,
          });
        }

        const scroll = 220 * speedRef.current * dt;
        for (const o of obstaclesRef.current) {
          o.y += scroll;
        }
        obstaclesRef.current = obstaclesRef.current.filter((o) => o.y < h + 60);

        const px = laneCenterX(laneRef.current, w);
        const py = h * PLAYER_Y_FRAC;
        const pw = roadW / LANES - 20;
        const ph = 22;

        for (const o of obstaclesRef.current) {
          const oy = o.y;
          const hit =
            o.lane === laneRef.current &&
            oy + o.h > py - ph / 2 &&
            oy < py + ph / 2;
          if (hit) {
            phaseRef.current = "dead";
            navigator.vibrate?.(40);
            break;
          }
          const close =
            o.lane === laneRef.current &&
            !hit &&
            Math.abs(oy - py) < 55 &&
            Math.abs(oy - py) > 35;
          if (close) {
            chromaUntilRef.current = performance.now() + 200;
          }
        }

        if (level === 1 && tickRef.current >= goalSeconds) {
          phaseRef.current = "cleared";
          completeLevel1();
          chromaUntilRef.current = performance.now() + 500;
          navigator.vibrate?.(15);
        }

        for (const o of obstaclesRef.current) {
          const ox = laneCenterX(o.lane, w);
          ctx.fillStyle = level === 2 ? "#ff2eea" : "#00f0ff";
          ctx.shadowColor = level === 2 ? "#ff2eea" : "#00f0ff";
          ctx.shadowBlur = 16;
          ctx.fillRect(ox - o.w / 2, o.y, o.w, o.h);
          ctx.shadowBlur = 0;
        }

        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = level === 2 ? "#c8ff00" : "#ff00aa";
        ctx.shadowColor = level === 2 ? "#c8ff00" : "#ff00aa";
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(0, -ph);
        ctx.lineTo(pw / 2, ph / 2);
        ctx.lineTo(-pw / 2, ph / 2);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();
      }

      if (phase === "dead" || phase === "cleared") {
        const px = laneCenterX(laneRef.current, w);
        const py = h * PLAYER_Y_FRAC;
        ctx.fillStyle = phase === "dead" ? "#ff0055" : "#00ffc8";
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(px, py, 50, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [goalSeconds, syncUi]);

  useEffect(() => {
    const id = setInterval(() => {
      const p = phaseRef.current;
      if (p === "play" || p === "countdown") {
        syncUi();
      }
    }, 180);
    return () => clearInterval(id);
  }, [syncUi]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let sx = 0,
      sy = 0,
      active = false;

    const onDown = (cx: number, cy: number) => {
      active = true;
      sx = cx;
      sy = cy;
    };
    const onUp = (cx: number, cy: number) => {
      if (!active) return;
      active = false;
      const dx = cx - sx;
      const dy = cy - sy;
      if (phaseRef.current !== "play") return;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > SWIPE_MIN) {
        if (dx < 0) {
          laneRef.current = clamp(laneRef.current - 1, 0, LANES - 1);
        } else {
          laneRef.current = clamp(laneRef.current + 1, 0, LANES - 1);
        }
        navigator.vibrate?.(10);
      }
    };

    const ts = (e: TouchEvent) => {
      const t = e.touches[0];
      onDown(t.clientX, t.clientY);
    };
    const te = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      onUp(t.clientX, t.clientY);
    };
    const ms = (e: MouseEvent) => onDown(e.clientX, e.clientY);
    const me = (e: MouseEvent) => onUp(e.clientX, e.clientY);

    canvas.addEventListener("touchstart", ts, { passive: true });
    canvas.addEventListener("touchend", te, { passive: true });
    canvas.addEventListener("mousedown", ms);
    canvas.addEventListener("mouseup", me);
    return () => {
      canvas.removeEventListener("touchstart", ts);
      canvas.removeEventListener("touchend", te);
      canvas.removeEventListener("mousedown", ms);
      canvas.removeEventListener("mouseup", me);
    };
  }, []);

  const progress = ui.progress;
  const canPlay2 = progress.level2Unlocked;
  const hudChromatic = performance.now() < chromaUntilRef.current;

  return (
    <div className="relative flex min-h-[calc(100dvh-8rem)] flex-1 flex-col">
      <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center gap-3 px-2 text-center">
        <div
          className={`rounded-full border border-cyan-500/40 bg-black/50 px-3 py-1 font-mono text-[10px] text-cyan-200 backdrop-blur-sm sm:text-xs ${hudChromatic ? "chromatic-drift" : ""}`}
        >
          {ui.phase === "play" || ui.phase === "countdown" ? (
            <>
              L{ui.level} · {ui.seconds.toFixed(1)}s
              {ui.level === 1 ? ` / ${goalSeconds}s` : ""}
            </>
          ) : (
            <>Swipe lanes · survive the grid</>
          )}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="touch-none flex-1 w-full cursor-grab active:cursor-grabbing"
        style={{ touchAction: "none" }}
        aria-label="Racing field — swipe horizontally to change lanes"
      />

      {ui.phase === "menu" ? (
        <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black/55 p-6 backdrop-blur-md">
          <h1 className="bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-lime-300 bg-clip-text text-center font-display text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Simple AI Racer
          </h1>
          <p className="max-w-sm text-center text-sm text-zinc-400">
            Swipe left or right on the field. Dodge neon traffic. Clear Level 1
            to unlock the faster grid.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="rounded-xl border border-cyan-400/60 bg-cyan-950/40 px-6 py-3 font-display text-sm uppercase tracking-widest text-cyan-100 shadow-[0_0_30px_rgba(0,255,255,0.25)]"
              onClick={() => startRun(1)}
            >
              Level 1 — Survive {goalSeconds}s
            </button>
            <button
              type="button"
              disabled={!canPlay2}
              className="rounded-xl border border-fuchsia-500/50 bg-fuchsia-950/30 px-6 py-3 font-display text-sm uppercase tracking-widest text-fuchsia-100 shadow-[0_0_28px_rgba(255,0,200,0.2)] disabled:cursor-not-allowed disabled:opacity-35"
              onClick={() => canPlay2 && startRun(2)}
            >
              Level 2 — Overdrive
            </button>
          </div>
          {!canPlay2 ? (
            <p className="text-xs text-zinc-500">Beat Level 1 to unlock.</p>
          ) : null}
        </div>
      ) : null}

      {ui.phase === "dead" ? (
        <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-rose-950/40 p-6 backdrop-blur-md">
          <p className="font-display text-2xl text-rose-200">Hull breach</p>
          <button
            type="button"
            className="rounded-xl border border-white/20 bg-black/50 px-6 py-2 text-sm text-white"
            onClick={goMenu}
          >
            Back to menu
          </button>
        </div>
      ) : null}

      {ui.phase === "cleared" ? (
        <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-emerald-950/35 p-6 backdrop-blur-md">
          <p className="font-display text-2xl text-emerald-200">Sector cleared</p>
          <p className="text-center text-sm text-zinc-300">
            Level 2 is now online. Push your reflexes into overdrive.
          </p>
          <button
            type="button"
            className="rounded-xl border border-emerald-400/50 bg-black/50 px-6 py-2 text-sm text-emerald-100"
            onClick={goMenu}
          >
            Continue
          </button>
        </div>
      ) : null}
    </div>
  );
}
