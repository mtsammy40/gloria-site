// Shared between client-side validation and the server-side upload helper
// (lib/blob/upload.ts) so the two can never disagree. Kept free of any
// @vercel/blob import so client components can import it directly.

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];
export const ALLOWED_IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(',');
export const ALLOWED_IMAGE_TYPES_LABEL = 'JPEG, PNG, WebP, GIF';

// Next.js Server Action body cap is 8mb (next.config.ts). Leave headroom for
// the other form fields and multipart overhead so a file this size never
// round-trips to the server only to fail the framework's body-size check
// with an unfriendly error instead of this module's own friendly message.
export const MAX_UPLOAD_BYTES = 7 * 1024 * 1024;
