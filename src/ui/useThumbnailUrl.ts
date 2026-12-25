import { useEffect, useState } from 'react';
import { useSpriteStore } from '../game/state/spriteStore';

/**
 * Hook to get a thumbnail URL for a custom image from IndexedDB.
 */
export function useThumbnailUrl(imageId: string | null): string | null {
  const [thumbnail, setThumbnail] = useState<{ imageId: string; url: string } | null>(null);
  const getImageBlob = useSpriteStore((s) => s.getImageBlob);

  useEffect(() => {
    if (!imageId) return;

    let cancelled = false;
    let objectUrl: string | null = null;

    (async () => {
      const blob = await getImageBlob(imageId);
      if (!blob || cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setThumbnail({ imageId, url: objectUrl });
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId, getImageBlob]);

  // A URL for a previous image is already revoked, so never hand it out
  return thumbnail?.imageId === imageId ? thumbnail.url : null;
}
