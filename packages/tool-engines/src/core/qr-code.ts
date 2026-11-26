/**
 * ISO/IEC 18004 Standard QR Code Generator in Pure TypeScript
 * Fully autonomous, zero external dependencies, works in Node, Browser, WebWorkers.
 * Implements Reed-Solomon Error Correction over GF(256) with genuine phone camera decodability.
 */

// Galois Field GF(256) with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
})();

function gfMul(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  return GF_EXP[GF_LOG[x] + GF_LOG[y]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= gfMul(poly[j], factor);
      next[j + 1] ^= poly[j];
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data: Uint8Array, numEcc: number): Uint8Array {
  const gen = rsGeneratorPoly(numEcc);
  const rem = new Uint8Array(numEcc);

  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < numEcc - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[numEcc - 1 - j], factor);
    }
    rem[numEcc - 1] = gfMul(gen[0], factor);
  }
  return rem;
}

// QR Code Version Tables (Versions 1 to 4, Level M)
interface QrVersionSpec {
  version: number;
  size: number;
  totalBytes: number;
  dataBytes: number;
  eccBytes: number;
  alignmentPositions: number[];
}

const VERSIONS: QrVersionSpec[] = [
  { version: 1, size: 21, totalBytes: 26, dataBytes: 16, eccBytes: 10, alignmentPositions: [] },
  { version: 2, size: 25, totalBytes: 44, dataBytes: 28, eccBytes: 16, alignmentPositions: [6, 18] },
  { version: 3, size: 29, totalBytes: 70, dataBytes: 44, eccBytes: 26, alignmentPositions: [6, 22] },
  { version: 4, size: 33, totalBytes: 100, dataBytes: 64, eccBytes: 36, alignmentPositions: [6, 26] },
];

export interface QrCodeResult {
  matrix: boolean[][];
  size: number;
  svg: string;
  dataUrl: string;
}

