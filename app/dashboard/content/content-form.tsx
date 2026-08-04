'use client';

import { useActionState, useState } from 'react';
import type { SiteSettingsRow } from '@/lib/content/settings';
import type { SettingsState } from '@/app/actions/settings';
import { deleteSiteSettingsImageAction } from '@/app/actions/settings';
import { ImageUploadField } from '@/components/image-upload-field';

type Props = {
  settings: SiteSettingsRow;
  action: (prev: SettingsState, formData: FormData) => Promise<SettingsState>;
};

const initial: SettingsState = { type: 'idle' };

type FileFieldKey = 'heroPosterImage' | 'aboutPortraitImage' | 'aboutStudioImage';

export function ContentForm({ settings, action }: Props) {
  const [state, formAction, isPending] = useActionState(action, initial);
  const [fileErrors, setFileErrors] = useState<Partial<Record<FileFieldKey, string | null>>>({});

  const hasFileErrors = Object.values(fileErrors).some(Boolean);

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="font-display italic text-3xl text-obsidian">Site content</h1>
        <p className="font-sans text-xs text-obsidian/40 mt-1">
          Edits go live immediately on save.
        </p>
      </div>

      {state.type === 'error' && (
        <div className="mb-6 px-4 py-3 bg-mauve/10 border border-mauve/20 rounded font-sans text-sm text-mauve">
          {state.message}
        </div>
      )}
      {state.type === 'success' && (
        <div className="mb-6 px-4 py-3 bg-sage/10 border border-sage/20 rounded font-sans text-sm text-sage">
          Settings saved.
        </div>
      )}

      <form action={formAction} className="space-y-6">
        {/* ─── Hero ─── */}
        <Section heading="Hero">
          <Field label="Tagline">
            <textarea
              name="homeTagline"
              rows={2}
              defaultValue={settings.homeTagline}
              className={`${input} resize-none`}
            />
          </Field>
          <Field label="Artist statement (home page)">
            <textarea
              name="homeArtistStatement"
              rows={4}
              defaultValue={settings.homeArtistStatement}
              className={`${input} resize-none`}
            />
          </Field>
          <Field label="Hero video URL">
            <input
              type="url"
              name="heroVideoUrl"
              defaultValue={settings.heroVideoUrl ?? ''}
              placeholder="YouTube / Vimeo link, or a direct .mp4 URL"
              className={input}
            />
            <p className="mt-1.5 font-sans text-xs text-obsidian/40">
              YouTube and Vimeo links autoplay muted &amp; looped via their embed player. Google
              Drive share links aren&apos;t supported — use a YouTube/Vimeo link or a direct
              video file URL instead.
            </p>
          </Field>
          <Field label="Hero video title (overlay, bottom left)">
            <input
              type="text"
              name="heroVideoTitle"
              defaultValue={settings.heroVideoTitle}
              placeholder="Studio Film · Loop"
              className={input}
            />
          </Field>
          <Field label="Hero poster image">
            <ImageUploadField
              name="heroPosterImage"
              initialUrl={settings.heroPosterUrl}
              alt="Poster"
              onRemove={() => deleteSiteSettingsImageAction('heroPosterUrl')}
              onFileErrorChange={(err) => setFileErrors((prev) => ({ ...prev, heroPosterImage: err }))}
              previewClassName="relative w-full h-40 bg-obsidian/5 rounded overflow-hidden"
              imageClassName="object-cover"
              sizes="672px"
            />
          </Field>
        </Section>

        {/* ─── About ─── */}
        <Section heading="About page">
          <Field label="Bio">
            <textarea
              name="aboutBio"
              rows={6}
              defaultValue={settings.aboutBio}
              className={`${input} resize-none`}
            />
          </Field>
          <Field label="Statement quote">
            <textarea
              name="aboutStatementQuote"
              rows={3}
              defaultValue={settings.aboutStatementQuote}
              className={`${input} resize-none`}
            />
          </Field>
          <Field label="Portrait photo">
            <ImageUploadField
              name="aboutPortraitImage"
              initialUrl={settings.aboutPortraitUrl}
              alt="Portrait"
              onRemove={() => deleteSiteSettingsImageAction('aboutPortraitUrl')}
              onFileErrorChange={(err) => setFileErrors((prev) => ({ ...prev, aboutPortraitImage: err }))}
              previewClassName="relative w-40 h-48 bg-obsidian/5 rounded overflow-hidden"
              imageClassName="object-cover"
              sizes="160px"
            />
          </Field>
          <Field label="Studio photo">
            <ImageUploadField
              name="aboutStudioImage"
              initialUrl={settings.aboutStudioUrl}
              alt="Studio"
              onRemove={() => deleteSiteSettingsImageAction('aboutStudioUrl')}
              onFileErrorChange={(err) => setFileErrors((prev) => ({ ...prev, aboutStudioImage: err }))}
              previewClassName="relative w-full h-40 bg-obsidian/5 rounded overflow-hidden"
              imageClassName="object-cover"
              sizes="672px"
            />
          </Field>
        </Section>

        {/* ─── Interior Art page ─── */}
        <Section heading="Interior Art page">
          <Field label="Description">
            <textarea
              name="interiorArtDescription"
              rows={4}
              defaultValue={settings.interiorArtDescription}
              className={`${input} resize-none`}
            />
          </Field>
        </Section>

        {/* ─── Contact & social ─── */}
        <Section heading="Contact & social">
          <Field label="Contact email">
            <input
              type="email"
              name="contactEmail"
              defaultValue={settings.contactEmail}
              className={input}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Instagram handle">
              <input
                type="text"
                name="instagramHandle"
                defaultValue={settings.instagramHandle}
                placeholder="@gloriahmutheu"
                className={input}
              />
            </Field>
            <Field label="Pinterest handle">
              <input
                type="text"
                name="pinterestHandle"
                defaultValue={settings.pinterestHandle}
                placeholder="gloriahmutheu"
                className={input}
              />
            </Field>
          </div>
        </Section>

        {/* ─── Mailing list banner ─── */}
        <Section heading="Mailing list banner">
          <Field label="Heading">
            <input
              type="text"
              name="mailingBannerHeading"
              defaultValue={settings.mailingBannerHeading}
              className={input}
            />
          </Field>
          <Field label="Subheading">
            <input
              type="text"
              name="mailingBannerSubheading"
              defaultValue={settings.mailingBannerSubheading}
              className={input}
            />
          </Field>
        </Section>

        {/* ─── Shipping & pricing ─── */}
        <Section heading="Shipping & pricing">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Shipping — Kenya (KES)">
              <input
                type="number"
                name="shippingFeeKenyaKes"
                defaultValue={settings.shippingFeeKenyaKes}
                min={0}
                className={input}
              />
            </Field>
            <Field label="Shipping — International (KES)">
              <input
                type="number"
                name="shippingFeeInternationalKes"
                defaultValue={settings.shippingFeeInternationalKes}
                min={0}
                className={input}
              />
            </Field>
          </div>
          <Field label="USD exchange rate (1 USD = ? KES)">
            <input
              type="number"
              name="usdExchangeRate"
              defaultValue={Number(settings.usdExchangeRate)}
              step="0.01"
              min={1}
              className={input}
            />
          </Field>
        </Section>

        <div className="flex justify-end pb-4">
          <button
            type="submit"
            disabled={isPending || hasFileErrors}
            className="bg-obsidian text-ivory font-sans text-xs uppercase tracking-widest px-8 py-3 hover:bg-mauve transition-colors disabled:opacity-50"
          >
            {isPending ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

const input =
  'w-full border border-obsidian/20 bg-ivory/50 px-3 py-2 font-sans text-sm text-obsidian placeholder:text-obsidian/30 focus:outline-none focus:border-obsidian transition-colors';

function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-obsidian/10 rounded p-6 space-y-5">
      <h2 className="font-sans text-xs uppercase tracking-widest text-obsidian/40">{heading}</h2>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block font-sans text-xs text-obsidian/60 mb-1.5">{label}</label>
      {children}
    </div>
  );
}
