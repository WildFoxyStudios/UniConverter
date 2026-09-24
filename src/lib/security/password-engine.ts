/**
 * Cryptographic Password & Passphrase Generator Engine
 * Generates high-entropy passwords, PINs, and Diceware passphrases client-side using Web Cryptography API
 */

export interface PasswordOptions {
  length: number;
  useUpper: boolean;
  useLower: boolean;
  useNumbers: boolean;
  useSymbols: boolean;
  excludeAmbiguous: boolean; // excludes 0, O, o, 1, l, I, |
}

export interface PassphraseOptions {
  wordCount: number;
  separator: string;
  capitalize: boolean;
  includeNumber: boolean;
}

export interface PasswordStrength {
  score: number; // 0 to 4
  label: 'Very Weak' | 'Weak' | 'Moderate' | 'Strong' | 'Very Strong';
  labelEs: 'Muy Débil' | 'Débil' | 'Moderada' | 'Fuerte' | 'Muy Fuerte';
  entropyBits: number;
  crackTime: string;
  crackTimeEs: string;
  color: string;
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?';
const AMBIGUOUS = /[0Oo1lI|]/g;

// Clean, memorable words for offline Diceware passphrase generation
export const MEMORABLE_WORDS: string[] = [
  'apple', 'anchor', 'beacon', 'breeze', 'bridge', 'castle', 'cedar', 'canyon',
  'clover', 'comet', 'crystal', 'delta', 'dolphin', 'dragon', 'echo', 'ember',
  'falcon', 'feather', 'forest', 'galaxy', 'glacier', 'harbor', 'haven', 'horizon',
  'island', 'jaguar', 'jungle', 'knight', 'lagoon', 'legend', 'lotus', 'meadow',
  'meteor', 'mountain', 'nebula', 'oasis', 'ocean', 'orchid', 'orbit', 'phoenix',
  'planet', 'prism', 'quasar', 'radiant', 'river', 'rocket', 'saffron', 'sapphire',
  'shadow', 'shield', 'silver', 'solstice', 'spark', 'summit', 'thunder', 'timber',
  'tornado', 'treasure', 'tundra', 'valley', 'velvet', 'vortex', 'voyage', 'whisper',
  'willow', 'zenith', 'zephyr', 'aurora', 'bamboo', 'cascade', 'cipher', 'cosmos',
  'dynamo', 'enigma', 'fossil', 'garnet', 'halcyon', 'infinity', 'jupiter', 'kinetic',
  'lantern', 'monarch', 'nautilus', 'obsidian', 'pyramid', 'quantum', 'redwood',
  'starlight', 'titan', 'uranium', 'valiant', 'vibrant', 'wildflower', 'zenon'
];

/**
 * Generates secure random integer in [0, max - 1]
 */
function secureRandomInt(max: number): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

/**
 * Generate standard character-set password
 */
export function generatePassword(options: Partial<PasswordOptions> = {}): string {
  const opts: PasswordOptions = {
    length: options.length ?? 16,
    useUpper: options.useUpper ?? true,
    useLower: options.useLower ?? true,
    useNumbers: options.useNumbers ?? true,
    useSymbols: options.useSymbols ?? true,
    excludeAmbiguous: options.excludeAmbiguous ?? false,
  };

  let charPool = '';
  if (opts.useUpper) charPool += UPPER;
  if (opts.useLower) charPool += LOWER;
  if (opts.useNumbers) charPool += NUMBERS;
  if (opts.useSymbols) charPool += SYMBOLS;

  if (opts.excludeAmbiguous) {
    charPool = charPool.replace(AMBIGUOUS, '');
  }

  if (!charPool) {
    charPool = LOWER + NUMBERS;
  }

  const length = Math.max(4, Math.min(128, opts.length));
  let result = '';

  // Guarantee at least one character from each enabled set
  const required: string[] = [];
  if (opts.useUpper) {
    const pool = opts.excludeAmbiguous ? UPPER.replace(AMBIGUOUS, '') : UPPER;
    required.push(pool[secureRandomInt(pool.length)]);
  }
  if (opts.useLower) {
    const pool = opts.excludeAmbiguous ? LOWER.replace(AMBIGUOUS, '') : LOWER;
    required.push(pool[secureRandomInt(pool.length)]);
  }
  if (opts.useNumbers) {
    const pool = opts.excludeAmbiguous ? NUMBERS.replace(AMBIGUOUS, '') : NUMBERS;
    required.push(pool[secureRandomInt(pool.length)]);
  }
  if (opts.useSymbols) {
    required.push(SYMBOLS[secureRandomInt(SYMBOLS.length)]);
  }

  for (let i = 0; i < length - required.length; i++) {
    result += charPool[secureRandomInt(charPool.length)];
  }

  // Insert required characters at random positions
  const fullArr = (result + required.join('')).split('');
  for (let i = fullArr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [fullArr[i], fullArr[j]] = [fullArr[j], fullArr[i]];
  }

  return fullArr.join('').slice(0, length);
}

/**
 * Generate numeric PIN
 */
export function generatePin(length: number = 6): string {
  const len = Math.max(4, Math.min(32, length));
  let pin = '';
  for (let i = 0; i < len; i++) {
    pin += NUMBERS[secureRandomInt(NUMBERS.length)];
  }
  return pin;
}

/**
 * Generate Diceware style memorable passphrase
 */
export function generatePassphrase(options: Partial<PassphraseOptions> = {}): string {
  const opts: PassphraseOptions = {
    wordCount: options.wordCount ?? 4,
    separator: options.separator ?? '-',
    capitalize: options.capitalize ?? true,
    includeNumber: options.includeNumber ?? false,
  };

  const count = Math.max(3, Math.min(12, opts.wordCount));
  const words: string[] = [];

  for (let i = 0; i < count; i++) {
    let word = MEMORABLE_WORDS[secureRandomInt(MEMORABLE_WORDS.length)];
    if (opts.capitalize) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
    }
    words.push(word);
  }

