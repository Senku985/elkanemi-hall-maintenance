"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui";
import { resizePhoto } from "@/lib/resize-photo";

type Props = {
  photo: File | null;
  onChange: (photo: File | null) => void;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  serverError?: string;
};

export function PhotoField({ photo, onChange, busy, onBusyChange, serverError }: Props) {
  const [problem, setProblem] = useState<string>();
  const error = problem ?? serverError;

  const previewUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setProblem(undefined);
    onBusyChange(true);
    try {
      onChange(await resizePhoto(file));
    } catch {
      onChange(null);
      setProblem("We couldn't read that photo. Try a JPEG or PNG, or take a new one.");
    } finally {
      onBusyChange(false);
      // Lets someone pick the same file again after removing it.
      input.value = "";
    }
  }

  return (
    <div>
      <label htmlFor="photo" className="font-semibold">
        Photo (optional)
      </label>
      <p id="photo-hint" className="text-muted">
        We shrink it before sending, to save your data.
      </p>
      {!photo && (
        <input
          id="photo"
          type="file"
          accept="image/*"
          onChange={choose}
          disabled={busy}
          aria-describedby={error ? "photo-error photo-hint" : "photo-hint"}
          className="mt-1 block w-full rounded-sm border border-muted bg-paper p-2 file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-sm file:border-0 file:bg-floor file:px-4 file:font-semibold"
        />
      )}
      <p role="status" className="mt-1">
        {busy && "Preparing photo…"}
      </p>
      {error && (
        <p id="photo-error" role="alert" className="mt-1 font-medium text-danger">
          {error}
        </p>
      )}
      {previewUrl && (
        <div className="mt-3 flex items-end gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
          <img src={previewUrl} alt="The photo you chose" className="max-h-48 border border-line" />
          <Button type="button" variant="plain" onClick={() => onChange(null)}>
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}
