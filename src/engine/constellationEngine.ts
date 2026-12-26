import type { ConstellationStar, LayoutNode, Rect } from '../types/constellation';
import { advance, clamp, easeOutBack, easeOutCubic } from './animationEngine';
import { SeededRandom, estimateTextWidth, fallbackLayout, fontSizeFor, layoutConstellation } from './positioningEngine';

export const LABEL_FONT_FAMILY = '"Segoe UI Variable Display", "Segoe UI Light", "Segoe UI", "Inter", system-ui, sans-serif';
export const STAR_EMERGE_MS = 1100;
export const LABEL_FADE_MS = 1500;
export const LINE_DRAW_MS = 1100;
/** Window resizes re-run the (comparatively expensive) layout only after the size has been stable for this long. */
export const RELAYOUT_DEBOUNCE_MS = 140;
/** Music mode: how long a new scene (constellation) takes to fade in. */
export const SCENE_FADE_IN_MS = 650;
/** Music mode: how many upcoming words are hinted as faint ghosts. */
export const UPCOMING_HINTS = 3;
const GHOST_ALPHA = [0.2, 0.13, 0.08];
/** Music mode: words further back than this have faded almost completely. */
const TRAIL_WORDS = 14;

/** Dust particle; x/y are normalised (0..1) so resizing never has to rebuild or reallocate them. */
interface Dust {
  x: number;
  y: number;
  r: number;
  a: number;
  phase: number;
  speed: number;
}

interface LabelSprite {
  canvas: HTMLCanvasElement;
  /** Sprite size in CSS pixels (backing store is size * dpr). */
  w: number;
  h: number;
}

type LetterSpacingCtx = CanvasRenderingContext2D & { letterSpacing?: string };
const setLetterSpacing = (ctx: CanvasRenderingContext2D, px: number): void => {
  (ctx as LetterSpacingCtx).letterSpacing = `${px}px`;
};

const MAX_DUST = 140;
const buildDust = (): Dust[] => {
  const rng = new SeededRandom(0x5eed);
  return Array.from({ length: MAX_DUST }, () => ({
    x: rng.next(),
    y: rng.next(),
    r: rng.range(0.4, 0.9),
    a: rng.range(0.05, 0.2),
    phase: rng.range(0, Math.PI * 2),
    speed: rng.range(0.3, 0.9),
  }));
};

