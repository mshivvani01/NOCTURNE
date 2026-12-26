import { describe, expect, it } from 'vitest';
import { EVAL_DATASET_500 } from '../data/evalDataset500';
import { detectLyricsLanguage } from '../services/lyrics/languageDetector';

describe('V5.0 Held-Out & Dev Multilingual Language Evaluation (1,040 samples)', () => {
  it('achieves high English precision, near-zero non-English FAR, and strict mixed-section filtering across 1,040 samples', () => {
    expect(EVAL_DATASET_500.length).toBeGreaterThanOrEqual(1000);

    const evalSamples = EVAL_DATASET_500.filter((s) => s.split === 'eval');
    const devSamples = EVAL_DATASET_500.filter((s) => s.split === 'dev');
    expect(evalSamples.length).toBeGreaterThanOrEqual(500);
    expect(devSamples.length).toBeGreaterThanOrEqual(500);

    let tpEn = 0;
    let fpEn = 0;
    let fnEn = 0;
    let enTotal = 0;
    let nonEnPool = 0;
    let mixedTotal = 0;
    let mixedCorrect = 0;
    let mixedLeaks = 0;
    let romTotal = 0;
    let romCorrect = 0;
    let ambTotal = 0;
    let ambSafe = 0;
    const failures: Array<{ id: string; category: string; expected: string; got: string }> = [];

    const t0 = performance.now();
    for (const sample of EVAL_DATASET_500) {
      const res = detectLyricsLanguage(sample.text, 'lrc');

      if (sample.expected === 'english') {
        enTotal++;
        if (res.classification === 'english') {
          tpEn++;
        } else {
          fnEn++;
          failures.push({ id: sample.id, category: sample.category, expected: sample.expected, got: res.classification });
        }
      } else if (sample.expected === 'mixed') {
        mixedTotal++;
        if (res.classification === 'mixed' && res.filteredText) {
          const foreignLine = sample.text.split('\n')[1]?.replace(/^\[\d+:\d+\.\d+\]\s*/, '') ?? '';
          const leaked = foreignLine.length > 0 && res.filteredText.includes(foreignLine);
          if (leaked) mixedLeaks++;
          else mixedCorrect++;
        } else {
          failures.push({ id: sample.id, category: sample.category, expected: sample.expected, got: res.classification });
        }
        if (res.classification === 'english') fpEn++;
      } else if (sample.expected === 'non-english') {
        nonEnPool++;
        if (sample.category.startsWith('rom-')) {
          romTotal++;
          if (res.classification === 'non-english' || res.classification === 'unknown') romCorrect++;
          else failures.push({ id: sample.id, category: sample.category, expected: sample.expected, got: res.classification });
        } else if (res.classification !== 'non-english' && res.classification !== 'unknown') {
          failures.push({ id: sample.id, category: sample.category, expected: sample.expected, got: res.classification });
        }
        if (res.classification === 'english') fpEn++;
      } else {
        ambTotal++;
        // Safe if NOT classified as 'english'
        if (res.classification !== 'english') ambSafe++;
        else {
          fpEn++;
          failures.push({ id: sample.id, category: sample.category, expected: sample.expected, got: res.classification });
        }
      }
    }
    const elapsedMs = performance.now() - t0;

    const precision = tpEn / Math.max(1, tpEn + fpEn);
    const recall = tpEn / Math.max(1, enTotal);
    const far = fpEn / Math.max(1, nonEnPool + mixedTotal + ambTotal);
    const frr = fnEn / Math.max(1, enTotal);
    const romAcc = romCorrect / Math.max(1, romTotal);
    const ambAcc = ambSafe / Math.max(1, ambTotal);

    console.warn(
      `[EVAL-500] total=${EVAL_DATASET_500.length} precision=${(precision * 100).toFixed(2)}% recall=${(recall * 100).toFixed(2)}% FAR=${(far * 100).toFixed(2)}% FRR=${(frr * 100).toFixed(2)}% mixed=${mixedCorrect}/${mixedTotal} leaks=${mixedLeaks} rom=${(romAcc * 100).toFixed(2)}% ambSafe=${(ambAcc * 100).toFixed(2)}% latency=${elapsedMs.toFixed(1)}ms (${(elapsedMs / EVAL_DATASET_500.length).toFixed(3)}ms/sample)`,
    );
    if (failures.length > 0) {
      console.warn('[EVAL-500] sample failures:', failures.slice(0, 5));
    }

    expect(precision).toBeGreaterThanOrEqual(0.98);
    expect(recall).toBeGreaterThanOrEqual(0.95);
    expect(far).toBeLessThanOrEqual(0.005);
    expect(frr).toBeLessThanOrEqual(0.05);
    expect(mixedLeaks).toBe(0);
    expect(mixedCorrect).toBeGreaterThanOrEqual(mixedTotal * 0.98);
    expect(romAcc).toBeGreaterThanOrEqual(0.98);
    expect(ambAcc).toBe(1);
  });
});
