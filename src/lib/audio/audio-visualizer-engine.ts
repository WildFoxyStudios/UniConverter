/**
 * Audio Visualizer Engine
 * Renders spectrum bars, radial rings, and oscilloscope waveforms on Canvas
 */

export type VisualizerTheme = 'neon-teal' | 'sunset' | 'cyberpunk' | 'monochrome';
export type VisualizerMode = 'bars' | 'circle' | 'wave';
export type AspectRatioMode = '16:9' | '1:1';

export interface VisualizerConfig {
  mode: VisualizerMode;
  theme: VisualizerTheme;
  aspectRatio: AspectRatioMode;
  trackTitle: string;
  artistName: string;
  backgroundImageUrl: string | null;
}

export const VISUALIZER_THEME_PALETTES: Record<VisualizerTheme, { primary: string; secondary: string; glow: string }> = {
  'neon-teal': {
    primary: '#14b8a6',
    secondary: '#06b6d4',
    glow: 'rgba(20, 184, 166, 0.6)',
  },
  sunset: {
    primary: '#f43f5e',
    secondary: '#ec4899',
    glow: 'rgba(244, 63, 94, 0.6)',
  },
  cyberpunk: {
    primary: '#eab308',
    secondary: '#22c55e',
    glow: 'rgba(234, 179, 8, 0.6)',
  },
  monochrome: {
    primary: '#ffffff',
    secondary: '#94a3b8',
    glow: 'rgba(255, 255, 255, 0.5)',
  },
};

/**
 * Draw one frame of the audio visualization onto context
 */
export function drawVisualizerFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  freqData: Uint8Array,
  waveData: Uint8Array,
  config: VisualizerConfig,
  bgImage?: HTMLImageElement | null
) {
  // Clear canvas
  ctx.clearRect(0, 0, width, height);

  // Background
  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    ctx.drawImage(bgImage, 0, 0, width, height);
    // Dark overlay for readability
    ctx.fillStyle = 'rgba(10, 10, 15, 0.75)';
    ctx.fillRect(0, 0, width, height);
  } else {
    // Elegant dark gradient background
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#090d16');
    bgGrad.addColorStop(0.5, '#05070a');
    bgGrad.addColorStop(1, '#020305');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  const palette = VISUALIZER_THEME_PALETTES[config.theme] || VISUALIZER_THEME_PALETTES['neon-teal'];

  if (config.mode === 'bars') {
    drawBars(ctx, width, height, freqData, palette);
  } else if (config.mode === 'circle') {
    drawCircle(ctx, width, height, freqData, palette);
  } else {
    drawWave(ctx, width, height, waveData, palette);
  }

  // Draw Title & Artist Text
  if (config.trackTitle || config.artistName) {
    ctx.save();
    ctx.textAlign = 'center';

    const textY = config.mode === 'circle' ? height / 2 : height * 0.22;

    if (config.trackTitle) {
      ctx.font = `bold ${Math.max(20, Math.floor(width * 0.035))}px sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = 12;
      ctx.fillText(config.trackTitle, width / 2, textY - 8);
    }

    if (config.artistName) {
      ctx.font = `500 ${Math.max(14, Math.floor(width * 0.02))}px sans-serif`;
      ctx.fillStyle = palette.secondary;
      ctx.shadowBlur = 0;
      ctx.fillText(config.artistName, width / 2, textY + (config.trackTitle ? 26 : 0));
    }

    ctx.restore();
  }
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  freqData: Uint8Array,
  palette: { primary: string; secondary: string; glow: string }
) {
  const barCount = 64;
  const barWidth = (width / barCount) * 0.7;
  const spacing = (width / barCount) * 0.3;
  const maxHeight = height * 0.45;
  const baseY = height * 0.78;

  ctx.save();
  ctx.shadowColor = palette.glow;
  ctx.shadowBlur = 15;

  for (let i = 0; i < barCount; i++) {
    // Logarithmic distribution to capture bass and mids nicely
    const dataIndex = Math.floor(Math.pow(i / barCount, 1.4) * (freqData.length * 0.7));
    const value = freqData[dataIndex] || 0;
    const barHeight = Math.max(4, (value / 255) * maxHeight);
    const x = i * (barWidth + spacing) + spacing / 2;
    const y = baseY - barHeight;

    const grad = ctx.createLinearGradient(0, y, 0, baseY);
    grad.addColorStop(0, palette.secondary);
    grad.addColorStop(1, palette.primary);

    ctx.fillStyle = grad;

    // Rounded top bar
    ctx.beginPath();
    const radius = Math.min(barWidth / 2, 4);
    if (ctx.roundRect) {
      ctx.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0]);
    } else {
      ctx.rect(x, y, barWidth, barHeight);
    }
    ctx.fill();

    // Reflection underneath
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, baseY + 2, barWidth, barHeight * 0.25);
  }

  ctx.restore();
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  freqData: Uint8Array,
  palette: { primary: string; secondary: string; glow: string }
) {
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.22;
  const points = 72;

  ctx.save();
  ctx.shadowColor = palette.glow;
  ctx.shadowBlur = 20;

  // Base inner glowing ring
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius - 4, 0, Math.PI * 2);
  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Radial bars
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const dataIndex = Math.floor((i / points) * (freqData.length * 0.6));
    const value = freqData[dataIndex] || 0;
    const barLen = Math.max(6, (value / 255) * (radius * 0.8));

    const x1 = centerX + Math.cos(angle) * radius;
    const y1 = centerY + Math.sin(angle) * radius;
    const x2 = centerX + Math.cos(angle) * (radius + barLen);
    const y2 = centerY + Math.sin(angle) * (radius + barLen);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = Math.max(2, (width / points) * 0.5);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.restore();
}

function drawWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  waveData: Uint8Array,
  palette: { primary: string; secondary: string; glow: string }
) {
  const centerY = height * 0.65;
  const sliceWidth = width / waveData.length;

  ctx.save();
  ctx.shadowColor = palette.glow;
  ctx.shadowBlur = 18;

  ctx.beginPath();
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let x = 0;
  for (let i = 0; i < waveData.length; i++) {
    const v = waveData[i] / 128.0;
    const y = centerY + (v - 1.0) * (height * 0.35);

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    x += sliceWidth;
  }

  ctx.stroke();

  // Secondary glowing lower wave
  ctx.beginPath();
  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 2;
  x = 0;
  for (let i = 0; i < waveData.length; i++) {
    const v = waveData[i] / 128.0;
    const y = centerY + (v - 1.0) * (height * 0.2);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    x += sliceWidth;
  }
  ctx.stroke();

  ctx.restore();
}
