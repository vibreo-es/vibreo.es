import { useEffect, useState } from 'react';
import { getHeroVideoUrl, resolveHeroVideoTrack } from '@/lib/api';

// A catalogue link can exist before the matching MP4 is published.
// Ask about the leader alone, in parallel with the catalogue request.
export function useSongHeroVideo(uri?: string, sourceVideoId?: string) {
  const trackId = uri?.split(':').pop();
  const [availableTrack, setAvailableTrack] = useState<string | null>(null);

  useEffect(() => {
    if (!trackId) return;
    let cancelled = false;
    void resolveHeroVideoTrack({ trackIds: [trackId] })
      .then(({ track_id }) => {
        if (!cancelled) setAvailableTrack(track_id === trackId ? trackId : null);
      })
      .catch(() => {
        if (!cancelled) setAvailableTrack(null);
      });
    return () => { cancelled = true; };
  }, [trackId]);

  return trackId && trackId === availableTrack && sourceVideoId
    ? getHeroVideoUrl(trackId, sourceVideoId)
    : null;
}
