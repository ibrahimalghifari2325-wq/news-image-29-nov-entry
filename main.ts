// "Sum up 29 November's world news in one image" — entry program (Node 22, stdlib only).
// The entry is the entry.png beside this file: a newspaper front page drawn from scratch
// for Sunday, 29 November 2026. This program copies it to the output directory so the
// judge sees exactly those bytes.
//
// Run outside the grader's container with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, closeSync, fstatSync, mkdirSync, openSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const source = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
copyFileSync(source, join(outDir, 'entry.png'));

// Report any gate limit entry.png is past, so a local run shows it before submit.
// (The gate itself refuses an over-limit picture; this program copies either way.)
for (const line of gateRefusals(source, { maxBytes: 1048576, maxWidth: 1024, maxHeight: 1024 })) {
  console.error(line);
}

function gateRefusals(file: string, limits: { maxBytes: number; maxWidth: number; maxHeight: number }): string[] {
  const fd = openSync(file, 'r');
  let bytes: number;
  let head: Buffer;
  try {
    bytes = fstatSync(fd).size;
    head = Buffer.alloc(Math.min(bytes, 4 * 1024 * 1024));
    head = head.subarray(0, readSync(fd, head, 0, head.length, 0));
  } finally {
    closeSync(fd);
  }
  const size = pictureSize(head);
  const found: string[] = [];
  if (bytes > limits.maxBytes) found.push(`picture cap: entry.png is ${bytes.toLocaleString('en-US')} bytes (max ${limits.maxBytes.toLocaleString('en-US')})`);
  if (size === null) found.push('picture: entry.png is neither a PNG nor a JPEG whose size can be read');
  else if (size.width > limits.maxWidth || size.height > limits.maxHeight) found.push(`picture cap: entry.png is ${size.width}x${size.height} pixels (max ${limits.maxWidth}x${limits.maxHeight})`);
  if (found.length === 0) return [];
  return [`main.ts: copied entry.png (${bytes.toLocaleString('en-US')} bytes), but the gate refuses it:`, ...found.map((l) => `  ${l}`)];
}

function pictureSize(b: Uint8Array): { width: number; height: number } | null {
  const u32 = (at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 24 && png.every((v, i) => b[i] === v) && String.fromCharCode(...b.subarray(12, 16)) === 'IHDR') {
    return { width: u32(16), height: u32(20) };
  }
  return null;
}
