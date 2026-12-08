'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  Lock,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import {
  generatePassword,
  generatePin,
  generatePassphrase,
  calculatePasswordStrength,
  PasswordOptions,
  PassphraseOptions,
} from '@/lib/security/password-engine';
import { useI18n } from '@/lib/i18n/context';

type GeneratorMode = 'password' | 'pin' | 'passphrase';

export default function PasswordGeneratorPage() {
  const { lang } = useI18n();
  const [mode, setMode] = useState<GeneratorMode>('password');

  // Password options
  const [pwdOptions, setPwdOptions] = useState<PasswordOptions>({
    length: 16,
    useUpper: true,
    useLower: true,
    useNumbers: true,
    useSymbols: true,
    excludeAmbiguous: true,
  });

  // PIN options
  const [pinLength, setPinLength] = useState<number>(6);

  // Passphrase options
  const [passphraseOptions, setPassphraseOptions] = useState<PassphraseOptions>({
    wordCount: 4,
    separator: '-',
    capitalize: true,
    includeNumber: true,
  });

  const [generatedText, setGeneratedText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const regenerate = useCallback(() => {
    let result = '';
    if (mode === 'password') {
      result = generatePassword(pwdOptions);
    } else if (mode === 'pin') {
      result = generatePin(pinLength);
    } else {
      result = generatePassphrase(passphraseOptions);
    }
    setGeneratedText(result);
  }, [mode, pwdOptions, pinLength, passphraseOptions]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const handleCopy = () => {
    if (!generatedText) return;
    navigator.clipboard.writeText(generatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const strength = calculatePasswordStrength(generatedText);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Generador Criptográfico de Contraseñas' : 'Cryptographic Password Generator'}
        description={
          lang === 'es'
            ? 'Genera contraseñas aleatorias inquebrantables, códigos PIN y frases Diceware con cálculo de entropía y 100% privacidad en tu navegador.'
            : 'Generate uncrackable random passwords, PIN codes, and Diceware passphrases with client-side entropy calculation and zero server tracking.'
        }
        category="utilities"
        categoryName={lang === 'es' ? 'Utilidades' : 'Utilities'}
        currentToolId="password-generator"
      />

      <div className="glass-panel rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-zinc-800 shadow-2xl space-y-6">
        {/* Mode selector */}
        <div className="flex bg-zinc-950/80 p-1.5 rounded-2xl border border-zinc-850 max-w-md mx-auto">
          {(['password', 'pin', 'passphrase'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all capitalize cursor-pointer touch-manipulation min-h-[36px] ${
                mode === m
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {m === 'password'
                ? (lang === 'es' ? 'Contraseña' : 'Password')
                : m === 'pin'
                ? 'PIN'
                : (lang === 'es' ? 'Frase Diceware' : 'Passphrase')}
            </button>
          ))}
        </div>

        {/* Generated display box */}
        <div className="p-4 sm:p-6 bg-zinc-950/90 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="w-full truncate text-center sm:text-left">
            <span className="font-mono text-xl sm:text-2xl font-black text-white tracking-wider break-all select-all">
              {generatedText}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={regenerate}
              aria-label={lang === 'es' ? 'Regenerar contraseña' : 'Regenerate password'}
              className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-850 transition cursor-pointer touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              onClick={handleCopy}
              className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer touch-manipulation min-h-[44px] ${
                copied
                  ? 'bg-emerald-500 text-black'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? (lang === 'es' ? '¡Copiado!' : 'Copied!') : (lang === 'es' ? 'Copiar' : 'Copy')}
            </button>
          </div>
        </div>

        {/* Strength Meter */}
        <div className="p-4 bg-zinc-950/60 rounded-2xl border border-zinc-850 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400 font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              {lang === 'es' ? 'Fuerza de la clave:' : 'Strength:'}{' '}
              <span className={`font-bold ${strength.color}`}>
                {lang === 'es' ? strength.labelEs : strength.label}
              </span>
            </span>
            <span className="font-mono text-zinc-400 text-[11px]">
              {strength.entropyBits} bits ({lang === 'es' ? 'Tiempo estimado:' : 'Crack time:'}{' '}
              <strong className="text-white">{lang === 'es' ? strength.crackTimeEs : strength.crackTime}</strong>)
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden flex gap-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`flex-1 h-full transition-all duration-300 ${
                  strength.score >= step
                    ? strength.score === 1
                      ? 'bg-red-500'
                      : strength.score === 2
                      ? 'bg-amber-500'
                      : strength.score === 3
                      ? 'bg-yellow-400'
                      : 'bg-emerald-400'
                    : 'bg-zinc-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Mode Configuration Controls */}
        <div className="p-5 bg-zinc-950/40 rounded-2xl border border-zinc-850 space-y-5">
          {mode === 'password' && (
            <>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-semibold text-zinc-300">
                    {lang === 'es' ? 'Longitud de la contraseña' : 'Password Length'}
                  </label>
                  <span className="font-mono font-bold text-sm text-blue-400">{pwdOptions.length}</span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="64"
                  value={pwdOptions.length}
                  onChange={(e) => setPwdOptions({ ...pwdOptions, length: Number(e.target.value) })}
                  className="w-full accent-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={pwdOptions.useUpper}
                    onChange={(e) => setPwdOptions({ ...pwdOptions, useUpper: e.target.checked })}
                    className="accent-blue-500 rounded"
                  />
                  {lang === 'es' ? 'ABC (Mayúsculas)' : 'ABC (Uppercase)'}
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={pwdOptions.useLower}
                    onChange={(e) => setPwdOptions({ ...pwdOptions, useLower: e.target.checked })}
                    className="accent-blue-500 rounded"
                  />
                  {lang === 'es' ? 'abc (Minúsculas)' : 'abc (Lowercase)'}
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={pwdOptions.useNumbers}
                    onChange={(e) => setPwdOptions({ ...pwdOptions, useNumbers: e.target.checked })}
                    className="accent-blue-500 rounded"
                  />
                  {lang === 'es' ? '123 (Números)' : '123 (Numbers)'}
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={pwdOptions.useSymbols}
                    onChange={(e) => setPwdOptions({ ...pwdOptions, useSymbols: e.target.checked })}
                    className="accent-blue-500 rounded"
                  />
                  {lang === 'es' ? '!@#$ (Símbolos)' : '!@#$ (Symbols)'}
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer text-xs text-zinc-300 col-span-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={pwdOptions.excludeAmbiguous}
                    onChange={(e) => setPwdOptions({ ...pwdOptions, excludeAmbiguous: e.target.checked })}
                    className="accent-blue-500 rounded"
                  />
                  {lang === 'es' ? 'Evitar ambiguos (0, O, 1, l, I)' : 'Avoid ambiguous (0, O, 1, l, I)'}
                </label>
              </div>
            </>
          )}

          {mode === 'pin' && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold text-zinc-300">
                  {lang === 'es' ? 'Dígitos del PIN' : 'PIN Digits'}
                </label>
                <span className="font-mono font-bold text-sm text-blue-400">{pinLength}</span>
              </div>
              <input
                type="range"
                min="4"
                max="16"
                value={pinLength}
                onChange={(e) => setPinLength(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>
          )}

          {mode === 'passphrase' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-semibold text-zinc-300">
                    {lang === 'es' ? 'Cantidad de palabras' : 'Word Count'}
                  </label>
                  <span className="font-mono font-bold text-sm text-blue-400">{passphraseOptions.wordCount}</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="8"
                  value={passphraseOptions.wordCount}
                  onChange={(e) =>
                    setPassphraseOptions({ ...passphraseOptions, wordCount: Number(e.target.value) })
                  }
                  className="w-full accent-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={passphraseOptions.capitalize}
                    onChange={(e) =>
                      setPassphraseOptions({ ...passphraseOptions, capitalize: e.target.checked })
                    }
                    className="accent-blue-500 rounded"
                  />
                  {lang === 'es' ? 'Capitalizar palabras' : 'Capitalize words'}
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={passphraseOptions.includeNumber}
                    onChange={(e) =>
                      setPassphraseOptions({ ...passphraseOptions, includeNumber: e.target.checked })
                    }
                    className="accent-blue-500 rounded"
                  />
                  {lang === 'es' ? 'Incluir número' : 'Include number'}
                </label>
                <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between text-xs text-zinc-300">
                  <span>{lang === 'es' ? 'Separador:' : 'Separator:'}</span>
                  <select
                    value={passphraseOptions.separator}
                    onChange={(e) =>
                      setPassphraseOptions({ ...passphraseOptions, separator: e.target.value })
                    }
                    className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-white text-xs font-mono"
                  >
                    <option value="-">{lang === 'es' ? '- (Guion)' : '- (Hyphen)'}</option>
                    <option value=".">. (Punto)</option>
                    <option value="_">{lang === 'es' ? '_ (Guion bajo)' : '_ (Underscore)'}</option>
                    <option value=" ">Espacio</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
