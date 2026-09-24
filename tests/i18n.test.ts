import { describe, it, expect } from 'vitest';
import { translations } from '@/lib/i18n/context';

describe('i18n Internationalization Suite', () => {
  it('should have both English and Spanish dictionaries populated', () => {
    expect(translations.en).toBeDefined();
    expect(translations.es).toBeDefined();
    expect(Object.keys(translations.en).length).toBeGreaterThan(20);
    expect(Object.keys(translations.es).length).toBeGreaterThan(20);
  });

  it('all English keys should have a corresponding Spanish translation', () => {
    const enKeys = Object.keys(translations.en);
    const esKeys = new Set(Object.keys(translations.es));

    const missingInEs = enKeys.filter((k) => !esKeys.has(k));
    expect(missingInEs).toEqual([]);
  });

  it('all Spanish keys should have a corresponding English translation', () => {
    const esKeys = Object.keys(translations.es);
    const enKeys = new Set(Object.keys(translations.en));

    const missingInEn = esKeys.filter((k) => !enKeys.has(k));
    expect(missingInEn).toEqual([]);
  });

  it('critical navigation and action strings are correctly translated', () => {
    expect(translations.en['nav.video']).toBe('Video Tools');
    expect(translations.es['nav.video']).toBe('Herramientas de Video');

    expect(translations.en['nav.audio']).toBe('Audio Tools');
    expect(translations.es['nav.audio']).toBe('Herramientas de Audio');

    expect(translations.en['common.selectFile']).toBe('Choose File');
    expect(translations.es['common.selectFile']).toBe('Seleccionar Archivo');
  });
});
