'use client';

import Image from 'next/image';
import { useState, useTransition } from 'react';
import { ALLOWED_IMAGE_ACCEPT, ALLOWED_IMAGE_TYPES_LABEL, MAX_UPLOAD_BYTES } from '@/lib/blob/constraints';

export type ImageRemoveResult = { success: true } | { success: false; error: string };

type Props = {
  name: string;
  initialUrl: string | null;
  label?: string;
  alt?: string;
  onRemove?: () => Promise<ImageRemoveResult>;
  onFileErrorChange?: (error: string | null) => void;
  previewClassName?: string;
  imageClassName?: string;
  sizes?: string;
};

const maxMb = MAX_UPLOAD_BYTES / (1024 * 1024);

export function ImageUploadField({
  name,
  initialUrl,
  label,
  alt = 'Preview',
  onRemove,
  onFileErrorChange,
  previewClassName = 'relative w-full h-40 bg-obsidian/5 rounded overflow-hidden',
  imageClassName = 'object-cover',
  sizes = '672px',
}: Props) {
  const [preview, setPreview] = useState<string | null>(initialUrl);
  const [savedUrl, setSavedUrl] = useState<string | null>(initialUrl);
  const [fileError, setFileErrorState] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [isRemoving, startRemoveTransition] = useTransition();

  function setFileError(message: string | null) {
    setFileErrorState(message);
    onFileErrorChange?.(message);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      e.target.value = '';
      setFileError(`"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)}MB — max size is ${maxMb}MB.`);
      return;
    }

    setFileError(null);
    setPreview(URL.createObjectURL(file));
  }

  function handleRemove() {
    if (!onRemove) return;
    if (!window.confirm('Remove this image? This cannot be undone.')) return;
    setRemoveError(null);
    startRemoveTransition(async () => {
      const result = await onRemove();
      if (result.success) {
        setPreview(null);
        setSavedUrl(null);
      } else {
        setRemoveError(result.error);
      }
    });
  }

  const showRemoveButton = Boolean(onRemove) && Boolean(savedUrl) && preview === savedUrl;

  return (
    <div>
      {preview && (
        <div className={`${previewClassName} mb-2`}>
          <Image src={preview} alt={alt} fill className={imageClassName} sizes={sizes} />
        </div>
      )}

      <label className="block">
        {label && (
          <span className="font-sans text-xs text-obsidian/60">
            {preview ? `Replace ${label}` : `Upload ${label}`}{' '}
            <span className="text-obsidian/30">
              — {ALLOWED_IMAGE_TYPES_LABEL} · max {maxMb} MB
            </span>
          </span>
        )}
        <input
          type="file"
          name={name}
          accept={ALLOWED_IMAGE_ACCEPT}
          onChange={handleFileChange}
          className={`${label ? 'mt-2 ' : ''}block w-full font-sans text-sm text-obsidian/60 file:mr-3 file:py-2 file:px-4 file:border-0 file:bg-obsidian file:text-ivory file:text-xs file:uppercase file:tracking-widest file:cursor-pointer hover:file:bg-mauve file:transition-colors`}
        />
        {!label && (
          <p className="mt-1.5 font-sans text-xs text-obsidian/30">
            {ALLOWED_IMAGE_TYPES_LABEL} · max {maxMb} MB
          </p>
        )}
      </label>

      {fileError && <p className="mt-1.5 font-sans text-xs text-mauve">{fileError}</p>}

      {showRemoveButton && (
        <div className="mt-2">
          <button
            type="button"
            onClick={handleRemove}
            disabled={isRemoving}
            className="font-sans text-xs text-obsidian/40 hover:text-mauve disabled:opacity-40 transition-colors"
          >
            {isRemoving ? 'Removing…' : 'Remove image'}
          </button>
          {removeError && <p className="mt-1.5 font-sans text-xs text-mauve">{removeError}</p>}
        </div>
      )}
    </div>
  );
}
