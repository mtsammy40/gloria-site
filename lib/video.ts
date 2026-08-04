/**
 * Resolves a user-supplied "hero video" URL into a playable source.
 *
 * YouTube and Vimeo links are pages, not media files — a native <video> tag
 * can't play or autoplay them. They need to go through each platform's
 * <iframe> embed player instead. Anything else is assumed to be a direct
 * video file URL (e.g. an .mp4 hosted on Vercel Blob) for the <video> tag.
 */
export type HeroVideoSource =
  | { type: 'youtube'; embedUrl: string }
  | { type: 'vimeo'; embedUrl: string }
  | { type: 'file'; url: string };

export function resolveHeroVideoSource(rawUrl: string): HeroVideoSource {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { type: 'file', url: rawUrl };
  }

  const host = parsed.hostname.replace(/^www\.|^m\./, '');

  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = extractYouTubeId(parsed, host);
    if (id) return { type: 'youtube', embedUrl: buildYouTubeEmbedUrl(id) };
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = extractVimeoId(parsed);
    if (id) return { type: 'vimeo', embedUrl: buildVimeoEmbedUrl(id) };
  }

  return { type: 'file', url: rawUrl };
}

function extractYouTubeId(url: URL, host: string): string | null {
  if (host === 'youtu.be') {
    return url.pathname.slice(1).split('/')[0] || null;
  }
  const embedMatch = url.pathname.match(/^\/(embed|shorts)\/([a-zA-Z0-9_-]{11})/);
  if (embedMatch) return embedMatch[2];

  return url.searchParams.get('v');
}

function extractVimeoId(url: URL): string | null {
  const match = url.pathname.match(/(\d+)/);
  return match ? match[1] : null;
}

function buildYouTubeEmbedUrl(id: string): string {
  const embed = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
  embed.searchParams.set('autoplay', '1');
  embed.searchParams.set('mute', '1');
  embed.searchParams.set('loop', '1');
  embed.searchParams.set('playlist', id);
  embed.searchParams.set('controls', '0');
  embed.searchParams.set('modestbranding', '1');
  embed.searchParams.set('playsinline', '1');
  embed.searchParams.set('rel', '0');
  embed.searchParams.set('disablekb', '1');
  return embed.toString();
}

function buildVimeoEmbedUrl(id: string): string {
  const embed = new URL(`https://player.vimeo.com/video/${id}`);
  embed.searchParams.set('autoplay', '1');
  embed.searchParams.set('muted', '1');
  embed.searchParams.set('loop', '1');
  embed.searchParams.set('background', '1');
  embed.searchParams.set('controls', '0');
  return embed.toString();
}
