/**
 * EXIF Metadata Engine & Sanitizer
 * Client-side binary parsing of EXIF/TIFF tags and metadata scrubbing for complete privacy
 */

export interface ExifData {
  hasExif: boolean;
  make?: string;
  model?: string;
  software?: string;
  dateTime?: string;
  dateTimeOriginal?: string;
  exposureTime?: string;
  fNumber?: string;
  iso?: number;
  focalLength?: string;
  lensModel?: string;
  gps?: {
    latitude: number;
    longitude: number;
    altitude?: number;
    mapsUrl: string;
  };
  rawTags: Record<string, string | number>;
}

/**
 * Parses binary EXIF tags from a JPEG / TIFF ArrayBuffer
 */
export function parseExifFromArrayBuffer(buffer: ArrayBuffer): ExifData {
  const dataView = new DataView(buffer);
  const result: ExifData = {
    hasExif: false,
    rawTags: {},
  };

  // Must be JPEG: starts with 0xFFD8
  if (dataView.byteLength < 4 || dataView.getUint16(0, false) !== 0xffd8) {
    return result;
  }

  let offset = 2;
  const length = dataView.byteLength;

  while (offset < length) {
    if (offset + 4 > length) break;
    const marker = dataView.getUint16(offset, false);
    offset += 2;

    // Check for APP1 marker (0xFFE1) containing EXIF
    if (marker === 0xffe1) {
      const app1Length = dataView.getUint16(offset, false);
      const app1End = offset + app1Length;
      offset += 2;

      // Check for 'Exif\0\0' header (0x45786966 0x0000)
      if (
        offset + 6 <= length &&
        dataView.getUint32(offset, false) === 0x45786966 &&
        dataView.getUint16(offset + 4, false) === 0x0000
      ) {
        result.hasExif = true;
        offset += 6; // start of TIFF header

        const tiffStart = offset;
        if (tiffStart + 8 > length) break;

        // Byte order: 0x4949 ('II' = little endian) or 0x4D4D ('MM' = big endian)
        const byteOrder = dataView.getUint16(tiffStart, false);
        const littleEndian = byteOrder === 0x4949;

        // Check 42 (0x002A) magic number
        if (dataView.getUint16(tiffStart + 2, littleEndian) !== 0x002a) {
          break;
        }

        const firstIfdOffset = dataView.getUint32(tiffStart + 4, littleEndian);
        const ifdOffset = tiffStart + firstIfdOffset;

        parseIfd(dataView, tiffStart, ifdOffset, littleEndian, result, app1End);
      }
      break;
    } else if ((marker & 0xff00) === 0xff00 && marker !== 0xffd8 && marker !== 0xffd9) {
      // Skip other JPEG markers
      const markerLength = dataView.getUint16(offset, false);
      offset += markerLength;
    } else {
      break;
    }
  }

  return result;
}

function parseIfd(
  view: DataView,
  tiffStart: number,
  offset: number,
  littleEndian: boolean,
  result: ExifData,
  app1End: number
) {
  if (offset + 2 > app1End || offset < tiffStart) return;

  const entriesCount = view.getUint16(offset, littleEndian);
  offset += 2;

  let subExifOffset = 0;
  let gpsOffset = 0;

  for (let i = 0; i < entriesCount; i++) {
    const entryOffset = offset + i * 12;
    if (entryOffset + 12 > app1End) break;

    const tag = view.getUint16(entryOffset, littleEndian);
    const type = view.getUint16(entryOffset + 2, littleEndian);
    const count = view.getUint32(entryOffset + 4, littleEndian);
    const valueOffset = entryOffset + 8;

    const val = readTagValue(view, tiffStart, type, count, valueOffset, littleEndian, app1End);

    if (tag === 0x8769) {
      // Exif IFD Pointer
      subExifOffset = tiffStart + (val as number);
    } else if (tag === 0x8825) {
      // GPS IFD Pointer
      gpsOffset = tiffStart + (val as number);
    } else {
      mapTag(tag, val, result);
    }
  }

  // Parse SubExif IFD if present
  if (subExifOffset > 0 && subExifOffset + 2 <= app1End) {
    const subCount = view.getUint16(subExifOffset, littleEndian);
    const subEntriesOffset = subExifOffset + 2;
    for (let i = 0; i < subCount; i++) {
      const eOffset = subEntriesOffset + i * 12;
      if (eOffset + 12 > app1End) break;
      const tag = view.getUint16(eOffset, littleEndian);
      const type = view.getUint16(eOffset + 2, littleEndian);
      const count = view.getUint32(eOffset + 4, littleEndian);
      const val = readTagValue(view, tiffStart, type, count, eOffset + 8, littleEndian, app1End);
      mapTag(tag, val, result);
    }
  }

  // Parse GPS IFD if present
  if (gpsOffset > 0 && gpsOffset + 2 <= app1End) {
    parseGpsIfd(view, tiffStart, gpsOffset, littleEndian, result, app1End);
  }
}

