import { analyzeLayout } from '../../src/engine/layoutMetrics';
import { estimateTextWidth, fontSizeFor, layoutConstellation } from '../../src/engine/positioningEngine';
import { wordsFor } from '../../src/engine/__tests__/helpers';
const sizes: [number, number][] = (process.env.SIZES ?? '1920x1080,1280x720,2560x1080,1024x768,800x1200').split(',').map((v) => v.split('x').map(Number) as [number, number]);
const counts = (process.env.COUNTS ?? '7,20,40,60,100').split(',').map(Number);
const seeds = Number(process.env.SEEDS ?? 20);
for (const [W, H] of sizes) for (const n of counts) {
  const tot: Record<string, number> = {}; let worst = 0, tsum = 0, clean = 0;
  for (let s = 1; s <= seeds; s++) {
    const t0 = performance.now();
    const nodes = layoutConstellation({ words: wordsFor(n, s), width: W, height: H, fontPx: fontSizeFor(W, H, n), measure: estimateTextWidth, seed: s });
    const dt = performance.now() - t0; tsum += dt; worst = Math.max(worst, dt);
    const m = analyzeLayout(nodes, W, H, { fontPx: fontSizeFor(W, H, n) });
    let bad = 0; for (const k of Object.keys(m.counts)) { tot[k] = (tot[k] ?? 0) + (m.counts as Record<string, number>)[k]; bad += (m.counts as Record<string, number>)[k]; }
    if (bad === 0) clean++;
  }
  console.log(`${W}x${H} n=${String(n).padStart(3)} font=${fontSizeFor(W, H, n).toFixed(1)} clean=${clean}/${seeds} avg=${(tsum / seeds).toFixed(0)}ms worst=${worst.toFixed(0)}ms`, JSON.stringify(tot));
}
