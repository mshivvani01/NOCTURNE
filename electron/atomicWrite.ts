/**
 * Crash-safe file export (2.0.2). Data is written to a temporary file next to the target, flushed to disk, and only then
 * renamed over the target. If anything fails part-way, the temporary file is removed and the existing target (for example
 * the user's previous backup) is left exactly as it was; a half-written file can never replace a good one.
 * The file system is injectable so failure paths can be tested deterministically.
 */
import nodeFs from 'node:fs';

export interface AtomicFileHandle {
  writeFile(data: string, encoding: 'utf8'): Promise<void>;
  sync(): Promise<void>;
  close(): Promise<void>;
}

export interface AtomicFs {
  open(path: string, flags: 'wx'): Promise<AtomicFileHandle>;
  rename(from: string, to: string): Promise<void>;
  unlink(path: string): Promise<void>;
}

export const nodeAtomicFs: AtomicFs = {
  open: (path, flags) => nodeFs.promises.open(path, flags),
  rename: (from, to) => nodeFs.promises.rename(from, to),
  unlink: (path) => nodeFs.promises.unlink(path),
};

let sequence = 0;

/** Temp name in the same directory (same volume, so the rename is atomic). Unique per process, call and moment. */
export function tempPathFor(target: string, now = Date.now(), pid = process.pid): string {
  sequence = (sequence + 1) % 1_000_000;
  return `${target}.${pid}.${now.toString(36)}.${sequence.toString(36)}.tmp`;
}

export async function writeFileAtomic(target: string, data: string, fs: AtomicFs = nodeAtomicFs): Promise<void> {
  const tmp = tempPathFor(target);
  let handle: AtomicFileHandle | null = null;
  try {
    handle = await fs.open(tmp, 'wx');
    await handle.writeFile(data, 'utf8');
    await handle.sync();
    await handle.close();
    handle = null;
    await fs.rename(tmp, target);
  } catch (error) {
    if (handle) {
      try {
        await handle.close();
      } catch {
        /* already failing; the original error is the one that matters */
      }
    }
    try {
      await fs.unlink(tmp);
    } catch {
      /* the temp file may not exist (open failed) */
    }
    throw error;
  }
}
