# UI and accessibility audit (partial)
Environment: Linux 6.18 container, Node v22.23.5, Electron 45.5.0, Xvfb 1920x1080x24 + Openbox 3.6.1 + xdotool 3.20160805.1. Not Windows.. Runtime script: `scripts/smoke-a11y.cjs` (**10/10**, `final-smoke-a11y.log`).

## Defect found and fixed
All four dialogs (`role="dialog" aria-modal="true"`) did not take focus on open, let Tab leave them, and did not restore focus on close. Added `src/hooks/useDialogFocus.ts` (focus first control on open; Tab/Shift+Tab contained; focus returns to the opener if it still exists) and applied it to Settings, Library, Import, Diagnostics. Visual design unchanged.

## Verified at runtime (Linux)
Enter opens Settings from keyboard focus; focus enters dialog; 30x Tab and 30x Shift+Tab stay inside; all dialog buttons have accessible names; Library opens from Settings; Escape returns from Library to Settings with focus inside; Escape closes Settings and focus returns to the "Settings" button.
Weak check, disclosed: "visible focus style" only confirms an outline or underline colour is computed; it is not a visual/contrast test.

## Not audited
Contrast ratios; screen-reader behaviour (no screen reader run; only ARIA attributes inspected); reduced-motion at runtime (`prefers-reduced-motion` rules exist in animations.css but were not exercised); confirmation dialogs, empty/error/loading states at runtime; responsive resizing and minimum window size; overflow/clipping; Import dialog's file-picker flow.
