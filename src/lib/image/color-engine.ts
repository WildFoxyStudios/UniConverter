// UniConverter Color Palette & Extraction Engine
// Created by Sandy Javier Echevarria Montenegro • Wildfoxy Studios

export interface ExtractedColor {
  hex: string;
  rgb: { r: number; g: number; b: number };
  hsl: { h: number; s: number; l: number };
  percentage: number;
  textColor: string; // '#000000' or '#FFFFFF' for optimal contrast
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => {
    const hex = Math.round(Math.max(0, Math.min(255, n))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function getContrastTextColor(r: number, g: number, b: number): string {
  // Relative luminance per W3C WCAG 2.0
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? '#000000' : '#FFFFFF';
}

export async function extractPaletteFromImage(
  imageSource: HTMLImageElement | HTMLCanvasElement,
  maxColors: number = 8
): Promise<ExtractedColor[]> {
  const sampleSize = 120; // Downscale to sample grid for high performance
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.drawImage(imageSource, 0, 0, sampleSize, sampleSize);
  const imgData = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

  // Quantization bucket map
  const colorMap = new Map<string, { r: number; g: number; b: number; count: number }>();
  const totalPixels = sampleSize * sampleSize;

  // Step by 4 for pixels (r, g, b, a)
  for (let i = 0; i < imgData.length; i += 16) {
    const a = imgData[i + 3];
    if (a < 128) continue; // Ignore transparent pixels

    // Quantize by rounding each channel to nearest 24 steps
    const step = 24;
    const r = Math.round(imgData[i] / step) * step;
    const g = Math.round(imgData[i + 1] / step) * step;
    const b = Math.round(imgData[i + 2] / step) * step;

    const key = `${r},${g},${b}`;
    const existing = colorMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      colorMap.set(key, { r, g, b, count: 1 });
    }
  }

  // Sort by count descending
  const sorted = Array.from(colorMap.values()).sort((a, b) => b.count - a.count);
  const dominant = sorted.slice(0, maxColors);
  const dominantTotalCount = dominant.reduce((sum, item) => sum + item.count, 0) || totalPixels;

  return dominant.map((item) => {
    const hex = rgbToHex(item.r, item.g, item.b);
    const hsl = rgbToHsl(item.r, item.g, item.b);
    const textColor = getContrastTextColor(item.r, item.g, item.b);
    const percentage = Math.round((item.count / dominantTotalCount) * 100);
    return {
      hex,
      rgb: { r: item.r, g: item.g, b: item.b },
      hsl,
      percentage,
      textColor,
    };
  });
}

export function exportPaletteToCss(palette: ExtractedColor[]): string {
  let css = ':root {\n';
  palette.forEach((c, idx) => {
    css += `  --color-${idx + 1}: ${c.hex}; /* rgb(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b}) */\n`;
  });
  css += '}\n';
  return css;
}

export function exportPaletteToJson(palette: ExtractedColor[]): string {
  return JSON.stringify(
    palette.map((c, i) => ({
      name: `color-${i + 1}`,
      hex: c.hex,
      rgb: `rgb(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b})`,
      hsl: `hsl(${c.hsl.h}, ${c.hsl.s}%, ${c.hsl.l}%)`,
      percentage: c.percentage,
    })),
    null,
    2
  );
}
