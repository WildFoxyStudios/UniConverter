'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { formatTime, getAudioContext } from '@/lib/audio/audio-engine';

interface WaveformCanvasProps {
  audioBuffer: AudioBuffer;
  startTime: number;
  endTime: number;
  onRangeChange: (start: number, end: number) => void;
  fadeInSec?: number;
  fadeOutSec?: number;
}

export function WaveformCanvas({
  audioBuffer,
  startTime,
  endTime,
  onRangeChange,
  fadeInSec = 0,
  fadeOutSec = 0,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(startTime);
  const [zoomLevel, setZoomLevel] = useState(1); // 1x, 2x, 4x
  const [draggingHandle, setDraggingHandle] = useState<'start' | 'end' | 'playhead' | null>(null);

  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackStartTimeRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(startTime);
  const animFrameRef = useRef<number | null>(null);

  const duration = audioBuffer.duration;

  // Extract peak data for canvas rendering
  const getPeaks = useCallback((width: number): { min: number[]; max: number[] } => {
    const rawData = audioBuffer.getChannelData(0);
    const step = Math.ceil(rawData.length / width);
    const min: number[] = [];
    const max: number[] = [];

    for (let i = 0; i < width; i++) {
      const start = i * step;
      let minVal = 1.0;
      let maxVal = -1.0;

      for (let j = 0; j < step; j++) {
        const datum = rawData[start + j];
        if (datum < minVal) minVal = datum;
        if (datum > maxVal) maxVal = datum;
      }
      min.push(minVal);
      max.push(maxVal);
    }
    return { min, max };
  }, [audioBuffer]);

  // Redraw canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerY = height / 2;

    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = '#0f0f13';
    ctx.fillRect(0, 0, width, height);

    // Grid lines / second markers
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1;
    const numMarkers = 10 * zoomLevel;
    for (let i = 0; i <= numMarkers; i++) {
      const x = (i / numMarkers) * width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const { min, max } = getPeaks(width);

    // Draw waveform bars
    const startX = (startTime / duration) * width;
    const endX = (endTime / duration) * width;
    const playheadX = (currentTime / duration) * width;

    for (let i = 0; i < width; i++) {
      const isSelected = i >= startX && i <= endX;

      const barHeight = Math.max(2, (max[i] - min[i]) * centerY * 0.9);
      const y = centerY - barHeight / 2;

      if (isSelected) {
        // Gradient for selected region
        const grad = ctx.createLinearGradient(0, centerY - barHeight / 2, 0, centerY + barHeight / 2);
        grad.addColorStop(0, '#818cf8');
        grad.addColorStop(1, '#a855f7');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = '#3f3f46';
      }

      ctx.fillRect(i, y, 1, barHeight);
    }

    // Darken unselected regions
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, startX, height);
    ctx.fillRect(endX, 0, width - endX, height);

    // Fade-in curve indicator
    if (fadeInSec > 0) {
      const fadeWidth = (fadeInSec / duration) * width;
      ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
      ctx.beginPath();
      ctx.moveTo(startX, height);
      ctx.lineTo(startX, 0);
      ctx.lineTo(startX + fadeWidth, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Fade-out curve indicator
    if (fadeOutSec > 0) {
      const fadeWidth = (fadeOutSec / duration) * width;
      ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
      ctx.beginPath();
      ctx.moveTo(endX, height);
      ctx.lineTo(endX, 0);
      ctx.lineTo(endX - fadeWidth, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Handles
    // Start Handle (Left)
    ctx.fillStyle = '#6366f1';
    ctx.fillRect(startX - 2, 0, 4, height);
    ctx.beginPath();
    ctx.arc(startX, 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(startX - 3, 9, 2, 6);
    ctx.fillRect(startX + 1, 9, 2, 6);

    // End Handle (Right)
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(endX - 2, 0, 4, height);
    ctx.beginPath();
    ctx.arc(endX, 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(endX - 3, 9, 2, 6);
    ctx.fillRect(endX + 1, 9, 2, 6);

    // Playhead line
    ctx.fillStyle = '#10b981';
    ctx.fillRect(playheadX - 1, 0, 2, height);
    ctx.beginPath();
    ctx.arc(playheadX, height - 10, 6, 0, Math.PI * 2);
    ctx.fill();
  }, [audioBuffer, startTime, endTime, currentTime, duration, zoomLevel, fadeInSec, fadeOutSec, getPeaks]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Resize canvas when container size changes with ResizeObserver
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current && canvasRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = Math.max(300, Math.floor(rect.width * zoomLevel));
        canvasRef.current.height = 160;
        draw();
      }
    };
    updateSize();

    if (containerRef.current && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        updateSize();
      });
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    } else {
      window.addEventListener('resize', updateSize);
      return () => window.removeEventListener('resize', updateSize);
    }
  }, [zoomLevel, draw]);

  // Audio Playback
  const stopAudio = useCallback(() => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // ignore
      }
      audioSourceRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const playAudio = useCallback(() => {
    stopAudio();
    const ctx = getAudioContext();

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    const gainNode = ctx.createGain();
    const playStart = currentTime >= endTime || currentTime < startTime ? startTime : currentTime;
    const playDuration = Math.max(0, endTime - playStart);

    const now = ctx.currentTime;
    // Calculate and apply fade-in
    if (fadeInSec > 0 && playStart < startTime + fadeInSec) {
      const initialFadeProgress = Math.max(0, (playStart - startTime) / fadeInSec);
      gainNode.gain.setValueAtTime(initialFadeProgress, now);
      const remainingFadeTime = (startTime + fadeInSec) - playStart;
      gainNode.gain.linearRampToValueAtTime(1.0, now + remainingFadeTime);
    } else {
      gainNode.gain.setValueAtTime(1.0, now);
    }

    // Calculate and apply fade-out
    if (fadeOutSec > 0) {
      const fadeOutStartTime = Math.max(now, now + (endTime - fadeOutSec - playStart));
      if (fadeOutStartTime > now) {
        gainNode.gain.setValueAtTime(1.0, fadeOutStartTime);
      }
      gainNode.gain.linearRampToValueAtTime(0.0001, now + playDuration);
    }

    source.connect(gainNode);
    gainNode.connect(ctx.destination);

    source.start(0, playStart, playDuration);
    audioSourceRef.current = source;
    playbackStartTimeRef.current = ctx.currentTime - playStart;
    setIsPlaying(true);

    const updateLoop = () => {
      const currentPos = ctx.currentTime - playbackStartTimeRef.current;
      if (currentPos >= endTime) {
        stopAudio();
        setCurrentTime(startTime);
        return;
      }
      setCurrentTime(currentPos);
      animFrameRef.current = requestAnimationFrame(updateLoop);
    };

    animFrameRef.current = requestAnimationFrame(updateLoop);

    source.onended = () => {
      stopAudio();
    };
  }, [audioBuffer, currentTime, startTime, endTime, fadeInSec, fadeOutSec, stopAudio]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pausedAtRef.current = currentTime;
      stopAudio();
    } else {
      playAudio();
    }
  }, [isPlaying, currentTime, stopAudio, playAudio]);

  // Keyboard shortcut: Spacebar to play/pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay]);

  // Mouse Interaction: Dragging handles or clicking to seek
  const handleMouseDown = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickedTime = (clickX / canvas.width) * duration;

    const startX = (startTime / duration) * canvas.width;
    const endX = (endTime / duration) * canvas.width;

    // Hit test handles (within 14px)
    if (Math.abs(clickX - startX) <= 14) {
      setDraggingHandle('start');
    } else if (Math.abs(clickX - endX) <= 14) {
      setDraggingHandle('end');
    } else {
      // Seek playhead
      stopAudio();
      const clamped = Math.max(startTime, Math.min(endTime, clickedTime));
      setCurrentTime(clamped);
      setDraggingHandle('playhead');
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingHandle || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const mouseX = Math.max(0, Math.min(canvas.width, e.clientX - rect.left));
    const targetTime = (mouseX / canvas.width) * duration;

    if (draggingHandle === 'start') {
      const newStart = Math.min(targetTime, endTime - 0.1);
      onRangeChange(Math.max(0, newStart), endTime);
      setCurrentTime(newStart);
    } else if (draggingHandle === 'end') {
      const newEnd = Math.max(targetTime, startTime + 0.1);
      onRangeChange(startTime, Math.min(duration, newEnd));
    } else if (draggingHandle === 'playhead') {
      const clamped = Math.max(startTime, Math.min(endTime, targetTime));
      setCurrentTime(clamped);
    }
  };

  const handleMouseUp = () => {
    setDraggingHandle(null);
  };

  // Touch handlers for mobile and tablet touchscreens
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clickX = touch.clientX - rect.left;
    const clickedTime = (clickX / canvas.width) * duration;

    const startX = (startTime / duration) * canvas.width;
    const endX = (endTime / duration) * canvas.width;

    if (Math.abs(clickX - startX) <= 24) {
      setDraggingHandle('start');
    } else if (Math.abs(clickX - endX) <= 24) {
      setDraggingHandle('end');
    } else {
      stopAudio();
      const clamped = Math.max(startTime, Math.min(endTime, clickedTime));
      setCurrentTime(clamped);
      setDraggingHandle('playhead');
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!draggingHandle || !canvasRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const touchX = Math.max(0, Math.min(canvas.width, touch.clientX - rect.left));
    const targetTime = (touchX / canvas.width) * duration;

    if (draggingHandle === 'start') {
      const newStart = Math.min(targetTime, endTime - 0.1);
      onRangeChange(Math.max(0, newStart), endTime);
      setCurrentTime(newStart);
    } else if (draggingHandle === 'end') {
      const newEnd = Math.max(targetTime, startTime + 0.1);
      onRangeChange(startTime, Math.min(duration, newEnd));
    } else if (draggingHandle === 'playhead') {
      const clamped = Math.max(startTime, Math.min(endTime, targetTime));
      setCurrentTime(clamped);
    }
  };

  const handleTouchEnd = () => {
    setDraggingHandle(null);
  };

  return (
    <div className="w-full select-none bg-zinc-950/80 rounded-2xl border border-zinc-800 p-3 sm:p-4 shadow-xl">
      {/* Waveform Viewport with horizontal scroll when zoomed */}
      <div
        ref={containerRef}
        className="w-full overflow-x-auto relative rounded-xl border border-zinc-850 cursor-crosshair no-scrollbar mb-4 touch-none"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          className="block w-full h-[140px] sm:h-[160px]"
        />
      </div>

      {/* Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-850">
        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            className="w-12 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 transition-transform active:scale-95 cursor-pointer"
            title="Reproducir / Pausar (Espacio)"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            onClick={() => {
              stopAudio();
              setCurrentTime(startTime);
            }}
            className="p-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors"
            title="Reiniciar a inicio de selección"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="font-mono text-sm">
            <span className="text-white font-bold">{formatTime(currentTime)}</span>
            <span className="text-zinc-500"> / {formatTime(duration)}</span>
          </div>
        </div>

        {/* Selection summary */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800">
            <span className="text-indigo-400">Inicio: </span>
            <span className="text-zinc-200">{formatTime(startTime)}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800">
            <span className="text-pink-400">Fin: </span>
            <span className="text-zinc-200">{formatTime(endTime)}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800">
            <span className="text-emerald-400">Duración: </span>
            <span className="text-zinc-200">{formatTime(endTime - startTime)}</span>
          </div>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          <button
            onClick={() => setZoomLevel((z) => Math.max(1, z - 1))}
            disabled={zoomLevel <= 1}
            className="p-2 rounded-lg text-zinc-400 hover:text-white disabled:opacity-30 transition-colors"
            title="Reducir zoom"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-zinc-400 px-2">{zoomLevel}x</span>
          <button
            onClick={() => setZoomLevel((z) => Math.min(4, z + 1))}
            disabled={zoomLevel >= 4}
            className="p-2 rounded-lg text-zinc-400 hover:text-white disabled:opacity-30 transition-colors"
            title="Aumentar zoom"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
