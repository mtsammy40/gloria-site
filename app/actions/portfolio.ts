'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import * as Sentry from '@sentry/nextjs';
import { db } from '@/lib/db';
import {
  createArtwork,
  updateArtwork,
  deleteArtwork,
  reorderArtworks,
  countFeaturedArtworks,
  getArtworkById,
} from '@/lib/content/artworks';
import { uploadImage, deleteImage, UploadError } from '@/lib/blob/upload';
import { verifySession } from '@/lib/auth/session';

export type ArtworkFormState = { type: 'idle' } | { type: 'error'; message: string };
export type DeleteImageResult = { success: true } | { success: false; error: string };

// Every artwork page shows its neighbours, so any artwork change can affect all of them.
function revalidateArtworkPages() {
  revalidatePath('/portfolio');
  revalidatePath('/(site)/portfolio/[slug]', 'page');
  revalidatePath('/');
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function createArtworkAction(
  _prev: ArtworkFormState,
  formData: FormData,
): Promise<ArtworkFormState> {
  await verifySession();

  const title = formData.get('title')?.toString().trim() ?? '';
  const medium = formData.get('medium')?.toString().trim() ?? '';
  const dimensions = formData.get('dimensions')?.toString().trim() || null;
  const yearRaw = formData.get('year')?.toString().trim();
  const year = yearRaw ? parseInt(yearRaw, 10) : null;
  const description = formData.get('description')?.toString().trim() || null;
  const featured = formData.get('featured') === 'on';
  const customSlug = formData.get('slug')?.toString().trim();
  const imageFile = formData.get('image') as File | null;

  if (!title) return { type: 'error', message: 'Title is required.' };
  if (!medium) return { type: 'error', message: 'Medium is required.' };

  if (featured) {
    const current = await countFeaturedArtworks(db);
    if (current >= 3) {
      return {
        type: 'error',
        message: 'Only 3 artworks can be featured at once. Unfeature another first.',
      };
    }
  }

  let imageUrl: string | undefined;
  if (imageFile && imageFile.size > 0) {
    try {
      imageUrl = await uploadImage(imageFile, 'artworks');
    } catch (err) {
      return {
        type: 'error',
        message: err instanceof UploadError ? err.message : 'Image upload failed.',
      };
    }
  }

  const slug = customSlug || slugify(title) || `artwork-${Date.now()}`;

  try {
    await createArtwork(db, {
      title,
      slug,
      medium,
      dimensions,
      year: year && !isNaN(year) ? year : null,
      description,
      featured,
      displayOrder: 0,
      imageUrl: imageUrl ?? null,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('unique') || msg.includes('duplicate')) {
      return { type: 'error', message: `Slug "${slug}" is already in use. Choose a different title or slug.` };
    }
    return { type: 'error', message: 'Failed to save artwork.' };
  }

  revalidateArtworkPages();
  redirect('/dashboard/portfolio');
}

export async function updateArtworkAction(
  id: string,
  _prev: ArtworkFormState,
  formData: FormData,
): Promise<ArtworkFormState> {
  await verifySession();

  const title = formData.get('title')?.toString().trim() ?? '';
  const medium = formData.get('medium')?.toString().trim() ?? '';
  const dimensions = formData.get('dimensions')?.toString().trim() || null;
  const yearRaw = formData.get('year')?.toString().trim();
  const year = yearRaw ? parseInt(yearRaw, 10) : null;
  const description = formData.get('description')?.toString().trim() || null;
  const featured = formData.get('featured') === 'on';
  const imageFile = formData.get('image') as File | null;

  if (!title) return { type: 'error', message: 'Title is required.' };
  if (!medium) return { type: 'error', message: 'Medium is required.' };

  const patch: Record<string, unknown> = {
    title,
    medium,
    dimensions,
    year: year && !isNaN(year) ? year : null,
    description,
    featured,
  };

  let previousImageUrl: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const existing = await getArtworkById(db, id);
    previousImageUrl = existing?.imageUrl ?? null;
    try {
      patch.imageUrl = await uploadImage(imageFile, 'artworks');
    } catch (err) {
      return {
        type: 'error',
        message: err instanceof UploadError ? err.message : 'Image upload failed.',
      };
    }
  }

  await updateArtwork(db, id, patch);

  if (previousImageUrl && previousImageUrl !== patch.imageUrl) {
    try {
      await deleteImage(previousImageUrl);
    } catch (err) {
      // Best-effort: the replace already succeeded, so don't roll it back or block on this.
      Sentry.captureException(err);
    }
  }

  revalidateArtworkPages();
  redirect('/dashboard/portfolio');
}

export async function deleteArtworkImageAction(id: string): Promise<DeleteImageResult> {
  await verifySession();

  const artwork = await getArtworkById(db, id);
  if (!artwork) return { success: false, error: 'Artwork not found.' };
  if (!artwork.imageUrl) return { success: true };

  try {
    await deleteImage(artwork.imageUrl);
  } catch (err) {
    Sentry.captureException(err);
    return { success: false, error: 'Failed to delete image from storage. Please try again.' };
  }

  await updateArtwork(db, id, { imageUrl: null });
  revalidateArtworkPages();
  return { success: true };
}

export async function deleteArtworkAction(id: string): Promise<void> {
  await verifySession();

  const artwork = await getArtworkById(db, id);
  if (artwork?.imageUrl) {
    try {
      await deleteImage(artwork.imageUrl);
    } catch (err) {
      // Best-effort: don't block deleting the record on a storage cleanup failure.
      Sentry.captureException(err);
    }
  }

  await deleteArtwork(db, id);
  revalidateArtworkPages();
  redirect('/dashboard/portfolio');
}

export async function reorderArtworksAction(orderedIds: string[]): Promise<void> {
  await verifySession();
  await reorderArtworks(db, orderedIds);
  revalidateArtworkPages();
}
