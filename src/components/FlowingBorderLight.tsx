import { useEffect, useRef } from 'react';
import type { BorderIntensity, BorderSpeed, CornerEmphasis } from '../services/settings';

export interface FlowingBorderLightProps {
  enabled: boolean;
  intensity: BorderIntensity;
  speed: BorderSpeed;
  cornerEmphasis: CornerEmphasis;
  playing?: boolean;
}

const INTENSITY_ALPHA: Record<BorderIntensity, number> = {
  low: 0.55,
  medium: 0.9,
  high: 1.28,
};

const SPEED_RPS: Record<BorderSpeed, number> = {
  slow: 0.045,
  normal: 0.082,
  fast: 0.14,
};

const CORNER_SCALE: Record<CornerEmphasis, number> = {
  subtle: 0.72,
  standard: 1.0,
  strong: 1.38,
};

interface PerimeterSample {
  x: number;
  y: number;
  cornerBoost: number;
}

/** Maps normalized perimeter parameter t in [0, 1) smoothly around a rounded rectangle. */
function samplePerimeter(t: number, W: number, H: number, m: number, r: number): PerimeterSample {
  const u = ((t % 1) + 1) % 1;
  const straightW = Math.max(1, W - 2 * m - 2 * r);
  const straightH = Math.max(1, H - 2 * m - 2 * r);
  const arcLen = (Math.PI / 2) * r;
  const total = 2 * straightW + 2 * straightH + 4 * arcLen;
  let d = u * total;

  // Top edge (left -> right)
  if (d <= straightW) return { x: m + r + d, y: m, cornerBoost: 0 };
  d -= straightW;

  // Top-right corner arc
  if (d <= arcLen) {
    const a = -Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
    const boost = Math.sin((d / arcLen) * Math.PI);
    return { x: W - m - r + Math.cos(a) * r, y: m + r + Math.sin(a) * r, cornerBoost: boost };
  }
  d -= arcLen;

  // Right edge (top -> bottom)
  if (d <= straightH) return { x: W - m, y: m + r + d, cornerBoost: 0 };
  d -= straightH;

  // Bottom-right corner arc
  if (d <= arcLen) {
    const a = 0 + (d / arcLen) * (Math.PI / 2);
    const boost = Math.sin((d / arcLen) * Math.PI);
    return { x: W - m - r + Math.cos(a) * r, y: H - m - r + Math.sin(a) * r, cornerBoost: boost };
  }
  d -= arcLen;

  // Bottom edge (right -> left)
  if (d <= straightW) return { x: W - m - r - d, y: H - m, cornerBoost: 0 };
  d -= straightW;

  // Bottom-left corner arc
  if (d <= arcLen) {
    const a = Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
    const boost = Math.sin((d / arcLen) * Math.PI);
    return { x: m + r + Math.cos(a) * r, y: H - m - r + Math.sin(a) * r, cornerBoost: boost };
  }
  d -= arcLen;

  // Left edge (bottom -> top)
  if (d <= straightH) return { x: m, y: H - m - r - d, cornerBoost: 0 };
  d -= straightH;

  // Top-left corner arc
  const a = Math.PI + Math.min(1, d / arcLen) * (Math.PI / 2);
  const boost = Math.sin(Math.min(1, d / arcLen) * Math.PI);
  return { x: m + r + Math.cos(a) * r, y: m + r + Math.sin(a) * r, cornerBoost: boost };
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, m: number, W: number, H: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(m + r, m);
  ctx.lineTo(W - m - r, m);
  ctx.arcTo(W - m, m, W - m, m + r, r);
  ctx.lineTo(W - m, H - m - r);
  ctx.arcTo(W - m, H - m, W - m - r, H - m, r);
  ctx.lineTo(m + r, H - m);
  ctx.arcTo(m, H - m, m, H - m - r, r);
  ctx.lineTo(m, m + r);
  ctx.arcTo(m, m, m + r, m, r);
  ctx.closePath();
}