/** FNV-1a over the scene's words: the same lyrics always produce the same constellation shape. */
export function layoutSeedFor(words: readonly string[]): number {
  let h = 0x811c9dc5;
  for (const w of words) {
    for (let i = 0; i < w.length; i++) {
      h ^= w.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= 0x1f;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const isValidNode = (n: LayoutNode, w: number, h: number): boolean =>
  Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.size) && n.x >= 0 && n.x <= w && n.y >= 0 && n.y <= h;

/**
 * Platform-independent constellation renderer + state. It receives plain words
 * (setWords / reveal / reset) and draws onto a 2D canvas context. It does not know
 * where the words come from (demo data, Spotify metadata, LRC files, ...).
 */
export class ConstellationEngine {
  readonly stars: ConstellationStar[] = [];
  private words: string[] = [];
  private width = 0;
  private height = 0;
  private fontPx = 22;
  private seed = (Math.random() * 4294967296) >>> 0;
  private elapsed = 0;
  private fade = 1;
  private fadeVelocity = 0;
  private glowSprite: HTMLCanvasElement | null = null;
  private readonly dust: Dust[] = buildDust();
  private dustCount = 0;
  private measureCtx: CanvasRenderingContext2D | null = null;
  private dpr = 1;
  /** Canvas size the current layout was computed for (labels follow their stars between layouts). */
  private layoutW = 0;
  private layoutH = 0;
  private relayoutIn = 0;
  /** Label bitmaps shared by every star with the same word (lyrics repeat words a lot). Key: text|fontPx|dpr. */
  private labelSprites = new Map<string, LabelSprite>();
  /** Per-star reference into labelSprites, so the draw loop never builds a key string. */
  private starSprites: (LabelSprite | null)[] = [];
  private prewarmCursor = 0;
  private layoutCount = 0;
  /** Music mode (off for the demo, so demo visuals are unchanged). */
  private emphasis = false;
  /** Music mode: layout seed derives from the words, so a track's constellation is identical on every play. */
  private stableLayout = false;
  private reducedMotion = false;
  private activeIndex = -1;
  /** Smoothed 0..1 prominence per star (1 = current word); only used while `emphasis` is on. */
  private focus: number[] = [];

  constructor(private readonly customMeasure?: (text: string, fontPx: number) => number) {}

  // ---- configuration -------------------------------------------------------

  setWords(words: string[], fadeIn = false): void {
    this.words = words.slice();
    this.stars.length = 0;
    const rng = new SeededRandom((Math.random() * 4294967296) >>> 0);
    words.forEach((text, i) => {
      this.stars.push({
        id: `star-${i}`,
        index: i,
        text,
        x: 0.5,
        y: 0.5,
        size: 2,
        glow: 1,
        visible: false,
        progress: 0,
        labelProgress: 0,
        connection: { parentIndex: null, progress: 0 },
        labelSide: 'below',
        labelBox: { x: 0, y: 0, w: 0, h: 0 },
        twinklePhase: rng.range(0, Math.PI * 2),
        twinkleSpeed: rng.range(0.7, 1.4),
      });
    });
    const fadeNow = fadeIn && !this.reducedMotion;
    this.fade = fadeNow ? 0 : 1;
    this.fadeVelocity = fadeNow ? 1 / SCENE_FADE_IN_MS : 0;
    this.activeIndex = -1;
    this.focus = new Array<number>(words.length).fill(0);
    this.seed = this.stableLayout ? layoutSeedFor(words) : (Math.random() * 4294967296) >>> 0;
    this.relayoutIn = 0;
    this.dropSprites();
    this.applyLayout();
  }

  /** How many full layouts have been computed (diagnostics / tests: resize bursts must not trigger one per event). */
  get layoutRuns(): number {
    return this.layoutCount;
  }

  /**
   * Applies a new canvas size. Stars keep their normalised positions immediately; the full
   * layout is only recomputed once resizing has settled (or straight away for the first size).
   */
  resize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (w === this.width && h === this.height) return;
    const first = this.width === 0 || this.height === 0;
    this.width = w;
    this.height = h;
    this.dustCount = Math.round(clamp((w * h) / 22000, 40, MAX_DUST));
    if (first) {
      this.applyLayout();
    } else {
      this.relayoutIn = RELAYOUT_DEBOUNCE_MS;
    }
  }

  /** Device pixel ratio used for cached label bitmaps. */
  setDpr(dpr: number): void {
    const d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
    if (d === this.dpr) return;
    this.dpr = d;
    this.dropSprites();
  }

  /** Runs any pending (debounced) layout right now. */
  flushLayout(): void {
    if (this.relayoutIn === 0) return;
    this.relayoutIn = 0;
    this.applyLayout();
  }

  // ---- state changes -------------------------------------------------------

  reveal(index: number): void {
    const star = this.stars[index];
    if (!star || star.visible) return;
    star.visible = true;
  }

  /** Music mode: emphasise the current word, dim the trail, hint at upcoming words. Demo mode leaves this off. */
  setEmphasis(on: boolean): void {
    this.emphasis = on;
    if (!on) this.activeIndex = -1;
  }

  /** Deterministic per-scene layout (music mode). Turning it on re-lays-out the current scene once, from its words. */
  setStableLayout(on: boolean): void {
    if (on === this.stableLayout) return;
    this.stableLayout = on;
    if (on && this.words.length > 0) {
      this.seed = layoutSeedFor(this.words);
      this.relayoutIn = 0;
      this.applyLayout();
    }
  }

  /** prefers-reduced-motion: no twinkle, no dust shimmer, no scene fade. Words still appear; nothing loops. */
  setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
  }

  /** Marks the current word (star index in the current scene) or none (-1 / null). */
  setActive(index: number | null): void {
    this.activeIndex = index === null || index < 0 || index >= this.stars.length ? -1 : index;
  }

  /** Shows a star immediately in its final state (used after seeking, so nothing replays). */
  revealInstant(index: number): void {
    const s = this.stars[index];
    if (!s) return;
    s.visible = true;
    s.progress = 1;
    s.labelProgress = 1;
    if (s.connection.parentIndex !== null) s.connection.progress = 1;
    this.focus[index] = 0.5;
  }

  /** Prominence multiplier for a star while emphasis is on (1 when emphasis is off). */
  private vis(index: number): number {
    if (!this.emphasis) return 1;
    return 0.1 + 0.9 * (this.focus[index] ?? 0);
  }

  /** Hide everything again; with `reshuffle` a brand-new constellation shape is generated. */
  reset(reshuffle = true): void {
    for (const s of this.stars) {
      s.visible = false;
      s.progress = 0;
      s.labelProgress = 0;
      s.connection.progress = 0;
    }
    this.fade = 1;
    this.fadeVelocity = 0;
    this.activeIndex = -1;
    this.focus.fill(0);
    if (reshuffle) {
      this.seed = this.stableLayout ? layoutSeedFor(this.words) : (Math.random() * 4294967296) >>> 0;
      this.relayoutIn = 0;
      this.applyLayout();
    }
  }

  fadeOut(durationMs: number): void {
    this.fadeVelocity = -1 / Math.max(1, durationMs);
  }

  // ---- per-frame -----------------------------------------------------------

  update(dtMs: number): void {
    this.elapsed += dtMs;
    this.prewarmLabels();
    if (this.relayoutIn > 0) {
      this.relayoutIn -= dtMs;
      if (this.relayoutIn <= 0) this.flushLayout();
    }
    if (this.emphasis) this.updateFocus(dtMs);
    for (const s of this.stars) {
      if (!s.visible) continue;
      if (s.progress < 1) s.progress = advance(s.progress, dtMs, STAR_EMERGE_MS);
      if (s.progress > 0.22 && s.labelProgress < 1) s.labelProgress = advance(s.labelProgress, dtMs, LABEL_FADE_MS);
      if (s.connection.parentIndex !== null && s.progress > 0.1 && s.connection.progress < 1) {
        s.connection.progress = advance(s.connection.progress, dtMs, LINE_DRAW_MS);
      }
    }
    if (this.fadeVelocity !== 0) {
      this.fade = clamp(this.fade + this.fadeVelocity * dtMs, 0, 1);
      if (this.fade <= 0 || this.fade >= 1) this.fadeVelocity = 0;
    }
  }

  private focusTarget(i: number): number {
    if (this.activeIndex < 0) return this.stars[i].visible ? 0.45 : 0;
    if (i === this.activeIndex) return 1;
    if (i > this.activeIndex) return 0;
    const back = this.activeIndex - i;
    return Math.max(0.12, 0.7 - (back / TRAIL_WORDS) * 0.58);
  }

  private updateFocus(dtMs: number): void {
    const k = clamp(dtMs / 380, 0, 1);
    for (let i = 0; i < this.stars.length; i++) {
      const target = this.focusTarget(i);
      const cur = this.focus[i] ?? 0;
      this.focus[i] = Math.abs(target - cur) < 0.004 ? target : cur + (target - cur) * k;
    }
  }

  /** Number of words currently shown as stars (diagnostics). */
  visibleCount(): number {
    let n = 0;
    for (let i = 0; i < this.stars.length; i++) if (this.stars[i].visible) n++;
    return n;
  }

  /** Number of dust particles currently drawn (diagnostics). */
  particleCount(): number {
    return this.dustCount;
  }

  /** True when only idle twinkle is happening (the loop may then drop to a lower frame rate). */
  isSettled(): boolean {
    if (this.fadeVelocity !== 0 || this.relayoutIn > 0) return false;
    if (this.emphasis) {
      for (let i = 0; i < this.stars.length; i++) if (Math.abs(this.focusTarget(i) - (this.focus[i] ?? 0)) > 0.004) return false;
    }
    for (const s of this.stars) {
      if (!s.visible) continue;
      if (s.progress < 1 || s.labelProgress < 1) return false;
      if (s.connection.parentIndex !== null && s.connection.progress < 1) return false;
    }
    return true;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const W = this.width;
    const H = this.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#020206';
    ctx.fillRect(0, 0, W, H);
    this.drawNebula(ctx, W, H);
    this.drawDust(ctx);
    if (this.fade <= 0.001) return;
    this.drawLines(ctx);
    if (this.emphasis) this.drawUpcoming(ctx);
    this.drawStars(ctx);
    this.drawLabels(ctx);
    ctx.globalAlpha = 1;
  }

  // ---- drawing -------------------------------------------------------------

  private drawNebula(ctx: CanvasRenderingContext2D, W: number, H: number): void {
    const t = this.reducedMotion ? 0 : this.elapsed * 0.00025;
    const g1 = ctx.createRadialGradient(
      W * (0.24 + 0.03 * Math.sin(t)),
      H * (0.3 + 0.02 * Math.cos(t * 0.8)),
      0,
      W * 0.24,
      H * 0.3,
      Math.max(W, H) * 0.55,
    );
    g1.addColorStop(0, 'rgba(66, 38, 128, 0.11)');
    g1.addColorStop(0.55, 'rgba(34, 24, 78, 0.04)');
    g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(
      W * (0.76 - 0.03 * Math.cos(t * 0.7)),
      H * (0.72 + 0.02 * Math.sin(t)),
      0,
      W * 0.76,
      H * 0.72,
      Math.max(W, H) * 0.5,
    );
    g2.addColorStop(0, 'rgba(30, 58, 122, 0.10)');
    g2.addColorStop(0.6, 'rgba(20, 32, 74, 0.035)');
    g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  private drawDust(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgb(206, 192, 255)';
    const t = this.elapsed * 0.001;
    const W = this.width;
    const H = this.height;
    for (let i = 0; i < this.dustCount; i++) {
      const d = this.dust[i];
      ctx.globalAlpha = d.a * (this.reducedMotion ? 0.85 : 0.7 + 0.3 * Math.sin(t * d.speed + d.phase));
      ctx.fillRect(d.x * W - d.r, d.y * H - d.r, d.r * 2, d.r * 2);
    }
    ctx.globalAlpha = 1;
  }

  private drawLines(ctx: CanvasRenderingContext2D): void {
    const W = this.width;
    const H = this.height;
    ctx.lineCap = 'round';
    for (const s of this.stars) {
      const pi = s.connection.parentIndex;
      if (!s.visible || pi === null || s.connection.progress <= 0) continue;
      const parent = this.stars[pi];
      if (!parent || parent.progress <= 0) continue;
      const ax = parent.x * W;
      const ay = parent.y * H;
      const bx = s.x * W;
      const by = s.y * H;
      const dist = Math.hypot(bx - ax, by - ay);
      if (dist < 1) continue;
      const ux = (bx - ax) / dist;
      const uy = (by - ay) / dist;
      const startGap = parent.size + 7;
      const endGap = s.size + 7;
      const len = Math.max(0, dist - startGap - endGap);
      const e = easeOutCubic(s.connection.progress);
      const sx = ax + ux * startGap;
      const sy = ay + uy * startGap;
      const hx = sx + ux * len * e;
      const hy = sy + uy * len * e;
      const lineVis = this.fade * (this.emphasis ? Math.min(this.vis(s.index), this.vis(pi) + 0.1) : 1);
      ctx.globalAlpha = lineVis;
      ctx.strokeStyle = 'rgba(164, 132, 255, 0.19)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(218, 200, 255, 0.58)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      if (s.connection.progress < 1) {
        ctx.globalAlpha = lineVis * (1 - s.connection.progress) * 0.9;
        ctx.fillStyle = '#efe8ff';
        ctx.beginPath();
        ctx.arc(hx, hy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawStars(ctx: CanvasRenderingContext2D): void {
    const W = this.width;
    const H = this.height;
    const sprite = this.getGlowSprite();
    const t = this.elapsed * 0.001;

    // Pass 1: additive glow
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.stars) {
      if (!s.visible || s.progress <= 0) continue;
      const p = s.progress;
      const flash = Math.pow(1 - easeOutCubic(p), 1.5);
      const tw = this.reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(t * 1.2 * s.twinkleSpeed + s.twinklePhase);
      const active = this.emphasis && s.index === this.activeIndex;
      const alpha = clamp((0.5 * s.glow * tw + 0.7 * flash) * Math.min(1, p * 3) * this.fade * this.vis(s.index) * (active ? 1.5 : 1), 0, 1);
      const scale = easeOutBack(Math.min(1, p * 1.15));
      const r = s.size * (9 + 10 * flash) * (0.6 + 0.4 * scale) * (active ? 1.35 : 1);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, s.x * W - r, s.y * H - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';

    // Pass 2: cores and light flares
    ctx.strokeStyle = 'rgb(236, 226, 255)';
    ctx.fillStyle = '#fffaff';
    ctx.lineWidth = 0.8;
    for (const s of this.stars) {
      if (!s.visible || s.progress <= 0) continue;
      const p = s.progress;
      const px = s.x * W;
      const py = s.y * H;
      const flash = Math.pow(1 - easeOutCubic(p), 1.5);
      const scale = Math.max(0, easeOutBack(Math.min(1, p * 1.15)));
      const a = Math.min(1, p * 4) * this.fade * this.vis(s.index);
      ctx.globalAlpha = 0.95 * a;
      ctx.beginPath();
      ctx.arc(px, py, s.size * scale * (1 + 0.35 * flash), 0, Math.PI * 2);
      ctx.fill();
      const flare = s.size * (3.5 + 10 * flash + (s.size > 2.8 ? 3 : 0));
      if (flare > 6) {
        ctx.globalAlpha = 0.5 * a * (0.5 + 0.5 * flash + 0.3);
        ctx.beginPath();
        ctx.moveTo(px - flare, py);
        ctx.lineTo(px + flare, py);
        ctx.moveTo(px, py - flare);
        ctx.lineTo(px, py + flare);
        ctx.stroke();
      }
    }
  }

  /** Faint ghosts of the next few words (music mode only), so the viewer can sense what is coming. */
  private drawUpcoming(ctx: CanvasRenderingContext2D): void {
    const W = this.width;
    const H = this.height;
    const first = this.activeIndex + 1;
    for (let n = 0; n < UPCOMING_HINTS; n++) {
      const s = this.stars[first + n];
      if (!s) break;
      if (s.visible) continue;
      const a = GHOST_ALPHA[n] * this.fade;
      const px = s.x * W;
      const py = s.y * H;
      ctx.globalAlpha = a * 1.5;
      ctx.fillStyle = '#cdbcff';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1, s.size * 0.5), 0, Math.PI * 2);
      ctx.fill();
      const sprite = this.getLabelSprite(s);
      if (!sprite) continue;
      const b: Rect = s.labelBox;
      const cx = px + (b.x + b.w / 2 - s.x * this.layoutW);
      const cy = py + (b.y + b.h / 2 - s.y * this.layoutH);
      ctx.globalAlpha = a;
      const dpr = this.dpr;
      ctx.drawImage(sprite.canvas, Math.round((cx - sprite.w / 2) * dpr) / dpr, Math.round((cy - sprite.h / 2) * dpr) / dpr, sprite.w, sprite.h);
    }
    ctx.globalAlpha = 1;
  }

  private drawLabels(ctx: CanvasRenderingContext2D): void {
    const W = this.width;
    const H = this.height;
    for (const s of this.stars) {
      if (!s.visible || s.labelProgress <= 0) continue;
      const sprite = this.getLabelSprite(s);
      if (!sprite) continue;
      const e = easeOutCubic(s.labelProgress);
      const b: Rect = s.labelBox;
      // Label centre, kept relative to its star so it follows while a resize layout is pending.
      const cx = s.x * W + (b.x + b.w / 2 - s.x * this.layoutW);
      const cy = s.y * H + (b.y + b.h / 2 - s.y * this.layoutH) + (1 - e) * 7;
      const active = this.emphasis && s.index === this.activeIndex;
      const focusFactor = this.emphasis ? Math.min(1, 0.22 + 0.78 * (this.focus[s.index] ?? 0)) : 1;
      const dx = Math.round((cx - sprite.w / 2) * this.dpr) / this.dpr;
      const dy = Math.round((cy - sprite.h / 2) * this.dpr) / this.dpr;
      if (active) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = e * 0.42 * this.fade;
        ctx.drawImage(sprite.canvas, dx, dy, sprite.w, sprite.h);
        ctx.restore();
      }
      ctx.globalAlpha = e * (active ? 1 : 0.96) * this.fade * focusFactor;
      // Snapped to whole device pixels so text stays crisp instead of being bilinearly smeared.
      ctx.drawImage(sprite.canvas, dx, dy, sprite.w, sprite.h);
    }
    ctx.globalAlpha = 1;
  }

  /** Pre-renders a label (text + glow) once; per-frame cost is a single drawImage. */
  private getLabelSprite(s: ConstellationStar): LabelSprite | null {
    const hit = this.starSprites[s.index];
    if (hit) return hit;
    const made = this.buildLabelSprite(s.text);
    this.starSprites[s.index] = made;
    return made;
  }

  private dropSprites(): void {
    this.labelSprites.clear();
    this.starSprites = new Array<LabelSprite | null>(this.stars.length).fill(null);
    this.prewarmCursor = 0;
  }

  /** Builds (or reuses) the bitmap for one word. */
  private buildLabelSprite(text: string): LabelSprite | null {
    const key = `${text}|${this.fontPx}|${this.dpr}`;
    const cached = this.labelSprites.get(key);
    if (cached) return cached;
    if (typeof document === 'undefined') return null;
    const fontPx = this.fontPx;
    const ls = fontPx * 0.14;
    const blur = fontPx * 0.4;
    const pad = Math.ceil(blur * 1.8) + 4;
    const textW = this.measure(text, fontPx);
    const w = Math.ceil(textW + ls + pad * 2);
    const h = Math.ceil(fontPx * 1.5 + pad * 2);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * this.dpr);
    canvas.height = Math.ceil(h * this.dpr);
    const g = canvas.getContext('2d');
    if (!g) return null;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.font = `300 ${fontPx}px ${LABEL_FONT_FAMILY}`;
    setLetterSpacing(g, ls);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#faf7ff';
    g.shadowColor = 'rgba(188, 158, 255, 0.75)';
    g.shadowBlur = blur;
    g.fillText(text, w / 2 + ls / 2, h / 2);
    const sprite: LabelSprite = { canvas, w, h };
    this.labelSprites.set(key, sprite);
    return sprite;
  }

  /** Builds at most one not-yet-needed label bitmap per call, so reveals never have to create one mid-animation. */
  private prewarmLabels(): void {
    while (this.prewarmCursor < this.stars.length && this.starSprites[this.prewarmCursor]) this.prewarmCursor++;
    const s = this.stars[this.prewarmCursor];
    if (s) this.getLabelSprite(s);
  }

  // ---- internals -----------------------------------------------------------

  private measure = (text: string, fontPx: number): number => {
    if (this.customMeasure) return this.customMeasure(text, fontPx);
    if (typeof document === 'undefined') return estimateTextWidth(text, fontPx);
    if (!this.measureCtx) this.measureCtx = document.createElement('canvas').getContext('2d');
    const ctx = this.measureCtx;
    if (!ctx) return estimateTextWidth(text, fontPx);
    ctx.font = `300 ${fontPx}px ${LABEL_FONT_FAMILY}`;
    setLetterSpacing(ctx, fontPx * 0.14);
    return ctx.measureText(text).width;
  };

  private applyLayout(): void {
    const W = this.width;
    const H = this.height;
    if (W <= 0 || H <= 0 || this.stars.length === 0) return;
    const nextFont = fontSizeFor(W, H, this.stars.length);
    if (nextFont !== this.fontPx) this.dropSprites();
    this.fontPx = nextFont;
    this.layoutW = W;
    this.layoutH = H;
    this.layoutCount++;
    const input = { words: this.words, width: W, height: H, fontPx: this.fontPx, measure: this.measure, seed: this.seed };
    let nodes: LayoutNode[] = [];
    try {
      nodes = layoutConstellation(input);
    } catch (error) {
      console.warn('[NOCTURNE] layout failed, using fallback', error);
    }
    if (nodes.length !== this.stars.length || !nodes.every((n) => isValidNode(n, W, H))) {
      console.warn('[NOCTURNE] invalid constellation coordinates, using fallback layout');
      nodes = fallbackLayout(input);
    }
    nodes.forEach((n, i) => {
      const s = this.stars[i];
      s.x = n.x / W;
      s.y = n.y / H;
      s.size = n.size;
      s.glow = n.glow;
      s.labelSide = n.side;
      s.labelBox = { ...n.rect };
      s.connection.parentIndex = n.parent;
    });
  }

  private getGlowSprite(): HTMLCanvasElement {
    if (this.glowSprite) return this.glowSprite;
    const size = 128;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    if (g) {
      const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grad.addColorStop(0, 'rgba(235, 222, 255, 0.95)');
      grad.addColorStop(0.18, 'rgba(176, 140, 255, 0.6)');
      grad.addColorStop(0.45, 'rgba(130, 96, 245, 0.21)');
      grad.addColorStop(0.75, 'rgba(92, 150, 248, 0.08)');
      grad.addColorStop(1, 'rgba(70, 90, 200, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }
    this.glowSprite = c;
    return c;
  }
}
