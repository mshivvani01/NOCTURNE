import { describe, expect, it } from 'vitest';
import { BACKUP_FORMAT, MAX_BACKUP_BYTES, parseBackupOpenResponse, parseBackupSaveRequest, parseBackupSaveResponse, validateBackupBytes } from '../../electron/libraryBackup';
import { EXPORT_FORMAT, LyricsLibrary } from '../services/lyrics/lyricsLibrary';

const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
const good = JSON.stringify({ format: BACKUP_FORMAT, version: 1, entries: [] });

describe('library backup 2.0: format constant stays in sync', () => {
  it('main-process and renderer use the same format marker', () => expect(BACKUP_FORMAT).toBe(EXPORT_FORMAT));
  it('a real export passes the main-process validation and the renderer import', () => {
    const lib = new LyricsLibrary(null);
    lib.put({ id: 'a', kind: 'txt', text: 'hello', meta: { title: 'T' }, trackKeys: [], addedAt: 1 });
    const json = lib.exportJson();
    expect(parseBackupSaveRequest([json])).toBe(json);
    const read = validateBackupBytes(enc(json));
    expect(read.ok).toBe(true);
  });
});

describe('library backup 2.0: save request validation (IPC)', () => {
  it('accepts exactly one valid backup string', () => expect(parseBackupSaveRequest([good])).toBe(good));
  it('rejects wrong arity, wrong types, empty, oversized and non-backup JSON', () => {
    expect(parseBackupSaveRequest([])).toBe(null);
    expect(parseBackupSaveRequest([good, 'extra'])).toBe(null);
    expect(parseBackupSaveRequest([{ format: BACKUP_FORMAT }])).toBe(null);
    expect(parseBackupSaveRequest([''])).toBe(null);
    expect(parseBackupSaveRequest(['not json'])).toBe(null);
    expect(parseBackupSaveRequest(['{"format":"other","entries":[]}'])).toBe(null);
    expect(parseBackupSaveRequest([' '.repeat(MAX_BACKUP_BYTES + 1)])).toBe(null);
  });
});

describe('library backup 2.0: file validation (open)', () => {
  it('accepts a valid backup', () => expect(validateBackupBytes(enc(good))).toEqual({ ok: true, text: good }));
  it('rejects empty, oversized, invalid UTF-8 and foreign JSON', () => {
    expect(validateBackupBytes(new Uint8Array(0)).ok).toBe(false);
    expect(validateBackupBytes(new Uint8Array(MAX_BACKUP_BYTES + 1)).ok).toBe(false);
    expect(validateBackupBytes(new Uint8Array([0xff, 0xfe, 0xfd])).ok).toBe(false);
    expect(validateBackupBytes(enc('{"hello":1}')).ok).toBe(false);
  });
});

describe('library backup 2.0: response shape checks', () => {
  it('open responses', () => {
    expect(parseBackupOpenResponse({ canceled: true })).toEqual({ canceled: true });
    expect(parseBackupOpenResponse({ ok: true, text: 'x', extra: 1 })).toEqual({ ok: true, text: 'x' });
    expect(parseBackupOpenResponse({ ok: true, text: '' })).toBe(null);
    expect(parseBackupOpenResponse('nope')).toBe(null);
    expect(parseBackupOpenResponse([])).toBe(null);
  });
  it('save responses', () => {
    expect(parseBackupSaveResponse({ ok: true })).toEqual({ ok: true });
    expect(parseBackupSaveResponse({ ok: false, error: 'bad' })).toEqual({ ok: false, error: 'bad' });
    expect(parseBackupSaveResponse({})).toBe(null);
  });
});
