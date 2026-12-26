# NOCTURNE 6.0.0 English Language Evaluation Report

## Dataset (`src/data/evalDataset500.ts`)

- **Total Samples**: 1,040 diverse, non-repetitive samples split evenly into 520 `dev` and 520 `eval` samples.
- **Categories**: Pure English (including collided words such as `dare`, `sore`, `mere`, `grand`, `hum`, `sin`, `era`, `encore`), non-English (Tamil, Hindi, Telugu, Malayalam, Kannada, Spanish, French, German, Portuguese, Korean, Japanese, Chinese, Arabic, Russian), mixed-language (e.g., 99 EN + 1 Tamil, 20 EN + 1 Spanish, EN + Korean/Hindi/Japanese), Romanized non-English, and ambiguous/short inputs.

## Measured Results (`[EVAL-500]` in V6.0.0 `npm test`)

- **Total Evaluated**: 1,040
- **English Precision**: 100.00%
- **English Recall**: 100.00%
- **Non-English False Acceptance Rate (FAR)**: 0.00%
- **English False Rejection Rate (FRR)**: 0.00%
- **Mixed-Language Accuracy**: 200/200 (0 leaks)
- **Romanized Non-English Suppression**: 100.00%
- **Ambiguous Handling**: 100.00%
- **Evaluation Latency**: 426.2 ms total (0.410 ms/sample)

## Scope Note

No offline language classifier is infallible on unseen poetic neologisms, heavy code-switching within a single short phrase, or noisy metadata; conservative ambiguity suppression is intentionally preferred over leaking non-English text.
