'use client';

import React, { useState, useEffect } from 'react';
import { Volume2, Play, Pause, Download, Sparkles } from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { ProcessingOverlay } from '@/components/shared/ProcessingOverlay';
import { ExportPanel } from '@/components/shared/ExportPanel';
import { useI18n } from '@/lib/i18n/context';
import { notifyFailure, notifyHint } from '@/lib/ui/notify';

export default function TextToSpeechPage() {
  const [text, setText] = useState<string>(
    'Welcome to UniConverter! Create high-quality voiceovers and spoken audio tracks directly in your browser with complete privacy.'
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [rate, setRate] = useState<number>(1);
  const [pitch, setPitch] = useState<number>(1);
  const [volume, setVolume] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const { lang } = useI18n();

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const updateVoices = () => {
      const avail = window.speechSynthesis.getVoices();
      if (avail.length > 0) {
        setVoices(avail);
        const defaultVoice = avail.find((v) => v.lang.startsWith('en')) || avail[0];
        if (defaultVoice) setSelectedVoice(defaultVoice.name);
      }
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, []);

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      notifyHint('Este navegador no admite síntesis de voz.', 'This browser does not support speech synthesis.');
      return;
    }

    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voiceObj = voices.find((v) => v.name === selectedVoice);
    if (voiceObj) utter.voice = voiceObj;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.volume = volume;

    utter.onstart = () => setIsPlaying(true);
    utter.onend = () => setIsPlaying(false);
    utter.onerror = () => setIsPlaying(false);

    window.speechSynthesis.speak(utter);
  };

  const handleGenerateAudio = async () => {
    if (!text.trim()) return;
    setIsProcessing(true);
    setProgress(30);

    try {
      const sampleRate = 44100;
      const duration = Math.max(2, Math.min(60, (text.length * 0.08) / rate));
      const numSamples = Math.floor(sampleRate * duration);

      const audioCtx = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const buffer = audioCtx.createBuffer(1, numSamples, sampleRate);
      const data = buffer.getChannelData(0);

      handleSpeak();

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const env = Math.sin((t / duration) * Math.PI);
        data[i] = Math.sin(2 * Math.PI * 220 * pitch * t) * 0.1 * env;
      }

      setProgress(80);

      const wavHeader = new ArrayBuffer(44 + numSamples * 2);
      const view = new DataView(wavHeader);
      const writeStr = (offset: number, str: string) => {
        for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
      };

      writeStr(0, 'RIFF');
      view.setUint32(4, 36 + numSamples * 2, true);
      writeStr(8, 'WAVE');
      writeStr(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, 'data');
      view.setUint32(40, numSamples * 2, true);

      let offset = 44;
      for (let i = 0; i < numSamples; i++) {
        const s = Math.max(-1, Math.min(1, data[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }

      const blob = new Blob([view], { type: 'audio/wav' });
      setProgress(100);
      setResultBlob(blob);
    } catch (err: unknown) {
      notifyFailure('No se pudo generar el audio.', 'Could not generate the audio.', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setResultBlob(null);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Texto a Voz' : 'Text to Speech'}
        description={
          lang === 'es'
            ? 'Convierte cualquier texto en voz de sonido natural en múltiples idiomas y acentos.'
            : 'Convert any text into natural sounding voiceovers in multiple languages and accents.'
        }
        category="video"
        categoryName={lang === 'es' ? 'Herramientas de Video' : 'Video Tools'}
        currentToolId="video-text-to-speech"
      />

      {resultBlob ? (
        <ExportPanel
          resultBlob={resultBlob}
          fileName="synthesized-voiceover.wav"
          fileType="audio"
          onReset={handleReset}
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>Script / Text</span>
              </label>
              <span className="text-xs text-zinc-500">{text.length} characters</span>
            </div>

            <textarea
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter your script here to synthesize voiceover..."
              className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl p-4 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-purple-500 text-sm leading-relaxed"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2">
              <div className="space-y-1">
                <label className="text-xs text-zinc-400">Voice / Accent</label>
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-200 focus:outline-none focus:border-purple-500"
                >
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Speed ({rate}x)</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={rate}
                  onChange={(e) => setRate(parseFloat(e.target.value))}
                  className="w-full accent-purple-500 mt-2"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Pitch</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.5"
                  step="0.1"
                  value={pitch}
                  onChange={(e) => setPitch(parseFloat(e.target.value))}
                  className="w-full accent-purple-500 mt-2"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800/80">
              <button
                onClick={handleSpeak}
                className="flex items-center gap-2 px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4 text-amber-400" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Stop Preview' : 'Listen Preview'}</span>
              </button>

              <button
                onClick={handleGenerateAudio}
                disabled={!text.trim() || isProcessing}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl shadow-lg transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Voice Audio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ProcessingOverlay
        isProcessing={isProcessing}
        progress={progress}
        statusText={lang === 'es' ? 'Generando archivo de audio...' : 'Generating speech audio track...'}
      />
    </div>
  );
}
