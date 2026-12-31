"use client";

import { useEffect, useRef, useState } from "react";

const MAX_OUTPUT_SIZE = 5 * 1024 * 1024;
const MAX_INPUT_SIZE = 25 * 1024 * 1024;
const MAX_DIMENSION = 1600;

type Props = {
  onPhotoChange: (file: File | null) => void;
  disabled?: boolean;
};

function isHeicFile(file: File) {
  const name = file.name.toLowerCase();

  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

async function decodeImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);

  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();

      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Unable to read this image."));

      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function convertToWebP(file: File): Promise<File> {
  let sourceFile = file;

  if (isHeicFile(file)) {
    // Dynamic import: prevents window is not defined during SSR.
    const { default: heic2any } = await import("heic2any");

    const converted = await heic2any({
      blob: file,
      toType: "image/jpeg",
      quality: 0.9,
    });

    const blob = Array.isArray(converted) ? converted[0] : converted;

    if (!blob) {
      throw new Error("Unable to convert HEIC / HEIF image.");
    }

    sourceFile = new File([blob], "review-photo-converted.jpg", {
      type: "image/jpeg",
    });
  }

  const image = await decodeImage(sourceFile);

  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight),
  );

  const canvas = document.createElement("canvas");

  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));

  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Image processing is unavailable.");
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  let quality = 0.85;
  let output: Blob | null = null;

  while (quality >= 0.4) {
    output = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", quality);
    });

    if (output && output.size <= MAX_OUTPUT_SIZE) {
      break;
    }

    quality = Math.round((quality - 0.1) * 100) / 100;
  }

  if (!output || output.size > MAX_OUTPUT_SIZE) {
    throw new Error(
      "Unable to optimize this photo below 5 MB. Please choose another image.",
    );
  }

  return new File([output], `velora-review-${Date.now()}.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });
}

export default function ReviewPhotoUpload({
  onPhotoChange,
  disabled = false,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!preview) return;

    return () => {
      URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function handleFileChange(file?: File) {
    if (!file || processing || disabled) return;

    setError("");

    if (file.size > MAX_INPUT_SIZE) {
      setError("Original photo must be 25 MB or smaller.");
      return;
    }

    const supported = file.type.startsWith("image/") || isHeicFile(file);

    if (!supported) {
      setError("Please select a valid image.");
      return;
    }

    setProcessing(true);

    try {
      const optimized = await convertToWebP(file);

      const nextPreview = URL.createObjectURL(optimized);

      setPhoto(optimized);
      setPreview(nextPreview);

      onPhotoChange(optimized);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to process this photo.",
      );
    } finally {
      setProcessing(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function removePhoto() {
    setPhoto(null);
    setPreview("");
    setError("");

    onPhotoChange(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <section className="mt-8">
      <div className="mb-3">
        <h3 className="font-serif text-lg text-[#76594c]">
          Add a Photo
          <span className="ml-2 text-xs font-normal text-[#a18d80]">
            (Optional)
          </span>
        </h3>

        <p className="mt-2 text-xs leading-6 text-[#99877c]">
          Share a photo of your Ve’ Lora experience. One photo per review.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        disabled={disabled || processing}
        onChange={(event) => {
          void handleFileChange(event.target.files?.[0]);
        }}
        className="hidden"
      />

      {preview ? (
        <div className="rounded-2xl border border-[#eadfd5] bg-[#fdfbf9] p-4">
          <div className="overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Review photo preview"
              className="max-h-72 w-full rounded-xl object-contain"
            />
          </div>

          <p className="mt-3 break-all text-xs text-[#99877c]">{photo?.name}</p>

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              disabled={disabled || processing}
              onClick={() => inputRef.current?.click()}
              className="flex-1 rounded-xl border border-[#d9c6b4] px-4 py-3 text-sm font-medium text-[#896b57] hover:bg-[#f8f0e8] disabled:opacity-50"
            >
              Replace Photo
            </button>

            <button
              type="button"
              disabled={disabled || processing}
              onClick={removePhoto}
              className="rounded-xl border border-[#ecd9d5] px-4 py-3 text-sm font-medium text-[#a65d50] hover:bg-[#fff5f2] disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || processing}
          onClick={() => inputRef.current?.click()}
          className="flex min-h-36 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#d9c6b4] bg-[#fdfbf9] px-5 py-7 text-center transition hover:border-[#b18b66] hover:bg-[#fbf5ef] disabled:opacity-50"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f4eee7] text-2xl text-[#a77d61]">
            ♧
          </span>

          <span className="mt-3 text-sm font-semibold text-[#896b57]">
            {processing ? "Processing Photo..." : "Choose a Photo"}
          </span>

          <span className="mt-2 text-xs text-[#a18d80]">
            JPG, PNG, WebP or iPhone HEIC/HEIF
          </span>

          <span className="mt-1 text-[11px] text-[#b1a196]">
            Maximum original size: 25 MB
          </span>
        </button>
      )}

      {processing && (
        <p className="mt-3 text-center text-xs text-[#98735e]">
          Optimizing your photo. Please wait...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-[#fff5f2] p-3 text-sm text-[#a65d50]"
        >
          {error}
        </p>
      )}

      <p className="mt-3 text-[11px] leading-5 text-[#b1a196]">
        Your photo will be optimized before upload. Maximum final size: 5 MB.
      </p>
    </section>
  );
}
