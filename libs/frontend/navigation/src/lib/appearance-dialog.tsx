'use client';

import { WALLPAPER_PRESETS, type WallpaperPreference } from '@saas/constants';
import { Button, Dialog, cn } from '@saas/ui';
import { Check, ImagePlus, LoaderCircle, Palette } from 'lucide-react';
import { useRef } from 'react';
import { useWallpaper, resolveWallpaperUrl } from './wallpaper-context';

function WallpaperSwatch({
  selected,
  disabled,
  label,
  description,
  onSelect,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  label: string;
  description: string;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'group relative aspect-[16/10] overflow-hidden rounded-xl border text-left shadow-sm transition',
        selected
          ? 'border-brand-500 ring-2 ring-brand-500/40'
          : 'border-white/40 hover:border-brand-300 dark:border-white/10 dark:hover:border-brand-400/40',
        disabled && 'cursor-wait opacity-70',
      )}
    >
      <div className="absolute inset-0">{children}</div>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent px-2.5 py-2">
        <p className="truncate text-xs font-semibold text-white">{label}</p>
        <p className="truncate text-[11px] text-white/75">{description}</p>
      </div>
      {selected ? (
        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-white shadow-md">
          <Check className="h-3.5 w-3.5" />
        </span>
      ) : null}
    </button>
  );
}

export function AppearanceDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    preference,
    applyWallpaper,
    uploadWallpaper,
    busy,
    error,
    clearError,
  } = useWallpaper();

  const selectedPresetId =
    preference.source === 'preset' ? preference.presetId : null;
  const customSelected = preference.source === 'custom';
  const defaultSelected = preference.source === 'none';

  async function selectPreference(next: WallpaperPreference) {
    clearError();
    await applyWallpaper(next);
  }

  async function handleUpload(file: File | undefined) {
    if (!file) {
      return;
    }
    clearError();
    await uploadWallpaper(file);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="3xl"
      title="Appearance"
      description="Choose a wallpaper for your workspace. The theme stays with your account."
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-700 dark:text-brand-300">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Workspace wallpaper
            </p>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Cards and the sidebar stay readable over the image, the same way
              Gmail sits on a theme.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <WallpaperSwatch
            selected={defaultSelected}
            disabled={busy}
            label="Default"
            description="Clean workspace"
            onSelect={() => {
              void selectPreference({
                source: 'none',
                presetId: null,
                customUrl: preference.customUrl ?? null,
              }).catch(() => undefined);
            }}
          >
            <div className="h-full w-full bg-gradient-to-br from-slate-100 via-white to-slate-200 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950" />
          </WallpaperSwatch>

          {WALLPAPER_PRESETS.map((preset) => (
            <WallpaperSwatch
              key={preset.id}
              selected={selectedPresetId === preset.id}
              disabled={busy}
              label={preset.name}
              description={preset.description}
              onSelect={() => {
                void selectPreference({
                  source: 'preset',
                  presetId: preset.id,
                  customUrl: preference.customUrl ?? null,
                }).catch(() => undefined);
              }}
            >
              {preset.kind === 'image' && preset.src ? (
                <div
                  className="h-full w-full bg-cover bg-center"
                  style={{ backgroundImage: `url("${preset.src}")` }}
                />
              ) : (
                <div
                  className="h-full w-full"
                  style={{ background: preset.background }}
                />
              )}
            </WallpaperSwatch>
          ))}

          <WallpaperSwatch
            selected={customSelected}
            disabled={busy}
            label={preference.customUrl ? 'Your image' : 'Upload'}
            description={
              preference.customUrl ? 'Custom wallpaper' : 'JPEG, PNG, or WebP'
            }
            onSelect={() => {
              if (preference.customUrl) {
                void selectPreference({
                  source: 'custom',
                  presetId: null,
                  customUrl: preference.customUrl,
                }).catch(() => undefined);
                return;
              }
              inputRef.current?.click();
            }}
          >
            {preference.customUrl ? (
              <div
                className="h-full w-full bg-cover bg-center"
                style={{
                  backgroundImage: `url("${resolveWallpaperUrl(preference.customUrl)}")`,
                }}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-300/80 bg-slate-900/[0.03] text-slate-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                {busy ? (
                  <LoaderCircle className="h-6 w-6 animate-spin" />
                ) : (
                  <ImagePlus className="h-6 w-6" />
                )}
              </div>
            )}
          </WallpaperSwatch>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              void handleUpload(event.target.files?.[0]).catch(() => undefined);
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus className="mr-2 h-4 w-4" />
            {preference.customUrl ? 'Replace image' : 'Upload wallpaper'}
          </Button>
          <Button type="button" onClick={onClose}>
            Done
          </Button>
        </div>

        {error ? (
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        ) : (
          <p className="text-xs text-slate-500">
            Uploads are stored on your account and can be up to 5MB.
          </p>
        )}
      </div>
    </Dialog>
  );
}