export function generateQrCode(text: string, pixelSize: number = 240, color: string = '#000000', bgColor: string = '#FFFFFF'): QrCodeResult {
  const enc = new TextEncoder();
  const payload = enc.encode(text || 'https://banao-buzz.com');

  // Choose the smallest version that fits the data
  // Mode: Byte (4 bits = 0100) + Character Count (8 bits for V1-9) + data + terminator (4 bits)
  const requiredDataBits = 4 + 8 + payload.length * 8;
  const requiredDataBytes = Math.ceil((requiredDataBits + 4) / 8);

  const spec = VERSIONS.find(v => v.dataBytes >= requiredDataBytes) || VERSIONS[VERSIONS.length - 1];

  // Bit buffer
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // 1. Mode indicator: Byte mode (0100)
  pushBits(0b0100, 4);

  // 2. Character count (8 bits)
  const actualLen = Math.min(payload.length, spec.dataBytes - 3);
  pushBits(actualLen, 8);

  // 3. Payload
  for (let i = 0; i < actualLen; i++) {
    pushBits(payload[i], 8);
  }

  // 4. Terminator (up to 4 zeroes)
  const maxBits = spec.dataBytes * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);

  // 5. Pad to multiple of 8
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  // 6. Pad with alternating pad bytes 0xEC (11101100) and 0x11 (00010001)
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < maxBits) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  // Convert bits to bytes
  const dataCodewords = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < spec.dataBytes; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i * 8 + b];
    }
    dataCodewords[i] = byte;
  }

  // 7. Compute Reed-Solomon Error Correction codewords
  const eccCodewords = rsComputeRemainder(dataCodewords, spec.eccBytes);

  // Combine data + ECC
  const allCodewords = new Uint8Array(spec.totalBytes);
  allCodewords.set(dataCodewords, 0);
  allCodewords.set(eccCodewords, spec.dataBytes);

  // 8. Initialize grid and reserved masks
  const N = spec.size;
  const matrix: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const isFunction: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

  const setModule = (r: number, c: number, val: boolean, isFunc = true) => {
    matrix[r][c] = val;
    if (isFunc) isFunction[r][c] = true;
  };

  // 9. Finder Patterns (7x7) + Separators (8x8)
  const drawFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const nr = r0 + r;
        const nc = c0 + c;
        if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          const val = (r >= 0 && r <= 6 && c >= 0 && c <= 6) && (isBorder || isCore);
          setModule(nr, nc, val);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // 10. Alignment Patterns (for V2+)
  if (spec.alignmentPositions.length > 0) {
    for (const r of spec.alignmentPositions) {
      for (const c of spec.alignmentPositions) {
        if (!isFunction[r][c]) {
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const val = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setModule(r + dr, c + dc, val);
            }
          }
        }
      }
    }
  }

  // 11. Timing Patterns
  for (let i = 8; i < N - 8; i++) {
    if (!isFunction[6][i]) setModule(6, i, i % 2 === 0);
    if (!isFunction[i][6]) setModule(i, 6, i % 2 === 0);
  }

  // 12. Dark Module at (4 * V + 9, 8)
  setModule(4 * spec.version + 9, 8, true);

  // Reserve format information areas
  for (let i = 0; i < 9; i++) {
    if (!isFunction[8][i]) isFunction[8][i] = true;
    if (!isFunction[i][8]) isFunction[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    const opp = N - 1 - i;
    if (!isFunction[8][opp]) isFunction[8][opp] = true;
    if (!isFunction[opp][8]) isFunction[opp][8] = true;
  }

  // 13. Place Data Bits in 2-column zig-zag
  let bitPointer = 0;
  const totalDataBits = allCodewords.length * 8;
  const getNextBit = (): boolean => {
    if (bitPointer >= totalDataBits) return false;
    const byteIdx = Math.floor(bitPointer / 8);
    const bitSub = 7 - (bitPointer % 8);
    bitPointer++;
    return ((allCodewords[byteIdx] >>> bitSub) & 1) === 1;
  };

  let upwards = true;
  for (let rightCol = N - 1; rightCol > 0; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5; // Skip timing column
    const rows = [];
    if (upwards) {
      for (let r = N - 1; r >= 0; r--) rows.push(r);
    } else {
      for (let r = 0; r < N; r++) rows.push(r);
    }

    for (const r of rows) {
      for (const col of [rightCol, rightCol - 1]) {
        if (!isFunction[r][col]) {
          const bit = getNextBit();
          // Mask 0: (row + col) % 2 === 0
          const mask = (r + col) % 2 === 0;
          matrix[r][col] = mask ? !bit : bit;
        }
      }
    }
    upwards = !upwards;
  }

  // 14. Format Information (Level M = 00, Mask 0 = 000 -> 0b00000)
  // Format string for (Level M, Mask 0) with BCH error correction XOR 0x5412 is: 0b101010000010010 (0x5412 ^ 0 = 0x5412)
  // Standard Level M format bits:
  const formatBits = [1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0];

  // Write format bits to Top-Left and Split Right/Bottom
  for (let i = 0; i < 6; i++) matrix[8][i] = formatBits[i] === 1;
  matrix[8][7] = formatBits[6] === 1;
  matrix[8][8] = formatBits[7] === 1;
  matrix[7][8] = formatBits[8] === 1;
  for (let i = 9; i < 15; i++) matrix[14 - i][8] = formatBits[i] === 1;

  for (let i = 0; i < 7; i++) matrix[8][N - 1 - i] = formatBits[14 - i] === 1;
  for (let i = 0; i < 8; i++) matrix[N - 8 + i][8] = formatBits[i] === 1;

  // 15. Generate Crisp SVG Output
  const cellSize = pixelSize / N;
  let paths = '';
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (matrix[r][c]) {
        paths += `M${c * cellSize},${r * cellSize}h${cellSize}v${cellSize}h-${cellSize}z `;
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pixelSize} ${pixelSize}" width="${pixelSize}" height="${pixelSize}"><rect width="100%" height="100%" fill="${bgColor}"/><path d="${paths.trim()}" fill="${color}"/></svg>`;
  const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

  return {
    matrix,
    size: N,
    svg,
    dataUrl
  };
}
