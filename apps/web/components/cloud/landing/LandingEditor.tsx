'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, ImagePlus, Trash2, Globe } from 'lucide-react';
import { CLOUD_LIMITS as L } from '@/lib/cloud/limits';
import { checkLandingDraft, landing, normalizeSlug, slugProblem, type LandingField, type MyLanding } from '@/lib/cloud/landing';
import { CloudError, toCloudError } from '@/lib/cloud/errors';
import { shrinkImage } from '@/lib/cloud/image';
import { landingAddresses } from '@/lib/cloud/landing-url';
import { ROOT_DOMAIN } from '@/lib/site';
import { useCloudQuery } from '@/hooks/useCloudQuery';
import { CloudGate, CloudShell } from '../CloudShell';
import { Badge, CopyLink, CountedField, ErrorNotice, Panel, PrimaryButton, SecondaryButton } from '../ui';

export function LandingEditor() {
  return (
    <CloudShell
      title="Your landing page"
      subtitle="One simple public page for your business: a picture, a few words, and a contact form that opens WhatsApp or email. You get one page, and it stays until you hide or delete it."
      back={{ href: '/share', label: 'Share & Play' }}
    >
      <CloudGate><Inner /></CloudGate>
    </CloudShell>
  );
}

function pageUrls(slug: string) {
  return landingAddresses(slug, { origin: typeof window === 'undefined' ? '' : window.location.origin, rootDomain: ROOT_DOMAIN });
}

function Inner() {
  const { data, error, loading, reload } = useCloudQuery(landing.mine, []);
  const [saved, setSaved] = useState(false);
  if (loading) return <div className="skeleton h-48 max-w-2xl rounded-2xl" aria-busy="true" aria-label="Loading your page" />;
  if (error && !data && data !== null) return <ErrorNotice error={error} onRetry={reload} />;
  // "Saved." lives here, not in the form: saving reloads the page data, which rebuilds the form, and the message must survive that.
  return <Editor key={data?.updated_at ?? 'new'} current={data ?? null} onSaved={reload} saved={saved} setSaved={setSaved} />;
}

