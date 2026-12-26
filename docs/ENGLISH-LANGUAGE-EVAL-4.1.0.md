# NOCTURNE 4.1.0 English Lyrics Evaluation Report

## Pipeline Architecture (`src/services/lyrics/languageDetector.ts`)
1. Unicode script identification (rejects Tamil, Devanagari, Telugu, Malayalam, Kannada, Hangul, Hiragana/Katakana, CJK, Arabic, Cyrillic, etc.).
2. Foreign diacritic detection.
3. Offline trigram statistical language identification via `franc-min` (`francAll`).
4. Expanded Romanized non-English marker detection (Indian & European/Asian languages, excluding English homographs like `will`, `die`, `son`, `solo`).
5. Intra-line foreign phrase suppression & contextual validation for neutral vocalizations.
6. Independent section-level validation (no majority-language bypass; preserves original timestamps).

## Synthetic Benchmark (`src/__tests__/languageEval410.test.ts`)
- **Dataset**: `400` synthetic samples (`100` English, `100` non-English, `100` mixed-language, `50` romanized non-English, `50` ambiguous/short/instrumental/empty).
- **Results**:
  - Precision: `100.00%`
  - Recall: `100.00%`
  - False Acceptance Rate (FAR): `0.00%`
  - False Rejection Rate (FRR): `0.00%`
  - Mixed-language section suppression: `100/100` correct, `0` foreign line leaks.

## Limitations
- Benchmark figures are measured on the synthetic 400-sample suite; real-world songs with heavy code-switching, uncommon slang, or short 1–2 word non-English loanwords without markers may still trigger conservative `'unknown'` suppression.
