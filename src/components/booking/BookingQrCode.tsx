"use client";

import React, { useMemo } from "react";

/**
 * Pure ISO 18004 QR Code (Version 4-L: 33x33 modules, capacity up to 78 bytes).
 * Encodes non-sensitive verification URL / ticket token into a standard scannable SVG.
 */
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function getGeneratorPoly(ecCount: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function encodeQrMatrixV4L(text: string): number[][] {
  const size = 33; // Version 4
  const dataCapacity = 80;
  const ecCount = 20;

  const utf8 = new TextEncoder().encode(text.slice(0, 76));
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte mode indicator (0100) + 8-bit length
  pushBits(0b0100, 4);
  pushBits(utf8.length, 8);
  for (const byte of utf8) {
    pushBits(byte, 8);
  }
  // Terminator up to 4 bits
  const maxBits = dataCapacity * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < dataCapacity) {
    codewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Reed-Solomon ECC computation
  const gen = getGeneratorPoly(ecCount);
  const msg = [...codewords, ...new Array(ecCount).fill(0)];
  for (let i = 0; i < dataCapacity; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  const fullBytes = [...codewords, ...msg.slice(dataCapacity)];

  const matrix: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setModule = (r: number, c: number, dark: boolean, isReserved = true) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      matrix[r][c] = dark ? 1 : 0;
      if (isReserved) reserved[r][c] = true;
    }
  };

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const isBorder = r === -1 || r === 7 || c === -1 || c === 7;
        setModule(rr, cc, !isBorder && (inOuter || inInner), true);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Version 4 alignment pattern at (26, 26)
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
      setModule(26 + r, 26 + c, dark, true);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setModule(6, i, i % 2 === 0, true);
    setModule(i, 6, i % 2 === 0, true);
  }

  // Dark module at (4*4 + 9, 8) = (25, 8)
  setModule(25, 8, true, true);

  // Reserve format info cells
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }

  // Place data + EC bits using standard zigzag + mask 0 ((r + c) % 2 === 0)
  const totalStreamBits: number[] = [];
  for (const byte of fullBytes) {
    for (let b = 7; b >= 0; b--) totalStreamBits.push((byte >> b) & 1);
  }

  let bitIdx = 0;
  let goingUp = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = goingUp ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) {
          const bit = bitIdx < totalStreamBits.length ? totalStreamBits[bitIdx++] : 0;
          const masked = (r + c) % 2 === 0 ? bit ^ 1 : bit;
          matrix[r][c] = masked;
        }
      }
    }
    goingUp = !goingUp;
  }

  // Format information for ECC-L (01) + Mask 0 (000) -> 15-bit sequence: 111011111000100
  const formatBits = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  for (let i = 0; i < 15; i++) {
    const dark = formatBits[i] === 1;
    // Horizontal
    if (i < 6) matrix[8][i] = dark ? 1 : 0;
    else if (i < 8) matrix[8][i + 1] = dark ? 1 : 0;
    else matrix[8][size - 15 + i] = dark ? 1 : 0;
    // Vertical
    if (i < 8) matrix[size - 1 - i][8] = dark ? 1 : 0;
    else if (i < 9) matrix[7][8] = dark ? 1 : 0;
    else matrix[14 - i][8] = dark ? 1 : 0;
  }

  return matrix;
}

interface BookingQrCodeProps {
  value: string;
  size?: number;
  label?: string;
}

export const BookingQrCode: React.FC<BookingQrCodeProps> = ({
  value,
  size = 136,
  label = "MAKKAL AI Appointment Verification QR Code",
}) => {
  const matrix = useMemo(() => encodeQrMatrixV4L(value), [value]);
  const modules = matrix.length;
  const quiet = 2;
  const viewBoxSize = modules + quiet * 2;

  return (
    <div className="inline-flex flex-col items-center p-2.5 bg-white rounded-2xl border border-slate-200 shadow-sm">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        role="img"
        aria-label={label}
        shapeRendering="crispEdges"
      >
        <rect width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((cell, c) =>
            cell === 1 ? (
              <rect
                key={`${r}-${c}`}
                x={c + quiet}
                y={r + quiet}
                width={1}
                height={1}
                fill="#0B2D55"
              />
            ) : null
          )
        )}
      </svg>
    </div>
  );
};
