# NOCTURNE 5.0.0 English Language Evaluation Report

## Evaluation Dataset (`src/data/evalDataset500.ts`)

- **Total Samples**: 1,040 diverse, non-repetitive samples split evenly into 520 `dev` and 520 `eval` samples.
- **Categories Covered**: Pure English (including collided words such as `dare`, `sore`, `mere`, `grand`, `hum`, `sin`, `era`, `encore`), pure non-English (Tamil, Hindi, Telugu, Malayalam, Kannada, Spanish, French, Korean, Japanese, Chinese, Arabic), mixed-language tracks (e.g., 99 EN + 1 Tamil, 20 EN + 1 Spanish, EN + Korean/Hindi/Japanese), Romanized non-English, and ambiguous/short inputs.

## Measured Results (`[EVAL-500]`)

- **Total Evaluated**: 1,040
- **Precision**: 100.00%
- **Recall**: 100.00%
- **False Acceptance Rate (FAR)**: 0.00%
- **False Rejection Rate (FRR)**: 0.00%
- **Mixed-Language Accuracy**: 200/200 (0 leaks)
- **Romanized Non-English Suppression**: 100.00%
- **Ambiguous Handling**: 100.00%
- **Total Evaluation Latency**: 489.7 ms (0.471 ms/sample)