export function FlowingBorderLight({ enabled, intensity, speed, cornerEmphasis, playing = true }: FlowingBorderLightProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    const resize = (): void => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      const bw = Math.round(W * dpr);
      const bh = Math.round(H * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const motionQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let reducedMotion = motionQuery?.matches === true;

    const alphaScale = INTENSITY_ALPHA[intensity];
    const rps = SPEED_RPS[speed];
    const cornerScale = CORNER_SCALE[cornerEmphasis];

    const renderFrame = (timeSec: number): void => {
      if (W <= 0 || H <= 0) return;
      ctx.clearRect(0, 0, W, H);

      const m = 2.5;
      const r = Math.max(24, Math.min(58, Math.min(W, H) * 0.065));
      const cornerRadius = Math.max(54, Math.min(130, Math.min(W, H) * 0.16)) * cornerScale;
      const breathe = reducedMotion ? 1 : 0.88 + 0.12 * Math.sin(timeSec * 1.1);
      const activeBoost = playing ? 1 : 0.78;

      // 1. Subtle perimeter hairline connecting all 4 corners
      ctx.save();
      drawRoundedRectPath(ctx, m, W, H, r);
      ctx.strokeStyle = `rgba(176, 152, 255, ${(0.08 * alphaScale * activeBoost).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      // 2. Corner-focused glowing nebula anchor clusters + curved corner margin arcs
      const corners = [
        { x: m, y: m, arcX: m + r, arcY: m + r, a0: Math.PI, a1: Math.PI * 1.5, phase: 0 },
        { x: W - m, y: m, arcX: W - m - r, arcY: m + r, a0: Math.PI * 1.5, a1: Math.PI * 2, phase: 1.57 },
        { x: W - m, y: H - m, arcX: W - m - r, arcY: H - m - r, a0: 0, a1: Math.PI * 0.5, phase: 3.14 },
        { x: m, y: H - m, arcX: m + r, arcY: H - m - r, a0: Math.PI * 0.5, a1: Math.PI, phase: 4.71 },
      ];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const c of corners) {
        const pulse = reducedMotion ? 1 : 0.84 + 0.16 * Math.sin(timeSec * 1.35 + c.phase);
        const rad = cornerRadius * pulse;
        const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
        grad.addColorStop(0, `rgba(243, 238, 255, ${(0.22 * alphaScale * cornerScale * activeBoost).toFixed(3)})`);
        grad.addColorStop(0.24, `rgba(167, 139, 250, ${(0.18 * alphaScale * cornerScale * activeBoost).toFixed(3)})`);
        grad.addColorStop(0.58, `rgba(96, 165, 250, ${(0.08 * alphaScale * cornerScale * activeBoost).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(30, 41, 90, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, rad, 0, Math.PI * 2);
        ctx.fill();

        // Sculpted curved corner margin bracket (outer soft halo + crisp inner arc, zero shadowBlur overhead)
        const arcAlpha = 0.28 * alphaScale * cornerScale * breathe * activeBoost;
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(155, 114, 255, ${(arcAlpha * 0.35).toFixed(3)})`;
        ctx.lineWidth = 7.5 * Math.min(1.3, cornerScale);
        ctx.beginPath();
        ctx.arc(c.arcX, c.arcY, r, c.a0, c.a1);
        ctx.stroke();

        ctx.strokeStyle = `rgba(218, 204, 255, ${arcAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.9 * Math.min(1.3, cornerScale);
        ctx.beginPath();
        ctx.arc(c.arcX, c.arcY, r, c.a0, c.a1);
        ctx.stroke();
      }

      // 3. Continuous flowing energy streams travelling around the perimeter (clockwise + counter-clockwise)
      if (!reducedMotion) {
        const drawStream = (headT: number, tailLen: number, dir: 1 | -1, rgb: string, coreRgb: string, widthPx: number) => {
          const steps = 22;
          ctx.lineCap = 'round';
          for (let i = 0; i < steps; i++) {
            const f0 = i / steps;
            const f1 = (i + 1) / steps;
            const t0 = headT - dir * f0 * tailLen;
            const t1 = headT - dir * f1 * tailLen;
            const p0 = samplePerimeter(t0, W, H, m, r);
            const p1 = samplePerimeter(t1, W, H, m, r);
            const fade = Math.pow(1 - f0, 1.85);
            const turnBoost = 1 + 0.65 * Math.max(p0.cornerBoost, p1.cornerBoost) * cornerScale;
            const a = Math.min(0.85, fade * 0.42 * alphaScale * turnBoost * activeBoost);
            const w = widthPx * (0.45 + 0.55 * (1 - f0)) * turnBoost;

            // Soft outer glow pass
            ctx.strokeStyle = `rgba(${rgb}, ${(a * 0.28).toFixed(3)})`;
            ctx.lineWidth = w * 3.6;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            // Crisp inner core pass
            ctx.strokeStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }

          // Bright leading star-tip
          const head = samplePerimeter(headT, W, H, m, r);
          const tipBoost = 1 + 0.5 * head.cornerBoost * cornerScale;
          const tipR = 14 * alphaScale * tipBoost;
          const tipGrad = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, tipR);
          tipGrad.addColorStop(0, `rgba(${coreRgb}, ${(0.75 * alphaScale * activeBoost).toFixed(3)})`);
          tipGrad.addColorStop(0.35, `rgba(${rgb}, ${(0.38 * alphaScale * activeBoost).toFixed(3)})`);
          tipGrad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = tipGrad;
          ctx.beginPath();
          ctx.arc(head.x, head.y, tipR, 0, Math.PI * 2);
          ctx.fill();
        };

        const cwHead = (timeSec * rps) % 1;
        const ccwHead = (1 - ((timeSec * rps * 0.68 + 0.5) % 1)) % 1;
        drawStream(cwHead, 0.22, 1, '175, 146, 255', '248, 245, 255', 2.4);
        drawStream((cwHead + 0.5) % 1, 0.16, 1, '124, 178, 255', '238, 244, 255', 1.8);
        drawStream(ccwHead, 0.18, -1, '96, 165, 250', '236, 246, 255', 1.9);
      }
      ctx.restore();
    };

    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number): void => {
      if (!document.hidden) {
        renderFrame((now - t0) / 1000);
      }
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMotionChange = (): void => {
      reducedMotion = motionQuery?.matches === true;
      window.cancelAnimationFrame(rafId);
      renderFrame((performance.now() - t0) / 1000);
      if (!reducedMotion) rafId = window.requestAnimationFrame(tick);
    };
    motionQuery?.addEventListener('change', onMotionChange);

    renderFrame(0);
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, [enabled, intensity, speed, cornerEmphasis, playing]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} className="border-light-canvas" aria-hidden="true" />;
}
