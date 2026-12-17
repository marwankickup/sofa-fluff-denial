// Sofa Fluff Denial — pairwise image entry.
//
// Reads the committed entry.png beside this file, validates it as a whole
// 1024x1024 PNG within the 1 MiB gate, and writes it to the output
// directory (/output, or $MAKEFUN_OUTPUT_DIR when set). Node stdlib only.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576; // 1 MiB gate
const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// The final 12 bytes of a complete PNG: IEND length (0), "IEND", its CRC.
const IEND_TAIL = [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];

function fail(message: string): never {
  throw new Error(`entry.png invalid: ${message}`);
}

// Standard PNG CRC-32 (polynomial 0xEDB88320), table built once.
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

function validatePng(data: Buffer): void {
  if (data.length === 0) fail("file is empty");
  if (data.length > MAX_BYTES) {
    fail(`file is ${data.length} bytes, over the ${MAX_BYTES}-byte gate`);
  }
  if (data.length < 8 + 25 + 12) fail("file too short to hold signature, IHDR and IEND");

  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (data[i] !== PNG_SIGNATURE[i]) fail("missing PNG signature");
  }

  // IHDR must be the first chunk: 4-byte length (13), then "IHDR".
  const ihdrLength = data.readUInt32BE(8);
  const ihdrType = data.toString("ascii", 12, 16);
  if (ihdrLength !== 13 || ihdrType !== "IHDR") fail("first chunk is not a 13-byte IHDR");

  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
    fail(`dimensions are ${width}x${height}, expected ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT}`);
  }
  const bitDepth = data[24];
  const colorType = data[25];
  if (![1, 2, 4, 8, 16].includes(bitDepth)) fail(`implausible IHDR bit depth ${bitDepth}`);
  if (![0, 2, 3, 4, 6].includes(colorType)) fail(`implausible IHDR colour type ${colorType}`);

  // Walk every chunk: each must fit inside the file, carry a correct CRC
  // over its type+data, and the walk must end exactly at IEND with no
  // trailing bytes — a truncated or padded file is not a whole PNG.
  let offset = 8;
  let sawIend = false;
  while (offset < data.length) {
    if (offset + 12 > data.length) fail(`chunk at byte ${offset} is truncated`);
    const length = data.readUInt32BE(offset);
    const type = data.toString("ascii", offset + 4, offset + 8);
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > data.length) fail(`chunk ${type} at byte ${offset} runs past end of file`);
    const storedCrc = data.readUInt32BE(offset + 8 + length);
    const actualCrc = crc32(data.subarray(offset + 4, offset + 8 + length));
    if (storedCrc !== actualCrc) fail(`chunk ${type} at byte ${offset} has a bad CRC`);
    offset = chunkEnd;
    if (type === "IEND") {
      sawIend = true;
      break;
    }
  }
  if (!sawIend) fail("no IEND chunk found");
  if (offset !== data.length) fail(`${data.length - offset} trailing byte(s) after IEND`);

  // Belt and braces: a whole PNG also ends with the canonical IEND tail.
  const tail = data.subarray(data.length - IEND_TAIL.length);
  for (let i = 0; i < IEND_TAIL.length; i++) {
    if (tail[i] !== IEND_TAIL[i]) fail("file does not end with a complete IEND chunk");
  }
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(here, "entry.png");
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const outputPath = join(outputDir, "entry.png");

  const data = readFileSync(sourcePath);
  validatePng(data);

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, data);

  // Read the written file back and prove it is byte-identical to the
  // validated source, so a short or corrupted write can never slip through.
  const written = readFileSync(outputPath);
  if (written.length !== data.length || sha256(written) !== sha256(data)) {
    throw new Error(`output verification failed: ${outputPath} does not match the validated entry.png`);
  }
  console.log(
    `wrote ${outputPath} (${data.length} bytes, ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT} PNG, sha256 ${sha256(data)})`,
  );
}

main();
