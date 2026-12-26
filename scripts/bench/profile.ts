import { analyzeLayout } from '../../src/engine/layoutMetrics';
import { SeededRandom, estimateTextWidth, fitAndCentre, fontSizeFor, growConstellation, makeEnv, repairLayout } from '../../src/engine/positioningEngine';
import { wordsFor } from '../../src/engine/__tests__/helpers';
const [W, H, n] = [Number(process.argv[2] ?? 1024), Number(process.argv[3] ?? 768), Number(process.argv[4] ?? 100)];
for (let seed = 1; seed <= 4; seed++) {
  const input = { words: wordsFor(n, seed), width: W, height: H, fontPx: fontSizeFor(W, H, n), measure: estimateTextWidth, seed };
  const env = makeEnv(input);
  let t = performance.now();
  const nodes = growConstellation(input, env, seed);
  const tg = performance.now() - t; t = performance.now();
  fitAndCentre(nodes, env, env.lw);
  const m0 = analyzeLayout(nodes, W, H, { fontPx: input.fontPx });
  const ta = performance.now() - t; t = performance.now();
  repairLayout(nodes, env, new SeededRandom(seed));
  const tr = performance.now() - t;
  const m1 = analyzeLayout(nodes, W, H, { fontPx: input.fontPx });
  console.log(`seed ${seed}: grow ${tg.toFixed(0)}ms (viol ${m0.violations}) repair ${tr.toFixed(0)}ms -> viol ${m1.violations} ${JSON.stringify(m1.counts)}`);
}
