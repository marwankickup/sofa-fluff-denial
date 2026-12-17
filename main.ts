// Sofa Fluff Denial — pairwise image entry.
//
// Reads the committed entry.png beside this file, validates it as a whole
// 1024x1024 PNG within the 1 MiB gate, and writes it to the output
// directory (/output, or $MAKEFUN_OUTPUT_DIR when set). Node stdlib only.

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

  // A whole PNG ends with the IEND chunk and nothing after it.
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
  console.log(`wrote ${outputPath} (${data.length} bytes, ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT} PNG)`);
}

main();
