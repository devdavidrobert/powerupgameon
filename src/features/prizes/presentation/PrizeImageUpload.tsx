"use client";

import { useRef, useState } from "react";
import { useResolvedImageSrc } from "@/features/campaignAssets/application/useResolvedImageSrc";
import { uploadPrizeImage } from "../application/uploadPrizeImage";

type PrizeImageUploadProps = {
  prizeId: string;
  imageUrl?: string | null;
  prizeName: string;
  onUploaded: (imageUrl: string | null) => void;
  disabled?: boolean;
};

export default function PrizeImageUpload({
  prizeId,
  imageUrl,
  prizeName,
  onUploaded,
  disabled = false,
}: PrizeImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previewSrc = useResolvedImageSrc(imageUrl, { admin: true });

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const updated = await uploadPrizeImage(prizeId, file);
      onUploaded(updated.imageUrl ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      {previewSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewSrc}
          alt={prizeName}
          className="h-20 w-20 object-contain bg-slate-50 border border-slate-200 p-2 mx-auto"
        />
      ) : (
        <div className="h-20 w-20 mx-auto bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-400 uppercase text-center px-2">
          No image
        </div>
      )}

      <div className="flex flex-wrap gap-2 justify-center">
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
          disabled={disabled || uploading}
          className="bg-slate-900 text-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50"
        >
          {uploading ? "Uploading..." : imageUrl ? "Replace" : "Upload"}
        </button>
        {imageUrl ? (
          <button
            type="button"
            onClick={() => onUploaded(null)}
            disabled={disabled || uploading}
            className="bg-red-50 text-red-600 border border-red-100 px-3 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-red-100 disabled:opacity-50"
          >
            Remove
          </button>
        ) : null}
      </div>

      {error ? <p className="text-xs text-red-600 font-medium text-center">{error}</p> : null}
    </div>
  );
}
