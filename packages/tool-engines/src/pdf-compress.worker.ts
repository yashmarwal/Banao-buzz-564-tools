/**
 * Runs the PDF compressor off the page: opening a big file, shrinking its pictures and saving it are all heavy,
 * and doing them on the page freezes the tab. Started by compressInBackground() in pdf-compress.ts.
 */
import { PDFDocument, EncryptedPDFError } from 'pdf-lib';
import { squeezePdfImages, dropPageThumbnails } from './pdf-compress';

const post = (message: Record<string, unknown>, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

self.onmessage = async (event: MessageEvent) => {
  const { bytes, maxSide, quality, stripInfo } = event.data as { bytes: Uint8Array; maxSide: number; quality: number; stripInfo: boolean };
  try {
    let doc: PDFDocument;
    try {
      doc = await PDFDocument.load(bytes, { updateMetadata: false });
    } catch (err) {
      if (err instanceof EncryptedPDFError) { post({ type: 'locked' }); return; }
      throw err;
    }
    const pageCount = doc.getPageCount();
    if (stripInfo) {
      doc.setTitle('');
      doc.setAuthor('');
      doc.setSubject('');
      doc.setKeywords([]);
      doc.setProducer('Banao Buzz');
      doc.setCreator('Banao Buzz');
    }
    dropPageThumbnails(doc);
    const squeezed = await squeezePdfImages(doc, { maxSide, quality, onProgress: (done, total) => post({ type: 'progress', phase: 'pictures', done, total }) });
    post({ type: 'progress', phase: 'saving', done: 0, total: 1 });
    const out = await doc.save({ useObjectStreams: true });
    post({ type: 'done', bytes: out, pageCount, found: squeezed.found, replaced: squeezed.replaced }, [out.buffer]);
  } catch (err: any) {
    post({ type: 'error', name: String(err?.name || 'Error'), message: String(err?.message || err) });
  }
};
