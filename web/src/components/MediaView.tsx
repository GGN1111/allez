/** File URLs work for an hour, so lists are fetched again well before that, but not while someone is watching. */
export const MEDIA_QUERY = { staleTime: 30 * 60 * 1000, refetchOnWindowFocus: false } as const;

export const MediaView = ({ url, contentType }: { url: string; contentType: string }) =>
  contentType.startsWith('video/') ? (
    <video src={url} controls preload="metadata" className="aspect-video w-full rounded bg-black" />
  ) : (
    <img src={url} alt="Beta for this climb" loading="lazy" className="aspect-video w-full rounded bg-black object-contain" />
  );