function parseGpsIfd(
  view: DataView,
  tiffStart: number,
  gpsOffset: number,
  littleEndian: boolean,
  result: ExifData,
  app1End: number
) {
  const count = view.getUint16(gpsOffset, littleEndian);
  const entriesOffset = gpsOffset + 2;

  let latRef = 'N';
  let lonRef = 'E';
  let latCoords: number[] | null = null;
  let lonCoords: number[] | null = null;
  let alt: number | undefined;

  for (let i = 0; i < count; i++) {
    const eOffset = entriesOffset + i * 12;
    if (eOffset + 12 > app1End) break;

    const tag = view.getUint16(eOffset, littleEndian);
    const type = view.getUint16(eOffset + 2, littleEndian);
    const valCount = view.getUint32(eOffset + 4, littleEndian);
    const val = readTagValue(view, tiffStart, type, valCount, eOffset + 8, littleEndian, app1End);

    if (tag === 0x0001 && typeof val === 'string') latRef = val;
    if (tag === 0x0002 && Array.isArray(val)) latCoords = val;
    if (tag === 0x0003 && typeof val === 'string') lonRef = val;
    if (tag === 0x0004 && Array.isArray(val)) lonCoords = val;
    if (tag === 0x0006 && typeof val === 'number') alt = val;
  }

  if (latCoords && lonCoords && latCoords.length >= 3 && lonCoords.length >= 3) {
    const lat = (latCoords[0] + latCoords[1] / 60 + latCoords[2] / 3600) * (latRef === 'S' ? -1 : 1);
    const lon = (lonCoords[0] + lonCoords[1] / 60 + lonCoords[2] / 3600) * (lonRef === 'W' ? -1 : 1);
    const cleanLat = Number(lat.toFixed(6));
    const cleanLon = Number(lon.toFixed(6));

    result.gps = {
      latitude: cleanLat,
      longitude: cleanLon,
      altitude: alt ? Number(alt.toFixed(1)) : undefined,
      mapsUrl: `https://www.google.com/maps?q=${cleanLat},${cleanLon}`,
    };
  }
}

function readTagValue(
  view: DataView,
  tiffStart: number,
  type: number,
  count: number,
  valOffset: number,
  littleEndian: boolean,
  app1End: number
): string | number | number[] {
  // Types: 1=BYTE, 2=ASCII, 3=SHORT, 4=LONG, 5=RATIONAL, 7=UNDEFINED, 9=SLONG, 10=SRATIONAL
  if (type === 2) {
    // ASCII string
    const stringOffset = count > 4 ? tiffStart + view.getUint32(valOffset, littleEndian) : valOffset;
    if (stringOffset + count > app1End) return '';
    let str = '';
    for (let j = 0; j < count - 1; j++) {
      const c = view.getUint8(stringOffset + j);
      if (c === 0) break;
      str += String.fromCharCode(c);
    }
    return str.trim();
  }

  if (type === 3) {
    // SHORT (16-bit)
    return view.getUint16(valOffset, littleEndian);
  }

  if (type === 4) {
    // LONG (32-bit)
    return view.getUint32(valOffset, littleEndian);
  }

  if (type === 5) {
    // RATIONAL (two 32-bit uints: numerator / denominator)
    const ratOffset = tiffStart + view.getUint32(valOffset, littleEndian);
    if (ratOffset + count * 8 > app1End) return 0;

    if (count === 1) {
      const num = view.getUint32(ratOffset, littleEndian);
      const den = view.getUint32(ratOffset + 4, littleEndian);
      return den === 0 ? 0 : num / den;
    } else {
      const arr: number[] = [];
      for (let k = 0; k < count; k++) {
        const num = view.getUint32(ratOffset + k * 8, littleEndian);
        const den = view.getUint32(ratOffset + k * 8 + 4, littleEndian);
        arr.push(den === 0 ? 0 : num / den);
      }
      return arr;
    }
  }

  return view.getUint32(valOffset, littleEndian);
}

function mapTag(tag: number, val: unknown, result: ExifData) {
  if (val === undefined || val === null) return;

  switch (tag) {
    case 0x010f: // Make
      result.make = String(val);
      result.rawTags['Make'] = String(val);
      break;
    case 0x0110: // Model
      result.model = String(val);
      result.rawTags['Model'] = String(val);
      break;
    case 0x0131: // Software
      result.software = String(val);
      result.rawTags['Software'] = String(val);
      break;
    case 0x0132: // DateTime
      result.dateTime = String(val);
      result.rawTags['DateTime'] = String(val);
      break;
    case 0x9003: // DateTimeOriginal
      result.dateTimeOriginal = String(val);
      result.rawTags['DateTimeOriginal'] = String(val);
      break;
    case 0x829a: // ExposureTime
      result.exposureTime = typeof val === 'number' ? (val < 1 ? `1/${Math.round(1 / val)}s` : `${val}s`) : String(val);
      result.rawTags['ExposureTime'] = result.exposureTime;
      break;
    case 0x829d: // FNumber
      result.fNumber = typeof val === 'number' ? `f/${val.toFixed(1)}` : String(val);
      result.rawTags['FNumber'] = result.fNumber;
      break;
    case 0x8827: // ISO
      result.iso = Number(val);
      result.rawTags['ISO'] = Number(val);
      break;
    case 0x920a: // FocalLength
      result.focalLength = typeof val === 'number' ? `${Math.round(val)} mm` : String(val);
      result.rawTags['FocalLength'] = result.focalLength;
      break;
    case 0xa434: // LensModel
      result.lensModel = String(val);
      result.rawTags['LensModel'] = String(val);
      break;
    default:
      break;
  }
}

/**
 * 100% Client-Side metadata sanitizer.
 * Cleans all EXIF, GPS, camera, and author tags by re-rendering pixels through Canvas.
 */
export async function stripExifFromImage(
  imageFile: File | Blob,
  outputFormat: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
  quality: number = 0.95
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(imageFile);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to generate sanitized image'));
        },
        outputFormat,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for EXIF scrubbing'));
    };

    img.src = url;
  });
}
