import { completeUpload, requestUpload } from '@allez/api-client';

const MB = 1024 * 1024;
const LIMITS: Record<string, number> = {
  'image/jpeg': 10 * MB,
  'image/png': 10 * MB,
  'image/webp': 10 * MB,
  'video/mp4': 100 * MB,
  'video/quicktime': 100 * MB,
};

export const ACCEPTED_TYPES = Object.keys(LIMITS).join(',');

/** The server checks this too. Checking here saves the user a wasted upload. */
export function checkFile(file: { type: string; size: number }): string | null {
  const limit = LIMITS[file.type];
  if (!limit) return 'Use a JPEG, PNG or WebP image, or an MP4 or MOV video.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > limit) return `This file is too large. The limit is ${limit / MB} MB.`;
  return null;
}

/** Sends the file straight to storage. The API only issues the URL and confirms the result. */
export async function uploadMedia(
  climbId: string,
  file: File,
  isPublic: boolean,
  onProgress: (share: number) => void,
) {
  const ticket = await requestUpload({ climbId, contentType: file.type, sizeBytes: file.size, isPublic });
  await put(ticket.uploadUrl, ticket.contentType, file, onProgress);
  return completeUpload(ticket.mediaId);
}

// XMLHttpRequest, because fetch cannot report upload progress.
function put(url: string, contentType: string, file: File, onProgress: (share: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const failed = () => reject(new Error('The upload failed. Check your connection and try again.'));
    const request = new XMLHttpRequest();
    request.open('PUT', url);
    request.setRequestHeader('Content-Type', contentType);
    request.upload.onprogress = (event) => onProgress(event.loaded / event.total);
    request.onload = () => (request.status < 300 ? resolve() : failed());
    request.onerror = failed;
    request.send(file);
  });
}
