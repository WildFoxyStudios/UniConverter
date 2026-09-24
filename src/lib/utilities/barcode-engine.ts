/**
 * Barcode Generator Engine
 * Generates standard 1D barcodes (Code 128, EAN-13, UPC-A, Code 39) client-side in SVG and PNG
 */

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'UPCA' | 'CODE39';

export interface BarcodeOptions {
  format: BarcodeFormat;
  text: string;
  width?: number; // bar width multiplier, default 2
  height?: number; // bar height in px, default 100
  displayValue?: boolean;
  lineColor?: string;
  background?: string;
  fontSize?: number;
}

// Code 128B character patterns (11 modules each, 3 bars and 3 spaces)
// Pattern index maps to ASCII - 32
const CODE128_PATTERNS: string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

const CODE128_START_B = 104;
const CODE128_STOP = 106;

/**
 * Encodes text into Code 128 binary modules (1s and 0s)
 */
export function encodeCode128(text: string): string {
  const codes: number[] = [CODE128_START_B];
  let checksum = CODE128_START_B;

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 32;
    if (code >= 0 && code <= 95) {
      codes.push(code);
      checksum += code * (i + 1);
    }
  }

  codes.push(checksum % 103);
  codes.push(CODE128_STOP);

  let binary = '';
  codes.forEach((c) => {
    const pattern = CODE128_PATTERNS[c];
    if (pattern) {
      let isBar = true;
      for (let j = 0; j < pattern.length; j++) {
        const width = parseInt(pattern[j], 10);
        binary += (isBar ? '1' : '0').repeat(width);
        isBar = !isBar;
      }
    }
  });

  return binary;
}

// EAN-13 Table & Checksum
const EAN_L_CODES = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G_CODES = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R_CODES = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];

const EAN_PARITY = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'
];

export function calculateEanCheckDigit(digits12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const d = parseInt(digits12[i], 10);
    sum += i % 2 === 0 ? d : d * 3;
  }
  return (10 - (sum % 10)) % 10;
}

export function encodeEan13(rawDigits: string): string {
  const clean = rawDigits.replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
  const check = calculateEanCheckDigit(clean);
  const full = clean + String(check);

  const firstDigit = parseInt(full[0], 10);
  const parity = EAN_PARITY[firstDigit];

  let binary = '101'; // Start guard

  // Left 6 digits
  for (let i = 1; i <= 6; i++) {
    const digit = parseInt(full[i], 10);
    const codeType = parity[i - 1];
    binary += codeType === 'L' ? EAN_L_CODES[digit] : EAN_G_CODES[digit];
  }

  binary += '01010'; // Center guard

  // Right 6 digits
  for (let i = 7; i <= 12; i++) {
    const digit = parseInt(full[i], 10);
    binary += EAN_R_CODES[digit];
  }

  binary += '101'; // End guard

  return binary;
}

// Code 39 Table
const CODE39_MAP: Record<string, string> = {
  '0': 'bwbwbwBwb', '1': 'BwbwbWbwb', '2': 'bwBwbWbwb', '3': 'BwBwbwbwb', '4': 'bwbwBWbwb',
  '5': 'BwbwBwbwb', '6': 'bwBwBwbwb', '7': 'bwbwbWBwb', '8': 'BwbwbwbWb', '9': 'bwBwbwbWb',
  'A': 'BwbwbwbwB', 'B': 'bwBwbwbwB', 'C': 'BwBwbwbwB', 'D': 'bwbwBwbwB', 'E': 'BwbwBwbwB',
  'F': 'bwBwBwbwB', 'G': 'bwbwbwBwB', 'H': 'BwbwbwBwB', 'I': 'bwBwbwBwB', 'J': 'bwbwBwBwB',
  'K': 'Bwbwbwbwb', 'L': 'bwBwbwbwb', 'M': 'BwBwbwbwb', 'N': 'bwbwBwbwb', 'O': 'BwbwBwbwb',
  'P': 'bwBwBwbwb', 'Q': 'bwbwbwBwb', 'R': 'BwbwbwBwb', 'S': 'bwBwbwBwb', 'T': 'bwbwBwBwb',
  'U': 'BWbwbwbwb', 'V': 'bWBwbwbwb', 'W': 'BWBwbwbwb', 'X': 'bWbwBwbwb', 'Y': 'BWbwBwbwb',
  'Z': 'bWBwBwbwb', '-': 'bWbwbwbwB', '.': 'BWbwbwbwB', ' ': 'bWBwbwbwB', '$': 'bWbWbWbwb',
  '/': 'bWbWbwbWb', '+': 'bWbwbWbWb', '%': 'bwbWbWbWb', '*': 'bWbwBwBwb',
};

