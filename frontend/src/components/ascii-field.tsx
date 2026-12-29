import { useEffect, useRef } from "react";

const CELL_W = 8;
const CELL_H = 16;
const RAMP = " .,:;irsXA253hMHGS#9B&@";

/**
 * Cobalt's ground: a generated ASCII field on an 8x16 cell. Glyph density
 * maps the product's own traffic — sparse on the request side, dense where
 * links resolve. Runs at ~30fps with a pointer lens, pauses off-screen and
 * renders one still under prefers-reduced-motion.
 */
export const AsciiField = ({ className }: { className?: string }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let running = false;
    let cols = 0;
    let rows = 0;
    const glyphs: { ch: string; x: number; y: number; phase: number; speed: number }[] = [];
    const pointer = { x: -1, y: -1 };

    const seed = () => {
      glyphs.length = 0;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(rect.width / CELL_W);
      rows = Math.ceil(rect.height / CELL_H);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          // density rises left to right: raw requests in, resolved links out
          const flow = x / Math.max(cols - 1, 1);
          const density = Math.min(1, flow * 0.85 + ((x * 7 + y * 13) % 9) / 40);
          if (Math.random() > density * 0.9) continue;
          const level = Math.min(
            RAMP.length - 1,
            Math.floor(density * RAMP.length + ((x * 31 + y * 17) % 7) / 10),
          );
          glyphs.push({
            ch: RAMP[level],
            x: x * CELL_W + CELL_W / 2,
            y: y * CELL_H + CELL_H / 2,
            phase: (x * 0.7 + y * 1.3) % (Math.PI * 2),
            speed: 0.4 + ((x * 11 + y * 5) % 10) / 18,
          });
        }
      }
    };

    const draw = (t: number) => {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.font = `${CELL_H * 0.8}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const g of glyphs) {
        const wave = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t / 900 + g.phase);
        const lens =
          pointer.x >= 0 ? Math.max(0, 1 - Math.hypot(g.x - pointer.x, g.y - pointer.y) / 140) : 0;
        const a = 0.1 + wave * 0.35 + lens * 0.45;
        ctx.fillStyle = lens > 0.25 ? `oklch(52% 0.19 258 / ${a})` : `oklch(60% 0.13 257 / ${a})`;
        ctx.fillText(g.ch, g.x, g.y + (reduced ? 0 : Math.sin(t / 700 + g.phase) * g.speed));
      }
      if (!reduced && running) raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        if (!reduced) raf = requestAnimationFrame(draw);
        else draw(0);
      } else if (!entry.isIntersecting) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => {
      pointer.x = -1;
      pointer.y = -1;
    };
    canvas.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerleave", onLeave);

    seed();
    draw(0);
    const ro = new ResizeObserver(() => {
      seed();
      draw(0);
    });
    ro.observe(canvas);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{ fontFamily: "var(--font-outlier)", width: "100%", height: "100%" }}
    />
  );
};
