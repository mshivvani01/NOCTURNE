// Removes build output so stale files can never end up in a package. Cross-platform (no rimraf needed).
import { rmSync } from 'node:fs';
for (const dir of ['dist', 'dist-electron']) rmSync(new URL(`../${dir}`, import.meta.url), { recursive: true, force: true });