export function encodeCode39(text: string): string {
  const upper = '*' + text.toUpperCase().replace(/[^0-9A-Z\-.$/+% ]/g, '') + '*';
  let binary = '';

  for (let i = 0; i < upper.length; i++) {
    const char = upper[i];
    const pattern = CODE39_MAP[char] || CODE39_MAP[' '];
    for (let j = 0; j < pattern.length; j++) {
      const p = pattern[j];
      const isBar = p.toLowerCase() === 'b';
      const isWide = p === 'B' || p === 'W';
      const width = isWide ? 3 : 1;
      binary += (isBar ? '1' : '0').repeat(width);
    }
    binary += '0'; // Inter-character gap
  }

  return binary;
}

/**
 * Generate full SVG string for barcode
 */
export function generateBarcodeSvg(options: BarcodeOptions): string {
  const format = options.format || 'CODE128';
  const text = options.text || '123456';
  const barWidth = options.width || 2;
  const barHeight = options.height || 100;
  const lineColor = options.lineColor || '#000000';
  const background = options.background || '#ffffff';
  const displayValue = options.displayValue !== false;
  const fontSize = options.fontSize || 16;

  let binary = '';
  let displayText = text;

  if (format === 'EAN13') {
    binary = encodeEan13(text);
    const clean12 = text.replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    displayText = clean12 + calculateEanCheckDigit(clean12);
  } else if (format === 'UPCA') {
    // UPCA is EAN-13 with leading 0
    const clean11 = text.replace(/\D/g, '').padEnd(11, '0').slice(0, 11);
    binary = encodeEan13('0' + clean11);
    displayText = clean11 + calculateEanCheckDigit('0' + clean11);
  } else if (format === 'CODE39') {
    binary = encodeCode39(text);
  } else {
    binary = encodeCode128(text);
  }

  const quietZone = barWidth * 10;
  const totalBarWidth = binary.length * barWidth;
  const svgWidth = totalBarWidth + quietZone * 2;
  const textPadding = displayValue ? fontSize + 12 : 0;
  const svgHeight = barHeight + textPadding + quietZone;

  let rects = '';
  let x = quietZone;

  for (let i = 0; i < binary.length; i++) {
    if (binary[i] === '1') {
      rects += `<rect x="${x}" y="${quietZone / 2}" width="${barWidth}" height="${barHeight}" fill="${lineColor}" />`;
    }
    x += barWidth;
  }

  const textElement = displayValue
    ? `<text x="${svgWidth / 2}" y="${barHeight + quietZone / 2 + fontSize + 4}" font-family="monospace, monospace" font-size="${fontSize}" font-weight="bold" fill="${lineColor}" text-anchor="middle" letter-spacing="2">${displayText}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgWidth} ${svgHeight}" width="${svgWidth}" height="${svgHeight}" style="background-color: ${background};">
    ${rects}
    ${textElement}
  </svg>`;
}

/**
 * Rasterizes Barcode SVG to PNG Blob via Canvas
 */
export async function barcodeSvgToPng(svgString: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to rasterize barcode PNG'));
      }, 'image/png');
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to render barcode SVG to image'));
    };

    img.src = url;
  });
}
