import type { DownloadFile } from './session';

/** Browser download of a result file. Object URLs it creates are revoked afterwards. */
export function saveFile({ filename, mimeType, content }: DownloadFile): void {
  let url: string;
  let createdUrl = false;

  if (typeof content === 'string' && content.startsWith('data:')) {
    url = content;
  } else {
    const blob = content instanceof Blob ? content : new Blob([content as BlobPart], { type: mimeType });
    url = URL.createObjectURL(blob);
    createdUrl = true;
  }

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // Revoking immediately can cancel the download in some browsers.
  if (createdUrl) setTimeout(() => URL.revokeObjectURL(url), 1000);
}
