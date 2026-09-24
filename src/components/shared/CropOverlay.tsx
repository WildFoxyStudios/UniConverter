'use client';

import React, { useState, useRef, useEffect } from 'react';

export interface CropRect {
  x: number; // 0..1 normalized
  y: number;
  width: number;
  height: number;
}

interface CropOverlayProps {
  crop: CropRect;
  onChange: (newCrop: CropRect) => void;
  aspectRatioPreset: 'free' | '16:9' | '9:16' | '1:1' | '4:5';
}

export function CropOverlay({
  crop,
  onChange,
  aspectRatioPreset: _aspectRatioPreset,
}: CropOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeHandle, setActiveHandle] = useState<string | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number; initialCrop: CropRect } | null>(null);

  const startDrag = (clientX: number, clientY: number, handle: string) => {
    setActiveHandle(handle);
    dragStartRef.current = {
      clientX,
      clientY,
      initialCrop: { ...crop },
    };
  };

  const handleMouseDown = (e: React.MouseEvent, handle: string) => {
    e.preventDefault();
    e.stopPropagation();
    startDrag(e.clientX, e.clientY, handle);
  };

  const handleTouchStart = (e: React.TouchEvent, handle: string) => {
    const touch = e.touches[0];
    if (!touch) return;
    e.stopPropagation();
    startDrag(touch.clientX, touch.clientY, handle);
  };

  useEffect(() => {
    const updateDrag = (clientX: number, clientY: number) => {
      if (!activeHandle || !dragStartRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const deltaX = (clientX - dragStartRef.current.clientX) / rect.width;
      const deltaY = (clientY - dragStartRef.current.clientY) / rect.height;
      const init = dragStartRef.current.initialCrop;

      const newCrop = { ...init };

      if (activeHandle === 'move') {
        newCrop.x = Math.max(0, Math.min(1 - init.width, init.x + deltaX));
        newCrop.y = Math.max(0, Math.min(1 - init.height, init.y + deltaY));
      } else if (activeHandle === 'se') {
        newCrop.width = Math.max(0.1, Math.min(1 - init.x, init.width + deltaX));
        newCrop.height = Math.max(0.1, Math.min(1 - init.y, init.height + deltaY));
      } else if (activeHandle === 'sw') {
        const potentialW = init.width - deltaX;
        if (potentialW >= 0.1 && init.x + deltaX >= 0) {
          newCrop.x = init.x + deltaX;
          newCrop.width = potentialW;
        }
        newCrop.height = Math.max(0.1, Math.min(1 - init.y, init.height + deltaY));
      } else if (activeHandle === 'ne') {
        newCrop.width = Math.max(0.1, Math.min(1 - init.x, init.width + deltaX));
        const potentialH = init.height - deltaY;
        if (potentialH >= 0.1 && init.y + deltaY >= 0) {
          newCrop.y = init.y + deltaY;
          newCrop.height = potentialH;
        }
      } else if (activeHandle === 'nw') {
        const potentialW = init.width - deltaX;
        const potentialH = init.height - deltaY;
        if (potentialW >= 0.1 && init.x + deltaX >= 0) {
          newCrop.x = init.x + deltaX;
          newCrop.width = potentialW;
        }
        if (potentialH >= 0.1 && init.y + deltaY >= 0) {
          newCrop.y = init.y + deltaY;
          newCrop.height = potentialH;
        }
      }

      onChange(newCrop);
    };

    const handleMouseMove = (e: MouseEvent) => {
      updateDrag(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) updateDrag(touch.clientX, touch.clientY);
    };

    const handleEnd = () => {
      setActiveHandle(null);
      dragStartRef.current = null;
    };

    if (activeHandle) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleEnd);
      window.addEventListener('touchcancel', handleEnd);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
    };
  }, [activeHandle, onChange]);

  const leftPct = `${crop.x * 100}%`;
  const topPct = `${crop.y * 100}%`;
  const widthPct = `${crop.width * 100}%`;
  const heightPct = `${crop.height * 100}%`;

  return (
    <div ref={containerRef} className="absolute inset-0 pointer-events-auto select-none overflow-hidden">
      {/* Darkened mask around the crop area */}
      <div
        className="absolute top-0 left-0 right-0 bg-black/60 pointer-events-none"
        style={{ height: topPct }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 bg-black/60 pointer-events-none"
        style={{ height: `${(1 - (crop.y + crop.height)) * 100}%` }}
      />
      <div
        className="absolute left-0 bg-black/60 pointer-events-none"
        style={{
          top: topPct,
          height: heightPct,
          width: leftPct,
        }}
      />
      <div
        className="absolute right-0 bg-black/60 pointer-events-none"
        style={{
          top: topPct,
          height: heightPct,
          width: `${(1 - (crop.x + crop.width)) * 100}%`,
        }}
      />

      {/* The Active Crop Box */}
      <div
        onMouseDown={(e) => handleMouseDown(e, 'move')}
        onTouchStart={(e) => handleTouchStart(e, 'move')}
        style={{
          left: leftPct,
          top: topPct,
          width: widthPct,
          height: heightPct,
        }}
        className="absolute border-2 border-indigo-400 shadow-2xl cursor-move box-border touch-none"
      >
        {/* Grid Rule of Thirds lines */}
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
          <div className="border-r border-b border-indigo-300/60" />
          <div className="border-r border-b border-indigo-300/60" />
          <div className="border-b border-indigo-300/60" />
          <div className="border-r border-b border-indigo-300/60" />
          <div className="border-r border-b border-indigo-300/60" />
          <div className="border-b border-indigo-300/60" />
          <div className="border-r border-indigo-300/60" />
          <div className="border-r border-indigo-300/60" />
          <div />
        </div>

        {/* Resize Handles on corners with large touch targets */}
        <div
          onMouseDown={(e) => handleMouseDown(e, 'nw')}
          onTouchStart={(e) => handleTouchStart(e, 'nw')}
          className="absolute -top-3 -left-3 w-6 h-6 flex items-center justify-center cursor-nwse-resize z-10"
        >
          <div className="w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-full shadow-md" />
        </div>
        <div
          onMouseDown={(e) => handleMouseDown(e, 'ne')}
          onTouchStart={(e) => handleTouchStart(e, 'ne')}
          className="absolute -top-3 -right-3 w-6 h-6 flex items-center justify-center cursor-nesw-resize z-10"
        >
          <div className="w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-full shadow-md" />
        </div>
        <div
          onMouseDown={(e) => handleMouseDown(e, 'sw')}
          onTouchStart={(e) => handleTouchStart(e, 'sw')}
          className="absolute -bottom-3 -left-3 w-6 h-6 flex items-center justify-center cursor-nesw-resize z-10"
        >
          <div className="w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-full shadow-md" />
        </div>
        <div
          onMouseDown={(e) => handleMouseDown(e, 'se')}
          onTouchStart={(e) => handleTouchStart(e, 'se')}
          className="absolute -bottom-3 -right-3 w-6 h-6 flex items-center justify-center cursor-nwse-resize z-10"
        >
          <div className="w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-full shadow-md" />
        </div>

        {/* Center label with current dimensions */}
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-mono text-zinc-200 pointer-events-none">
          {Math.round(crop.width * 100)}% × {Math.round(crop.height * 100)}%
        </div>
      </div>
    </div>
  );
}
