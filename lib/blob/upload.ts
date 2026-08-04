import { put, del } from '@vercel/blob';
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, type AllowedImageType } from './constraints';

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UploadError';
  }
}

export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as AllowedImageType)) {
    throw new UploadError(
      `Invalid file type "${file.type}". Accepted: JPEG, PNG, WebP, GIF.`,
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError(
      `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`,
    );
  }

  const ext = file.name.split('.').pop() ?? 'jpg';
  const filename = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const blob = await put(filename, file, { access: 'public' });
  return blob.url;
}

export async function deleteImage(url: string): Promise<void> {
  await del(url);
}
