'use server';

import { revalidatePath } from 'next/cache';
import * as Sentry from '@sentry/nextjs';
import { db } from '@/lib/db';
import { getSiteSettings, updateSiteSettings } from '@/lib/content/settings';
import { uploadImage, deleteImage, UploadError } from '@/lib/blob/upload';
import { verifySession } from '@/lib/auth/session';

export type SettingsState = { type: 'idle' } | { type: 'success' } | { type: 'error'; message: string };
export type DeleteImageResult = { success: true } | { success: false; error: string };
export type SiteImageField = 'heroPosterUrl' | 'aboutPortraitUrl' | 'aboutStudioUrl';

function revalidateSitePages() {
  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/contact');
  revalidatePath('/portfolio');
  revalidatePath('/shop');
  revalidatePath('/interior-art');
}

export async function updateSettingsAction(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  await verifySession();

  const patch: Record<string, unknown> = {
    homeTagline: formData.get('homeTagline')?.toString().trim() ?? '',
    homeArtistStatement: formData.get('homeArtistStatement')?.toString().trim() ?? '',
    aboutBio: formData.get('aboutBio')?.toString().trim() ?? '',
    aboutStatementQuote: formData.get('aboutStatementQuote')?.toString().trim() ?? '',
    interiorArtDescription: formData.get('interiorArtDescription')?.toString().trim() ?? '',
    contactEmail: formData.get('contactEmail')?.toString().trim() ?? '',
    instagramHandle: formData.get('instagramHandle')?.toString().trim() ?? '',
    pinterestHandle: formData.get('pinterestHandle')?.toString().trim() ?? '',
    mailingBannerHeading: formData.get('mailingBannerHeading')?.toString().trim() ?? '',
    mailingBannerSubheading: formData.get('mailingBannerSubheading')?.toString().trim() ?? '',
    heroVideoUrl: formData.get('heroVideoUrl')?.toString().trim() || null,
    heroVideoTitle: formData.get('heroVideoTitle')?.toString().trim() ?? '',
    shippingFeeKenyaKes: parseInt(formData.get('shippingFeeKenyaKes')?.toString() ?? '0', 10) || 0,
    shippingFeeInternationalKes:
      parseInt(formData.get('shippingFeeInternationalKes')?.toString() ?? '0', 10) || 0,
    usdExchangeRate: parseFloat(formData.get('usdExchangeRate')?.toString() ?? '130') || 130,
  };

  const heroImageFile = formData.get('heroPosterImage') as File | null;
  const portraitFile = formData.get('aboutPortraitImage') as File | null;
  const studioFile = formData.get('aboutStudioImage') as File | null;

  const hasNewImage =
    (heroImageFile && heroImageFile.size > 0) ||
    (portraitFile && portraitFile.size > 0) ||
    (studioFile && studioFile.size > 0);

  const previousUrls = hasNewImage ? await getSiteSettings(db) : null;

  if (heroImageFile && heroImageFile.size > 0) {
    try {
      patch.heroPosterUrl = await uploadImage(heroImageFile, 'site');
    } catch (err) {
      return {
        type: 'error',
        message: err instanceof UploadError ? err.message : 'Hero poster upload failed.',
      };
    }
  }

  if (portraitFile && portraitFile.size > 0) {
    try {
      patch.aboutPortraitUrl = await uploadImage(portraitFile, 'site');
    } catch (err) {
      return {
        type: 'error',
        message: err instanceof UploadError ? err.message : 'Portrait upload failed.',
      };
    }
  }

  if (studioFile && studioFile.size > 0) {
    try {
      patch.aboutStudioUrl = await uploadImage(studioFile, 'site');
    } catch (err) {
      return {
        type: 'error',
        message: err instanceof UploadError ? err.message : 'Studio photo upload failed.',
      };
    }
  }

  try {
    await updateSiteSettings(db, patch);
  } catch {
    return { type: 'error', message: 'Failed to save settings.' };
  }

  if (previousUrls) {
    const replacements: Array<[unknown, string | null]> = [
      [patch.heroPosterUrl, previousUrls.heroPosterUrl],
      [patch.aboutPortraitUrl, previousUrls.aboutPortraitUrl],
      [patch.aboutStudioUrl, previousUrls.aboutStudioUrl],
    ];
    for (const [newUrl, oldUrl] of replacements) {
      if (typeof newUrl === 'string' && oldUrl && newUrl !== oldUrl) {
        try {
          await deleteImage(oldUrl);
        } catch (err) {
          // Best-effort: the replace already succeeded, so don't roll it back or block on this.
          Sentry.captureException(err);
        }
      }
    }
  }

  revalidateSitePages();

  return { type: 'success' };
}

export async function deleteSiteSettingsImageAction(field: SiteImageField): Promise<DeleteImageResult> {
  await verifySession();

  const settings = await getSiteSettings(db);
  const url = settings[field];
  if (!url) return { success: true };

  try {
    await deleteImage(url);
  } catch (err) {
    Sentry.captureException(err);
    return { success: false, error: 'Failed to delete image from storage. Please try again.' };
  }

  await updateSiteSettings(db, { [field]: null });
  revalidateSitePages();

  return { success: true };
}
