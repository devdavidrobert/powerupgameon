"use client";

import { useRef, useState } from "react";
import { useResolvedImageSrc } from "@/features/campaignAssets/application/useResolvedImageSrc";
import { uploadQuestionOptionImage } from "../application/uploadQuestionOptionImage";

type OptionImageUploadProps = {
  questionId: string;
  optionIndex: number;
  imageUrl?: string | null;
  optionLabel: string;
  onUploaded: (imageUrl: string | null) => void;
  disabled?: boolean;
};

export default function OptionImageUpload({
  questionId,
  optionIndex,
  imageUrl,
  optionLabel,
  onUploaded,
  disabled = false,
}: OptionImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previewSrc = useResolvedImageSrc(imageUrl, { admin: true });

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const updated = await uploadQuestionOptionImage(questionId, optionIndex, file);
      const options = updated.options ?? [];
      const url = options[optionIndex]?.imageUrl ?? null;
      onUploaded(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      {previewSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewSrc}
          alt={optionLabel || `Option ${optionIndex + 1}`}
          className="h-14 w-14 object-contain bg-slate-50 border border-slate-200 p-1"
        />
      ) : (
        <div className="h-14 w-14 bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-[9px] font-bold text-slate-400 uppercase text-center px-1">
          No image
        </div>
      )}

      <div className="flex flex-wrap gap-1">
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
          className="bg-slate-800 text-white px-2 py-1 text-[9px] font-bold uppercase tracking-widest hover:bg-slate-700 disabled:opacity-50"
        >
          {uploading ? "..." : imageUrl ? "Replace" : "Image"}
        </button>
        {imageUrl ? (
          <button
            type="button"
            onClick={() => onUploaded(null)}
            disabled={disabled || uploading}
            className="bg-red-50 text-red-600 border border-red-100 px-2 py-1 text-[9px] font-bold uppercase tracking-widest hover:bg-red-100 disabled:opacity-50"
          >
            Remove
          </button>
        ) : null}
      </div>

      {error ? <p className="text-[10px] text-red-600 font-medium">{error}</p> : null}
    </div>
  );
}
