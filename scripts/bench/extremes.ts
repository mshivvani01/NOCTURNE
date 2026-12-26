import { analyzeLayout } from '../../src/engine/layoutMetrics';
import { estimateTextWidth, fallbackLayout, fontSizeFor, layoutConstellation } from '../../src/engine/positioningEngine';
import { wordsFor } from '../../src/engine/__tests__/helpers';
const cases: [string, string[], number, number][] = [
  ['empty', [], 1920, 1080], ['1 word', ['alone'], 1920, 1080], ['2 words', ['two', 'words'], 800, 600],
  ['tiny 320x240 n=12', wordsFor(12), 320, 240], ['480x270 n=30', wordsFor(30), 480, 270],
  ['4:3 1024x768 n=40', wordsFor(40), 1024, 768], ['16:10 1920x1200 n=60', wordsFor(60), 1920, 1200],
  ['21:9 3440x1440 n=100', wordsFor(100), 3440, 1440], ['32:9 5120x1440 n=100', wordsFor(100), 5120, 1440],
  ['portrait 720x1280 n=60', wordsFor(60), 720, 1280], ['4K 3840x2160 n=150', wordsFor(150), 3840, 2160],
  ['long words n=40', Array.from({ length: 40 }, (_, i) => 'extraordinarily'.slice(0, 8 + (i % 8))), 1920, 1080],
  ['dupes n=50', Array.from({ length: 50 }, () => 'la'), 1920, 1080],
  ['n=150 1920x1080', wordsFor(150), 1920, 1080], ['n=200 1920x1080', wordsFor(200), 1920, 1080],
];
for (const [name, words, W, H] of cases) {
  const fontPx = fontSizeFor(W, H, words.length);
  const t0 = performance.now();
  let nodes; let err = '';
  try { nodes = layoutConstellation({ words, width: W, height: H, fontPx, measure: estimateTextWidth, seed: 11 }); } catch (e) { err = String(e); nodes = []; }
  const dt = performance.now() - t0;
  const finite = nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.rect.x));
  const m = analyzeLayout(nodes, W, H, { fontPx });
  console.log(`${name.padEnd(24)} len=${nodes.length}/${words.length} finite=${finite} font=${fontPx.toFixed(1)} ${dt.toFixed(0)}ms viol=${m.violations} minD=${isFinite(m.minStarDistance) ? m.minStarDistance.toFixed(0) : '-'} ${m.violations ? JSON.stringify(m.counts) : ''}${err}`);
}
