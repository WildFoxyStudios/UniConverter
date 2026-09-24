/**
 * Subtitles Engine for Client-Side Subtitle Editing, Parsing, Formatting and Export
 * Supports SRT, WebVTT, and Canvas overlay rendering
 */

export interface SubtitleCue {
  id: string;
  startTime: number; // in seconds
  endTime: number;   // in seconds
  text: string;
}

export interface SubtitleStyle {
  fontSize: number;       // e.g. 24
  fontColor: string;      // e.g. '#ffffff'
  backgroundColor: string;// e.g. 'rgba(0, 0, 0, 0.75)'
  position: 'bottom' | 'top' | 'middle';
  fontWeight: 'normal' | 'bold';
}

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontSize: 24,
  fontColor: '#ffffff',
  backgroundColor: 'rgba(0, 0, 0, 0.75)',
  position: 'bottom',
  fontWeight: 'bold',
};

/**
 * Format seconds into SRT (HH:MM:SS,mmm) or VTT (HH:MM:SS.mmm)
 */
export function formatTimestamp(seconds: number, format: 'srt' | 'vtt' = 'srt'): string {
  const safeSeconds = Math.max(0, isNaN(seconds) ? 0 : seconds);
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = Math.floor(safeSeconds % 60);
  const ms = Math.min(999, Math.round(((safeSeconds - Math.floor(safeSeconds)) * 1000)));

  const pad2 = (n: number) => n.toString().padStart(2, '0');
  const pad3 = (n: number) => n.toString().padStart(3, '0');

  const separator = format === 'srt' ? ',' : '.';
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}${separator}${pad3(ms)}`;
}

/**
 * Parse timestamp string (HH:MM:SS,mmm or HH:MM:SS.mmm or MM:SS.mmm) into seconds
 */
export function parseTimestamp(timeStr: string): number {
  const clean = timeStr.trim().replace(',', '.');
  const parts = clean.split(':');

  if (parts.length === 3) {
    const hrs = parseFloat(parts[0]) || 0;
    const mins = parseFloat(parts[1]) || 0;
    const secs = parseFloat(parts[2]) || 0;
    return hrs * 3600 + mins * 60 + secs;
  } else if (parts.length === 2) {
    const mins = parseFloat(parts[0]) || 0;
    const secs = parseFloat(parts[1]) || 0;
    return mins * 60 + secs;
  }
  return parseFloat(clean) || 0;
}

/**
 * Parse an SRT string into SubtitleCue items
 */
export function parseSrt(srtContent: string): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  const normalized = srtContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.trim().split(/\n\s*\n/);

  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i].trim().split('\n');
    if (lines.length < 2) continue;

    // Check if line 0 is a number index or a timestamp
    let timeIndex = 1;
    if (lines[0].includes('-->')) {
      timeIndex = 0;
    }

    const timeLine = lines[timeIndex];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const [startStr, endStr] = timeLine.split('-->');
    const startTime = parseTimestamp(startStr);
    const endTime = parseTimestamp(endStr);

    const text = lines.slice(timeIndex + 1).join('\n').trim();

    if (text) {
      cues.push({
        id: `cue-${i + 1}-${Date.now()}`,
        startTime,
        endTime: Math.max(startTime + 0.5, endTime),
        text,
      });
    }
  }

  return cues;
}

/**
 * Parse a WebVTT string into SubtitleCue items
 */
export function parseVtt(vttContent: string): SubtitleCue[] {
  // Strip WEBVTT header and comments
  const clean = vttContent.replace(/^WEBVTT[^\n]*\n+/i, '');
  return parseSrt(clean);
}

/**
 * Export SubtitleCue array to SRT formatted string
 */
export function generateSrt(cues: SubtitleCue[]): string {
  const sorted = [...cues].sort((a, b) => a.startTime - b.startTime);
  return sorted
    .map((cue, idx) => {
      const start = formatTimestamp(cue.startTime, 'srt');
      const end = formatTimestamp(cue.endTime, 'srt');
      return `${idx + 1}\n${start} --> ${end}\n${cue.text.trim()}\n`;
    })
    .join('\n');
}

/**
 * Export SubtitleCue array to WebVTT formatted string
 */
export function generateVtt(cues: SubtitleCue[]): string {
  const sorted = [...cues].sort((a, b) => a.startTime - b.startTime);
  const cuesText = sorted
    .map((cue, idx) => {
      const start = formatTimestamp(cue.startTime, 'vtt');
      const end = formatTimestamp(cue.endTime, 'vtt');
      return `${idx + 1}\n${start} --> ${end}\n${cue.text.trim()}\n`;
    })
    .join('\n');

  return `WEBVTT\n\n${cuesText}`;
}

/**
 * Find the active cue at a specific time in seconds
 */
export function getActiveCue(cues: SubtitleCue[], currentTime: number): SubtitleCue | undefined {
  return cues.find((c) => currentTime >= c.startTime && currentTime <= c.endTime);
}

/**
 * Render subtitle text overlay onto a canvas context
 */
export function renderSubtitleOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cueText: string | null,
  style: SubtitleStyle = DEFAULT_SUBTITLE_STYLE
) {
  if (!cueText) return;

  ctx.save();
  ctx.font = `${style.fontWeight} ${style.fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = cueText.split('\n');
  const lineHeight = style.fontSize * 1.35;
  const totalHeight = lines.length * lineHeight;

  let startY: number;
  if (style.position === 'top') {
    startY = style.fontSize * 2;
  } else if (style.position === 'middle') {
    startY = height / 2 - totalHeight / 2 + lineHeight / 2;
  } else {
    // bottom default
    startY = height - (totalHeight + style.fontSize * 1.5);
  }

  // Draw background pill / banner for each line
  lines.forEach((line, index) => {
    const textWidth = ctx.measureText(line).width;
    const paddingX = style.fontSize * 0.6;
    const paddingY = style.fontSize * 0.3;
    const currentY = startY + index * lineHeight;

    if (style.backgroundColor && style.backgroundColor !== 'transparent') {
      ctx.fillStyle = style.backgroundColor;
      const rx = width / 2 - textWidth / 2 - paddingX;
      const ry = currentY - lineHeight / 2 + paddingY / 2;
      const rw = textWidth + paddingX * 2;
      const rh = lineHeight - paddingY / 2;
      const radius = 6;

      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(rx, ry, rw, rh, radius) : ctx.rect(rx, ry, rw, rh);
      ctx.fill();
    }

    ctx.fillStyle = style.fontColor;
    ctx.fillText(line, width / 2, currentY);
  });

  ctx.restore();
}
