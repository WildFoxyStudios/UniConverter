import { describe, expect, it } from 'vitest';
import { fileMatchesAccept, describeAccept } from '@/lib/browser/file-accept';

describe('fileMatchesAccept', () => {
  it('matches extensions, wildcards and exact MIME types', () => {
    expect(fileMatchesAccept({ name: 'a.MP4', type: '' }, 'video/*,.mp4')).toBe(true);
    expect(fileMatchesAccept({ name: 'a.bin', type: 'video/webm' }, 'video/*')).toBe(true);
    expect(fileMatchesAccept({ name: 'a.pdf', type: 'application/pdf' }, ['application/pdf'])).toBe(true);
    expect(fileMatchesAccept({ name: 'a.txt', type: 'text/plain' }, 'application/pdf,.pdf')).toBe(false);
  });
  it('accepts everything when no rule is given', () => {
    expect(fileMatchesAccept({ name: 'x', type: '' }, undefined)).toBe(true);
  });
  it('describes extensions for messages', () => {
    expect(describeAccept('video/*,.mp4,.webm')).toBe('MP4, WEBM');
  });
});

import { nameForBlobType } from '@/lib/browser/file-accept';

describe('nameForBlobType', () => {
  it('fixes mismatched media extensions', () => {
    expect(nameForBlobType('clip.mp4', 'video/webm;codecs=vp9')).toBe('clip.webm');
    expect(nameForBlobType('clip.mov', 'video/mp4')).toBe('clip.mp4');
    expect(nameForBlobType('photo.jpeg', 'image/jpeg')).toBe('photo.jpeg');
    expect(nameForBlobType('report.final', 'application/pdf')).toBe('report.final');
    expect(nameForBlobType('blob', 'audio/wav')).toBe('blob.wav');
    expect(nameForBlobType('x.bin', '')).toBe('x.bin');
  });
});
