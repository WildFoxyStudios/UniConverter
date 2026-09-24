// Pure client-side GIF89a encoder for converting video frames into animated GIF

export class GifEncoder {
  private width: number;
  private height: number;
  private delay: number; // in hundredths of a second (100 = 1s, 10 = 10fps)
  private repeat: number; // 0 = infinite
  private frames: Uint8Array[] = [];
  private palette: number[][] = []; // [r, g, b] 256 colors

  constructor(width: number, height: number, fps: number = 10) {
    this.width = width;
    this.height = height;
    this.delay = Math.max(1, Math.round(100 / fps));
    this.repeat = 0;
  }

  /**
   * Add a canvas ImageData frame to the animation
   */
  public addFrame(imageData: ImageData) {
    const data = imageData.data;
    const pixelCount = this.width * this.height;
    const indexedPixels = new Uint8Array(pixelCount);

    // If palette not built, build a standard 216-color websafe + 40 grayscale palette
    if (this.palette.length === 0) {
      this.initPalette();
    }

    for (let i = 0; i < pixelCount; i++) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      indexedPixels[i] = this.findClosestColor(r, g, b);
    }

    this.frames.push(indexedPixels);
  }

  private initPalette() {
    this.palette = [];
    // 6x6x6 color cube (216 colors)
    for (let r = 0; r < 6; r++) {
      for (let g = 0; g < 6; g++) {
        for (let b = 0; b < 6; b++) {
          this.palette.push([
            Math.round((r * 255) / 5),
            Math.round((g * 255) / 5),
            Math.round((b * 255) / 5),
          ]);
        }
      }
    }
    // 40 grayscale shades
    for (let i = 0; i < 40; i++) {
      const v = Math.round((i * 255) / 39);
      this.palette.push([v, v, v]);
    }
  }

  private findClosestColor(r: number, g: number, b: number): number {
    // Fast lookup
    const rIdx = Math.min(5, Math.round((r * 5) / 255));
    const gIdx = Math.min(5, Math.round((g * 5) / 255));
    const bIdx = Math.min(5, Math.round((b * 5) / 255));
    return rIdx * 36 + gIdx * 6 + bIdx;
  }

  /**
   * Finalize and encode the entire GIF into a Blob
   */
  public render(): Blob {
    const buffer: number[] = [];

    // Header
    this.writeString(buffer, 'GIF89a');

    // Logical Screen Descriptor
    this.writeShort(buffer, this.width);
    this.writeShort(buffer, this.height);
    buffer.push(0xf7); // Global color table flag = 1, 8 bits/pixel (256 colors)
    buffer.push(0); // Background color index
    buffer.push(0); // Pixel aspect ratio

    // Global Color Table (256 * 3 bytes)
    for (let i = 0; i < 256; i++) {
      const color = this.palette[i] || [0, 0, 0];
      buffer.push(color[0], color[1], color[2]);
    }

    // Netscape Application Block for Looping
    if (this.repeat >= 0) {
      buffer.push(0x21, 0xff, 0x0b);
      this.writeString(buffer, 'NETSCAPE2.0');
      buffer.push(0x03, 0x01);
      this.writeShort(buffer, this.repeat);
      buffer.push(0x00);
    }

    // Frames
    for (const frame of this.frames) {
      // Graphic Control Extension
      buffer.push(0x21, 0xf9, 0x04);
      buffer.push(0x00); // Packed: disposal method 0, no transparent color
      this.writeShort(buffer, this.delay);
      buffer.push(0x00); // Transparent color index
      buffer.push(0x00); // Block terminator

      // Image Descriptor
      buffer.push(0x2c);
      this.writeShort(buffer, 0); // Left position
      this.writeShort(buffer, 0); // Top position
      this.writeShort(buffer, this.width);
      this.writeShort(buffer, this.height);
      buffer.push(0x00); // Packed fields (no local color table)

      // LZW Raster Data
      this.writeLZW(buffer, frame);
    }

    // Trailer
    buffer.push(0x3b);

    return new Blob([new Uint8Array(buffer)], { type: 'image/gif' });
  }

  private writeString(buffer: number[], str: string) {
    for (let i = 0; i < str.length; i++) {
      buffer.push(str.charCodeAt(i));
    }
  }

  private writeShort(buffer: number[], val: number) {
    buffer.push(val & 0xff);
    buffer.push((val >> 8) & 0xff);
  }

  /**
   * Minimalist LZW compressor for GIF image data
   */
  private writeLZW(buffer: number[], pixels: Uint8Array) {
    const initCodeSize = 8;
    buffer.push(initCodeSize);

    const clearCode = 1 << initCodeSize; // 256
    const eoiCode = clearCode + 1; // 257

    let codeSize = initCodeSize + 1;
    let maxCode = 1 << codeSize;
    let nextCode = clearCode + 2;

    const dict = new Map<string, number>();

    const resetDict = () => {
      dict.clear();
      for (let i = 0; i < clearCode; i++) {
        dict.set(String(i), i);
      }
      codeSize = initCodeSize + 1;
      maxCode = 1 << codeSize;
      nextCode = clearCode + 2;
    };

    resetDict();

    const outputBits: number[] = [];
    let curByte = 0;
    let curBits = 0;

    const emit = (code: number) => {
      curByte |= code << curBits;
      curBits += codeSize;
      while (curBits >= 8) {
        outputBits.push(curByte & 0xff);
        curByte >>= 8;
        curBits -= 8;
      }
    };

    emit(clearCode);

    let prefix = String(pixels[0]);

    for (let i = 1; i < pixels.length; i++) {
      const k = pixels[i];
      const combined = prefix + ',' + k;

      if (dict.has(combined)) {
        prefix = combined;
      } else {
        emit(dict.get(prefix)!);

        if (nextCode < 4096) {
          dict.set(combined, nextCode++);
          if (nextCode > maxCode && codeSize < 12) {
            codeSize++;
            maxCode = 1 << codeSize;
          }
        } else {
          emit(clearCode);
          resetDict();
        }

        prefix = String(k);
      }
    }

    emit(dict.get(prefix)!);
    emit(eoiCode);

    if (curBits > 0) {
      outputBits.push(curByte & 0xff);
    }

    // Write sub-blocks (max 255 bytes per sub-block)
    let offset = 0;
    while (offset < outputBits.length) {
      const chunkSize = Math.min(255, outputBits.length - offset);
      buffer.push(chunkSize);
      for (let j = 0; j < chunkSize; j++) {
        buffer.push(outputBits[offset + j]);
      }
      offset += chunkSize;
    }

    buffer.push(0x00); // Block terminator
  }
}
