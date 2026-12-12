import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getArtworkBySlug, getArtworkNeighbours } from '@/lib/content/artworks';
import type { ArtworkNeighbours } from '@/lib/content/artworks';
import { listAvailableProductsForArtwork } from '@/lib/content/products';
import type { ProductRow } from '@/lib/content/products';
import type { Metadata } from 'next';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const artwork = await getArtworkBySlug(db, slug);
    if (!artwork) return {};
    return {
      title: `${artwork.title} — Portfolio — Gloriah Mutheu Mwangangi`,
      description: artwork.description ?? `${artwork.title} by Gloriah Mutheu Mwangangi.`,
    };
  } catch {
    return {};
  }
}

export default async function ArtworkDetailPage({ params }: Props) {
  const { slug } = await params;

  let artwork: Awaited<ReturnType<typeof getArtworkBySlug>> = null;
  let neighbours: ArtworkNeighbours = { previous: null, next: null };
  let shopProducts: ProductRow[] = [];

  try {
    artwork = await getArtworkBySlug(db, slug);
    if (artwork) {
      [neighbours, shopProducts] = await Promise.all([
        getArtworkNeighbours(db, slug),
        listAvailableProductsForArtwork(db, artwork.id),
      ]);
    }
  } catch {
    // DB error
  }

  if (!artwork) notFound();

  const details = [artwork.medium, artwork.dimensions, artwork.year].filter(Boolean).join(' · ');

  return (
    <section className="bg-ivory min-h-screen">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-20">
        <Link
          href="/portfolio"
          className="inline-block font-sans text-xs uppercase tracking-widest text-obsidian/40 hover:text-obsidian mb-10 transition-colors"
        >
          ← Back to Portfolio
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-12 lg:gap-16">
          {/* Image — shown whole, at its natural proportions */}
          <div className="lg:sticky lg:top-10 self-start">
            {artwork.imageUrl ? (
              <div className="bg-obsidian/5 flex justify-center">
                <Image
                  src={artwork.imageUrl}
                  alt={artwork.title}
                  width={1600}
                  height={2000}
                  priority
                  className="w-auto h-auto max-w-full max-h-[85vh]"
                  sizes="(max-width: 1024px) 100vw, 60vw"
                />
              </div>
            ) : (
              <div className="aspect-[4/5] bg-obsidian/5 flex items-end p-6">
                <span className="font-display italic text-obsidian/20 text-sm">
                  Image coming soon
                </span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-3xl lg:text-4xl text-obsidian mb-3">
              {artwork.title}
            </h1>

            {details && (
              <p className="font-sans text-sm text-obsidian/50 mb-8 leading-relaxed">{details}</p>
            )}

            {artwork.description && (
              <div className="font-sans text-base text-obsidian/70 leading-relaxed whitespace-pre-line break-words">
                {artwork.description}
              </div>
            )}

            {shopProducts.length > 0 && (
              <div className="mt-10 pt-8 border-t border-mauve/20">
                <p className="font-sans text-xs uppercase tracking-widest text-mauve/60 mb-4">
                  Available in the Shop
                </p>
                <ul className="space-y-3">
                  {shopProducts.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/shop/${product.id}`}
                        className="group flex items-baseline justify-between gap-4 border border-obsidian/10 hover:border-mauve px-5 py-4 transition-colors"
                      >
                        <span className="font-sans text-sm text-obsidian group-hover:text-mauve transition-colors">
                          {product.type === 'print' ? 'Limited Print' : 'Original Work'}
                        </span>
                        <span className="font-sans text-sm text-obsidian/60">
                          KES {product.priceKes.toLocaleString()} →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {(neighbours.previous || neighbours.next) && (
          <nav
            aria-label="More works"
            className="mt-16 lg:mt-20 pt-8 border-t border-mauve/20 grid grid-cols-2 gap-6"
          >
            <div>
              {neighbours.previous && (
                <Link href={`/portfolio/${neighbours.previous.slug}`} className="group block">
                  <span className="block font-sans text-xs uppercase tracking-widest text-obsidian/40 mb-1">
                    ← Previous
                  </span>
                  <span className="font-display italic text-lg text-obsidian group-hover:text-mauve transition-colors">
                    {neighbours.previous.title}
                  </span>
                </Link>
              )}
            </div>
            <div className="text-right">
              {neighbours.next && (
                <Link href={`/portfolio/${neighbours.next.slug}`} className="group block">
                  <span className="block font-sans text-xs uppercase tracking-widest text-obsidian/40 mb-1">
                    Next →
                  </span>
                  <span className="font-display italic text-lg text-obsidian group-hover:text-mauve transition-colors">
                    {neighbours.next.title}
                  </span>
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
