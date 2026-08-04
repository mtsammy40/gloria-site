import { describe, it, expect } from 'vitest';
import { resolveHeroVideoSource } from './video';

describe('resolveHeroVideoSource', () => {
  it('resolves youtube watch URLs to a muted, looping embed', () => {
    const result = resolveHeroVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(result.type).toBe('youtube');
    if (result.type !== 'youtube') throw new Error('unreachable');
    const embed = new URL(result.embedUrl);
    expect(embed.hostname).toBe('www.youtube-nocookie.com');
    expect(embed.pathname).toBe('/embed/dQw4w9WgXcQ');
    expect(embed.searchParams.get('autoplay')).toBe('1');
    expect(embed.searchParams.get('mute')).toBe('1');
    expect(embed.searchParams.get('loop')).toBe('1');
    expect(embed.searchParams.get('playlist')).toBe('dQw4w9WgXcQ');
  });

  it('resolves youtu.be short links', () => {
    const result = resolveHeroVideoSource('https://youtu.be/dQw4w9WgXcQ?si=abc');
    expect(result.type).toBe('youtube');
    if (result.type !== 'youtube') throw new Error('unreachable');
    expect(new URL(result.embedUrl).pathname).toBe('/embed/dQw4w9WgXcQ');
  });

  it('resolves youtube shorts links', () => {
    const result = resolveHeroVideoSource('https://www.youtube.com/shorts/dQw4w9WgXcQ');
    expect(result.type).toBe('youtube');
    if (result.type !== 'youtube') throw new Error('unreachable');
    expect(new URL(result.embedUrl).pathname).toBe('/embed/dQw4w9WgXcQ');
  });

  it('resolves vimeo URLs to a muted, looping background embed', () => {
    const result = resolveHeroVideoSource('https://vimeo.com/76979871');
    expect(result.type).toBe('vimeo');
    if (result.type !== 'vimeo') throw new Error('unreachable');
    const embed = new URL(result.embedUrl);
    expect(embed.hostname).toBe('player.vimeo.com');
    expect(embed.pathname).toBe('/video/76979871');
    expect(embed.searchParams.get('autoplay')).toBe('1');
    expect(embed.searchParams.get('muted')).toBe('1');
    expect(embed.searchParams.get('loop')).toBe('1');
    expect(embed.searchParams.get('background')).toBe('1');
  });

  it('falls back to treating anything else as a direct file URL', () => {
    const result = resolveHeroVideoSource('https://my-blob-store.public.blob.vercel-storage.com/hero.mp4');
    expect(result).toEqual({
      type: 'file',
      url: 'https://my-blob-store.public.blob.vercel-storage.com/hero.mp4',
    });
  });

  it('falls back to a file URL for unrecognized or malformed input', () => {
    expect(resolveHeroVideoSource('not-a-url')).toEqual({ type: 'file', url: 'not-a-url' });
  });
});