  if (opts.includeNumber) {
    const randomIdx = secureRandomInt(words.length);
    words[randomIdx] += String(secureRandomInt(99) + 1);
  }

  return words.join(opts.separator || '-');
}

/**
 * Calculates entropy and evaluates password strength
 */
export function calculatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return {
      score: 0,
      label: 'Very Weak',
      labelEs: 'Muy Débil',
      entropyBits: 0,
      crackTime: 'Instant',
      crackTimeEs: 'Instantáneo',
      color: 'text-red-500',
    };
  }

  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;

  if (poolSize === 0) poolSize = 10;

  const entropyBits = Math.round(password.length * Math.log2(poolSize));

  if (entropyBits < 36) {
    return {
      score: 1,
      label: 'Very Weak',
      labelEs: 'Muy Débil',
      entropyBits,
      crackTime: '< 1 second',
      crackTimeEs: '< 1 segundo',
      color: 'text-red-500',
    };
  } else if (entropyBits < 56) {
    return {
      score: 2,
      label: 'Weak',
      labelEs: 'Débil',
      entropyBits,
      crackTime: 'A few minutes',
      crackTimeEs: 'Unos minutos',
      color: 'text-amber-500',
    };
  } else if (entropyBits < 80) {
    return {
      score: 3,
      label: 'Moderate',
      labelEs: 'Moderada',
      entropyBits,
      crackTime: 'Several months',
      crackTimeEs: 'Varios meses',
      color: 'text-yellow-400',
    };
  } else if (entropyBits < 110) {
    return {
      score: 4,
      label: 'Strong',
      labelEs: 'Fuerte',
      entropyBits,
      crackTime: 'Thousands of years',
      crackTimeEs: 'Miles de años',
      color: 'text-emerald-400',
    };
  } else {
    return {
      score: 4,
      label: 'Very Strong',
      labelEs: 'Muy Fuerte',
      entropyBits,
      crackTime: 'Centuries / Uncrackable',
      crackTimeEs: 'Siglos / Inquebrantable',
      color: 'text-teal-400',
    };
  }
}
