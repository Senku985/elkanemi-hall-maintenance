"use client";

import { useState, useTransition } from "react";

import { getPhotoLink } from "@/actions/photos";
import { Button } from "@/components/ui";

/** Downloads the photo only when someone asks to see it, to save their data. */
export function PhotoButton({ requestId, title }: { requestId: number; title: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function toggle() {
    if (url) {
      setVisible(!visible);
      return;
    }
    setFailed(false);
    startTransition(async () => {
      const link = await getPhotoLink(requestId).catch(() => null);
      setUrl(link);
      setVisible(link !== null);
      setFailed(link === null);
    });
  }

  return (
    <div className="space-y-4">
      <Button variant="plain" onClick={toggle} disabled={pending} aria-expanded={visible}>
        {pending ? "Loading photo…" : visible ? "Hide photo" : "View photo"}
      </Button>
      {failed && (
        <p role="alert" className="font-medium text-danger">
          The photo couldn&apos;t be loaded. Please try again.
        </p>
      )}
      {url && (
        // Hidden instead of removed, so showing it again doesn't download it twice.
        // eslint-disable-next-line @next/next/no-img-element -- the link expires, so it can't be cached
        <img
          src={url}
          alt={`Photo of the problem: ${title}`}
          hidden={!visible}
          className="w-full"
          onError={() => {
            setUrl(null);
            setVisible(false);
            setFailed(true);
          }}
        />
      )}
    </div>
  );
}
