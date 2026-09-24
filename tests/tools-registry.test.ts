import { describe, it, expect } from 'vitest';
import { TOOLS, CATEGORIES, getToolsByCategory, getToolById, detectToolsForFile } from '@/lib/tools-registry';

describe('Tools Registry Suite', () => {
  it('should have all 5 primary categories defined with bilingual metadata', () => {
    expect(CATEGORIES.length).toBe(5);
    const catIds = CATEGORIES.map((c) => c.id);
    expect(catIds).toContain('video');
    expect(catIds).toContain('audio');
    expect(catIds).toContain('pdf');
    expect(catIds).toContain('converters');
    expect(catIds).toContain('utilities');

    CATEGORIES.forEach((cat) => {
      expect(cat.title).toBeTruthy();
      expect(cat.titleEs).toBeTruthy();
      expect(cat.description).toBeTruthy();
      expect(cat.descriptionEs).toBeTruthy();
    });
  });

  it('should have all 75 registered tools in UniConverter suite', () => {
    expect(TOOLS.length).toBe(75);
  });

  it('should have unique IDs across all tools', () => {
    const ids = TOOLS.map((t) => t.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it('every tool must have valid bilingual name, description, category, and path', () => {
    TOOLS.forEach((tool) => {
      expect(tool.id).toBeTruthy();
      expect(tool.name).toBeTruthy();
      expect(tool.nameEs).toBeTruthy();
      expect(tool.description).toBeTruthy();
      expect(tool.descriptionEs).toBeTruthy();
      expect(['video', 'audio', 'pdf', 'converters', 'utilities']).toContain(tool.category);
      expect(tool.path.startsWith('/')).toBe(true);
      expect(Array.isArray(tool.keywords)).toBe(true);
      expect(tool.keywords.length).toBeGreaterThan(0);
    });
  });

  it('should retrieve tools by category correctly', () => {
    const videoTools = getToolsByCategory('video');
    const audioTools = getToolsByCategory('audio');
    const pdfTools = getToolsByCategory('pdf');
    const convTools = getToolsByCategory('converters');
    const utilTools = getToolsByCategory('utilities');

    expect(videoTools.length).toBeGreaterThanOrEqual(15);
    expect(audioTools.length).toBeGreaterThanOrEqual(8);
    expect(pdfTools.length).toBeGreaterThanOrEqual(12);
    expect(convTools.length).toBeGreaterThanOrEqual(1);
    expect(utilTools.length).toBeGreaterThanOrEqual(2);
  });

  it('should retrieve individual tool by id correctly', () => {
    const trim = getToolById('video-trim');
    expect(trim).toBeDefined();
    expect(trim?.name).toBe('Trim Video');

    const cutter = getToolById('audio-cutter');
    expect(cutter).toBeDefined();
    expect(cutter?.name).toBe('Audio Cutter & Trim');

    const mergePdf = getToolById('pdf-merge');
    expect(mergePdf).toBeDefined();
    expect(mergePdf?.name).toBe('Merge PDF');

    const bpmFinder = getToolById('audio-bpm-finder');
    expect(bpmFinder).toBeDefined();

    const pdfMeta = getToolById('pdf-metadata');
    expect(pdfMeta).toBeDefined();

    const exifRemover = getToolById('exif-remover');
    expect(exifRemover).toBeDefined();

    const pwdGen = getToolById('password-generator');
    expect(pwdGen).toBeDefined();

    const barcodeGen = getToolById('barcode-generator');
    expect(barcodeGen).toBeDefined();

    const chromaKey = getToolById('video-chroma-key');
    expect(chromaKey).toBeDefined();

    const bgRemover = getToolById('background-remover');
    expect(bgRemover).toBeDefined();

    const wmRemover = getToolById('watermark-remover');
    expect(wmRemover).toBeDefined();
  });

  it('should detect and suggest tools based on file mime type and extension', () => {
    // Video detection
    const videoFile = { name: 'sample.mp4', type: 'video/mp4' } as File;
    const videoSuggestions = detectToolsForFile(videoFile);
    expect(videoSuggestions.length).toBeGreaterThan(0);
    expect(videoSuggestions.some((t) => t.category === 'video')).toBe(true);

    // Audio detection
    const audioFile = { name: 'song.mp3', type: 'audio/mpeg' } as File;
    const audioSuggestions = detectToolsForFile(audioFile);
    expect(audioSuggestions.length).toBeGreaterThan(0);
    expect(audioSuggestions.some((t) => t.category === 'audio')).toBe(true);

    // PDF detection
    const pdfFile = { name: 'document.pdf', type: 'application/pdf' } as File;
    const pdfSuggestions = detectToolsForFile(pdfFile);
    expect(pdfSuggestions.length).toBeGreaterThan(0);
    expect(pdfSuggestions.some((t) => t.category === 'pdf')).toBe(true);

    // ZIP detection
    const zipFile = { name: 'archive.zip', type: 'application/zip' } as File;
    const zipSuggestions = detectToolsForFile(zipFile);
    expect(zipSuggestions.length).toBeGreaterThan(0);
    expect(zipSuggestions.some((t) => t.id === 'archive-extractor')).toBe(true);
  });
});
