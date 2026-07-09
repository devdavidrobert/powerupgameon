"use client";

import { useRef, useState } from "react";
import { getAdminCampaignSlug } from "@/lib/campaign";
import { useResolvedImageSrc } from "@/features/campaignAssets/application/useResolvedImageSrc";
import { uploadBrandLogo } from "../application/uploadBrandLogo";
import {
  MAX_BRAND_LOGOS,
  moveBrandLogo,
  withSortOrder,
  type BrandLogo,
} from "../domain/brandLogo";

type AdminBrandLogoEditorProps = {
  logos: BrandLogo[];
  onChange: (logos: BrandLogo[]) => void;
  disabled?: boolean;
};

function BrandLogoPreview({ url, alt }: { url: string; alt?: string | null }) {
  const previewSrc = useResolvedImageSrc(url, { admin: true });
  if (!previewSrc) {
    return (
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        Loading…
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={previewSrc}
      alt={alt || "Brand logo preview"}
      className="size-full object-contain object-center"
    />
  );
}

export default function AdminBrandLogoEditor({
  logos,
  onChange,
  disabled = false,
}: AdminBrandLogoEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    const slug = getAdminCampaignSlug();
    if (!slug) {
      setUploadError("Select a campaign before uploading logos.");
      return;
    }
    if (logos.length >= MAX_BRAND_LOGOS) {
      setUploadError(`You can add at most ${MAX_BRAND_LOGOS} brand logos.`);
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const url = await uploadBrandLogo(slug, file);
      onChange(
        withSortOrder([
          ...logos,
          {
            url,
            alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim(),
            sortOrder: logos.length,
          },
        ])
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const updateAlt = (index: number, alt: string) => {
    onChange(logos.map((logo, i) => (i === index ? { ...logo, alt } : logo)));
  };

  const removeLogo = (index: number) => {
    onChange(withSortOrder(logos.filter((_, i) => i !== index)));
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    onChange(withSortOrder(moveBrandLogo(logos, index, index - 1)));
  };

  const moveDown = (index: number) => {
    if (index >= logos.length - 1) return;
    onChange(withSortOrder(moveBrandLogo(logos, index, index + 1)));
  };

  return (
    <div className="space-y-4">
      <p className="text-[10px] text-slate-400 font-medium">
        Upload up to {MAX_BRAND_LOGOS} logos. Order controls left-to-right on the public form. When
        two brands collaborate, a separator appears between them.
      </p>

      {logos.length === 0 ? (
        <div className="border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
          No brand logos yet. Upload at least one for the public challenge form.
        </div>
      ) : (
        <div className="space-y-3">
          {logos.map((logo, index) => (
            <div
              key={`${logo.url}-${index}`}
              className="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-4 items-center border border-slate-200 p-4 bg-slate-50"
            >
              <div className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {index === 0 ? "First" : "Second"}
                </span>
                <span className="inline-flex h-14 w-[160px] items-center justify-center overflow-hidden bg-white border border-slate-200 p-2">
                  <BrandLogoPreview url={logo.url} alt={logo.alt} />
                </span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                  Alt text
                </label>
                <input
                  type="text"
                  value={logo.alt ?? ""}
                  onChange={(e) => updateAlt(index, e.target.value)}
                  disabled={disabled}
                  placeholder="Brand name for accessibility"
                  className="w-full bg-white border border-slate-200 p-3 text-slate-900 font-medium focus:outline-none focus:border-blue-900 rounded-sm"
                />
              </div>

              <div className="flex md:flex-col gap-2">
                <button
                  type="button"
                  onClick={() => moveUp(index)}
                  disabled={disabled || index === 0}
                  className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold uppercase tracking-widest hover:bg-slate-100 disabled:opacity-40"
                >
                  ↑ First
                </button>
                <button
                  type="button"
                  onClick={() => moveDown(index)}
                  disabled={disabled || index === logos.length - 1}
                  className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold uppercase tracking-widest hover:bg-slate-100 disabled:opacity-40"
                >
                  ↓ Second
                </button>
                <button
                  type="button"
                  onClick={() => removeLogo(index)}
                  disabled={disabled}
                  className="bg-red-50 text-red-600 border border-red-100 px-3 py-2 text-xs font-bold uppercase tracking-widest hover:bg-red-100"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleUpload(file);
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || uploading || logos.length >= MAX_BRAND_LOGOS}
          className="bg-slate-900 text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50"
        >
          {uploading ? "Uploading..." : "Upload logo"}
        </button>
        {logos.length > 0 ? (
          <button
            type="button"
            onClick={() => onChange([])}
            disabled={disabled}
            className="bg-white border border-slate-200 px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {uploadError ? <p className="text-sm text-red-600 font-medium">{uploadError}</p> : null}
    </div>
  );
}