function Editor({ current, onSaved, saved, setSaved }: { current: MyLanding | null; onSaved: () => Promise<void>; saved: boolean; setSaved: (v: boolean) => void }) {
  const [slug, setSlug] = useState(current?.slug ?? '');
  const [name, setName] = useState(current?.name ?? '');
  const [tagline, setTagline] = useState(current?.tagline ?? '');
  const [description, setDescription] = useState(current?.description ?? '');
  const [email, setEmail] = useState(current?.email ?? '');
  const [whatsapp, setWhatsapp] = useState(current?.whatsapp ?? '');
  // undefined = leave the picture as it is; null = remove it; a data URL = replace it
  const [image, setImage] = useState<string | null | undefined>(undefined);
  const shownImage = image === undefined ? current?.image ?? null : image;

  const [problem, setProblem] = useState<{ field: LandingField; message: string } | null>(null);
  const [error, setError] = useState<CloudError | null>(null);
  const [imageError, setImageError] = useState<CloudError | null>(null);
  const [busy, setBusy] = useState(false);
  const [availability, setAvailability] = useState<'checking' | 'free' | 'taken' | 'reserved' | 'invalid' | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Tell the person whether the address is free while they type, without asking the server on every key.
  useEffect(() => {
    const clean = normalizeSlug(slug);
    if (clean === '') { setAvailability(null); return; }
    const local = slugProblem(clean);
    if (local) { setAvailability(local); return; }
    if (clean === current?.slug) { setAvailability('free'); return; }
    setAvailability('checking');
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const result = await landing.slugFree(clean);
        if (!stale) setAvailability(result.free ? 'free' : (result.reason as 'taken' | 'reserved' | 'invalid'));
      } catch { if (!stale) setAvailability(null); }
    }, 400);
    return () => { stale = true; clearTimeout(timer); };
  }, [slug, current?.slug]);

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    setImageError(null);
    try { setImage(await shrinkImage(file)); } catch (err) { setImageError(toCloudError(err)); }
    if (fileInput.current) fileInput.current.value = '';
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const found = checkLandingDraft({ slug, name, tagline, description, email, whatsapp });
    setProblem(found);
    if (found) return;
    setBusy(true);
    setError(null);
    try {
      await landing.save({ slug: normalizeSlug(slug), name: name.trim(), tagline: tagline.trim(), description: description.trim(), email: email.trim(), whatsapp, ...(image !== undefined ? { image } : {}) });
      setSaved(true);
      setImage(undefined);
      await onSaved();
    } catch (err) {
      setError(toCloudError(err));
    } finally {
      setBusy(false);
    }
  };

  const fieldProblem = (f: LandingField) => (problem?.field === f ? <p role="alert" className="mt-1 text-[12.5px] font-bold text-pop-coral">{problem.message}</p> : null);
  const urls = current ? pageUrls(current.slug) : null;

  return (
    <div className="max-w-2xl space-y-6">
      {current && urls && (
        <Panel tone={current.status === 'live' ? 'mint' : 'coral'} className="space-y-3" aria-label="Your page link">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-auto font-display text-base font-extrabold">{current.status === 'live' ? 'Your page is live' : 'Your page is hidden'}</h2>
            <Badge tone={current.status === 'live' ? 'mint' : 'coral'}>{current.status === 'live' ? 'Live' : 'Hidden'}</Badge>
          </div>
          <CopyLink url={urls.primary} />
          {urls.subdomain && <CopyLink url={urls.path} label="Copy short link" />}
          {current.status === 'live'
            ? <a href={urls.primary} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-pop-ink bg-pop-sun px-4 text-[13px] font-extrabold text-pop-ink shadow-toon-sm dark:border-black"><Globe className="h-4 w-4" aria-hidden="true" /> View my page</a>
            : <p className="text-[13px] font-semibold">Visitors see &ldquo;not found&rdquo; until you show it again.</p>}
        </Panel>
      )}

      <form onSubmit={save} noValidate>
        <Panel className="space-y-5" aria-label="Page details">
          <div className="space-y-1.5">
            <label htmlFor="landing-slug" className="block text-[13px] font-bold">Web address</label>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-[13px] font-semibold text-text-muted">{ROOT_DOMAIN ? 'https://' : '…/s/'}</span>
              <input id="landing-slug" value={slug} onChange={(e) => setSlug(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={availability === 'taken' || availability === 'reserved' || availability === 'invalid'} aria-describedby="landing-slug-status" className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent-light" placeholder="my-shop" />
              {ROOT_DOMAIN && <span className="shrink-0 text-[13px] font-semibold text-text-muted">.{ROOT_DOMAIN}</span>}
            </div>
            <p id="landing-slug-status" role="status" className={`text-[12px] font-semibold ${availability === 'free' ? 'text-emerald-700' : availability === null || availability === 'checking' ? 'text-text-muted' : 'text-pop-coral'}`}>
              {availability === 'free' && 'That address is available.'}
              {availability === 'checking' && 'Checking…'}
              {availability === 'taken' && 'Someone else already has that address.'}
              {availability === 'reserved' && 'That address is used by the site itself.'}
              {availability === 'invalid' && `Use ${L.landing_slug_min} to ${L.landing_slug_max} letters, numbers or dashes (not at the start or end).`}
              {availability === null && `${L.landing_slug_min} to ${L.landing_slug_max} letters, numbers or dashes.`}
            </p>
            {fieldProblem('slug')}
          </div>

          <div>
            <CountedField id="landing-name" label="Business name" value={name} onChange={setName} max={L.landing_name_chars} />
            {fieldProblem('name')}
          </div>
          <div>
            <CountedField id="landing-tagline" label="Tagline (optional)" value={tagline} onChange={setTagline} max={L.landing_tagline_chars} placeholder="One short line about what you do" />
            {fieldProblem('tagline')}
          </div>
          <div>
            <CountedField id="landing-description" label="About your business (optional)" value={description} onChange={setDescription} max={L.landing_description_chars} multiline rows={5} />
            {fieldProblem('description')}
          </div>

          <div className="space-y-2">
            <span className="block text-[13px] font-bold">Picture (optional)</span>
            {shownImage ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shownImage} alt="Your page picture" className="max-h-52 w-auto max-w-full rounded-xl border-2 border-pop-ink bg-white object-contain dark:border-black" />
                <div className="flex flex-wrap gap-2">
                  <SecondaryButton onClick={() => fileInput.current?.click()}><ImagePlus className="h-4 w-4" aria-hidden="true" /> Replace picture</SecondaryButton>
                  <SecondaryButton danger onClick={() => setImage(null)}><Trash2 className="h-4 w-4" aria-hidden="true" /> Remove picture</SecondaryButton>
                </div>
              </div>
            ) : (
              <SecondaryButton onClick={() => fileInput.current?.click()}><ImagePlus className="h-4 w-4" aria-hidden="true" /> Choose a picture</SecondaryButton>
            )}
            <input ref={fileInput} type="file" accept="image/*" aria-label="Picture file" className="hidden" onChange={(e) => pickImage(e.target.files?.[0])} />
            <p className="text-[12px] text-text-muted">It is shrunk on your device to fit (about 1000 px wide), so a normal photo is fine.</p>
            <ErrorNotice error={imageError} />
          </div>

          <fieldset className="space-y-4 rounded-xl border-2 border-border-subtle p-4">
            <legend className="px-1 text-[13px] font-extrabold">How people reach you</legend>
            <p className="rounded-lg bg-[#FFF3C4] px-3 py-2 text-[12.5px] font-semibold leading-relaxed text-pop-ink">Whatever you add here is shown on your public page, so anyone who opens it can see it. Add at least one.</p>
            <div className="space-y-1.5">
              <label htmlFor="landing-email" className="block text-[13px] font-bold">Email address</label>
              <input id="landing-email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent-light" placeholder="you@example.com" />
              {fieldProblem('email')}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="landing-whatsapp" className="block text-[13px] font-bold">WhatsApp number</label>
              <input id="landing-whatsapp" type="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-border-subtle bg-canvas px-3.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent-light" placeholder="919876543210" />
              <p className="text-[12px] text-text-muted">With the country code first (India is 91). Spaces and dashes are fine.</p>
              {fieldProblem('whatsapp')}
            </div>
            {fieldProblem('contact')}
          </fieldset>

          <ErrorNotice error={error} />
          {saved && <p role="status" className="text-[13px] font-bold text-emerald-700">Saved.{current?.status === 'live' ? ' Your page is up to date.' : ''}</p>}
          <PrimaryButton type="submit" busy={busy}>{current ? 'Save changes' : 'Create my page'}</PrimaryButton>
        </Panel>
      </form>

      {current && <Manage current={current} onChanged={onSaved} />}
    </div>
  );
}

