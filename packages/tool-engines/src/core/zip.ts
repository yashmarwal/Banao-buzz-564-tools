/**
 * A small ZIP writer (store method, no compression). Images, PDFs and .pptx parts are already compressed or
 * XML small enough that deflating buys little, and "stored" is the simplest format every unzip tool opens.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export interface ZipFile {
  name: string;
  data: Uint8Array;
}

/** "photo.png" twice becomes "photo.png" and "photo (2).png" so nothing silently overwrites. */
function uniqueNames(files: ZipFile[]): string[] {
  const seen = new Set<string>();
  return files.map(({ name }) => {
    let candidate = name;
    if (seen.has(candidate)) {
      const dot = name.lastIndexOf('.');
      const stem = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot) : '';
      let n = 2;
      while (seen.has((candidate = `${stem} (${n})${ext}`))) n++;
    }
    seen.add(candidate);
    return candidate;
  });
}

function dosDateTime(date: Date): { time: number; day: number } {
  const year = Math.max(1980, date.getFullYear());
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    day: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  };
}

export function createZip(files: ZipFile[], now: Date = new Date()): Uint8Array {
  const names = uniqueNames(files).map((n) => new TextEncoder().encode(n));
  const { time, day } = dosDateTime(now);
  const GENERAL_FLAGS = 0x0800; // file names are UTF-8

  let total = 22;
  files.forEach((f, i) => { total += 30 + names[i].length + f.data.length + 46 + names[i].length; });
  if (total > 0xffffffff) throw new Error('The files add up to more than 4 GB, which a ZIP file here cannot hold.');

  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  let p = 0;
  const offsets: number[] = [];
  const crcs: number[] = [];

  files.forEach((f, i) => {
    const crc = crc32(f.data);
    crcs.push(crc);
    offsets.push(p);
    dv.setUint32(p, 0x04034b50, true);
    dv.setUint16(p + 4, 20, true);
    dv.setUint16(p + 6, GENERAL_FLAGS, true);
    dv.setUint16(p + 8, 0, true); // stored
    dv.setUint16(p + 10, time, true);
    dv.setUint16(p + 12, day, true);
    dv.setUint32(p + 14, crc, true);
    dv.setUint32(p + 18, f.data.length, true);
    dv.setUint32(p + 22, f.data.length, true);
    dv.setUint16(p + 26, names[i].length, true);
    dv.setUint16(p + 28, 0, true);
    out.set(names[i], p + 30);
    out.set(f.data, p + 30 + names[i].length);
    p += 30 + names[i].length + f.data.length;
  });

  const centralStart = p;
  files.forEach((f, i) => {
    dv.setUint32(p, 0x02014b50, true);
    dv.setUint16(p + 4, 20, true);
    dv.setUint16(p + 6, 20, true);
    dv.setUint16(p + 8, GENERAL_FLAGS, true);
    dv.setUint16(p + 10, 0, true);
    dv.setUint16(p + 12, time, true);
    dv.setUint16(p + 14, day, true);
    dv.setUint32(p + 16, crcs[i], true);
    dv.setUint32(p + 20, f.data.length, true);
    dv.setUint32(p + 24, f.data.length, true);
    dv.setUint16(p + 28, names[i].length, true);
    dv.setUint32(p + 42, offsets[i], true);
    out.set(names[i], p + 46);
    p += 46 + names[i].length;
  });

  dv.setUint32(p, 0x06054b50, true);
  dv.setUint16(p + 8, files.length, true);
  dv.setUint16(p + 10, files.length, true);
  dv.setUint32(p + 12, p - centralStart, true);
  dv.setUint32(p + 16, centralStart, true);
  return out;
}