function Manage({ current, onChanged }: { current: MyLanding; onChanged: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CloudError | null>(null);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try { await action(); await onChanged(); } catch (err) { setError(toCloudError(err)); } finally { setBusy(false); setConfirming(false); }
  };
  return (
    <Panel className="space-y-3" aria-label="Hide or delete">
      <h2 className="font-display text-base font-extrabold">Hide or delete</h2>
      <p className="text-[13px] leading-relaxed text-text-secondary"><strong>Hide</strong> keeps everything you wrote but shows visitors &ldquo;not found&rdquo;. <strong>Delete</strong> erases the page, its picture and your contact details from our database for good.</p>
      <ErrorNotice error={error} />
      {confirming ? (
        <div role="alertdialog" aria-label="Delete my page" className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-pop-coral bg-[#FFE9E3] p-3">
          <p className="mr-auto text-[13px] font-bold text-text-primary">Delete your page and its picture? This cannot be undone.</p>
          <SecondaryButton danger disabled={busy} onClick={() => run(() => landing.remove())}>Yes, delete it</SecondaryButton>
          <SecondaryButton onClick={() => setConfirming(false)}>Keep it</SecondaryButton>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <SecondaryButton disabled={busy} onClick={() => run(() => landing.setLive(current.status !== 'live'))}>
            {current.status === 'live' ? <><EyeOff className="h-4 w-4" aria-hidden="true" /> Hide my page</> : <><Eye className="h-4 w-4" aria-hidden="true" /> Show my page</>}
          </SecondaryButton>
          <SecondaryButton danger onClick={() => setConfirming(true)}><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete my page</SecondaryButton>
        </div>
      )}
    </Panel>
  );
}
