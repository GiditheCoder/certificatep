/**
 * Signature images for certificates: only the ink, on a transparent background, cropped tight.
 *
 * An uploaded signature is usually a photo or scan of dark ink on lighter paper, often with uneven
 * light. The paper's brightness is estimated across the image (brightest values in a coarse grid,
 * smoothed), and each pixel becomes transparent in proportion to how close it is to that local
 * paper tone. That keeps the ink's own colour and soft edges, without an AI model to download.
 */

const MAX_SIDE = 1600;
/** How much darker than the paper a pixel must be to start counting as ink, and to be fully opaque. */
const INK_START = 28;
const INK_FULL = 90;
/** Pixels with less opacity than this are dropped when cropping. */
const CROP_ALPHA = 24;
const PADDING = 12;

const luminance = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

const loadImage = (file: Blob) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This image could not be read. Try a PNG or JPG."));
    };
    image.src = url;
  });

const toPngFile = (canvas: HTMLCanvasElement, name: string) =>
  new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(new File([blob], name, { type: "image/png" })) : reject(new Error("Could not save the signature."))),
      "image/png"
    )
  );

/** Crops a canvas to its visible pixels (plus a little padding). Null when nothing is drawn. */
export const cropToInk = (source: HTMLCanvasElement): HTMLCanvasElement | null => {
  const context = source.getContext("2d");
  if (!context) return null;
  const { width, height } = source;
  const { data } = context.getImageData(0, 0, width, height);
  let top = height;
  let left = width;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) < CROP_ALPHA) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return null;
  left = Math.max(0, left - PADDING);
  top = Math.max(0, top - PADDING);
  right = Math.min(width - 1, right + PADDING);
  bottom = Math.min(height - 1, bottom + PADDING);
  const cropped = document.createElement("canvas");
  cropped.width = right - left + 1;
  cropped.height = bottom - top + 1;
  cropped.getContext("2d")?.drawImage(source, left, top, cropped.width, cropped.height, 0, 0, cropped.width, cropped.height);
  return cropped;
};

/** Paper brightness around each pixel: the brightest tone in each grid cell, smoothed with its neighbours. */
const paperTone = (data: Uint8ClampedArray, width: number, height: number) => {
  const cell = Math.max(8, Math.round(Math.max(width, height) / 24));
  const columns = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const brightest = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      // The 90th percentile rather than the maximum, so specks of glare don't count as paper.
      const values: number[] = [];
      for (let y = row * cell; y < Math.min(height, (row + 1) * cell); y += 2) {
        for (let x = column * cell; x < Math.min(width, (column + 1) * cell); x += 2) {
          const i = (y * width + x) * 4;
          values.push(luminance(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0));
        }
      }
      values.sort((a, b) => a - b);
      brightest[row * columns + column] = values[Math.floor(values.length * 0.9)] ?? 255;
    }
  }
  // Each cell takes the brightest of its 3×3 neighbourhood: a cell full of ink then still sees paper.
  const smoothed = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      let best = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const r = row + dy;
          const c = column + dx;
          if (r >= 0 && r < rows && c >= 0 && c < columns) best = Math.max(best, brightest[r * columns + c] ?? 0);
        }
      }
      smoothed[row * columns + column] = best;
    }
  }
  return (x: number, y: number) => smoothed[Math.min(rows - 1, Math.floor(y / cell)) * columns + Math.min(columns - 1, Math.floor(x / cell))] ?? 255;
};

/**
 * Clears visible pixels with fewer than SPECK_NEIGHBOURS visible neighbours: grain and dust in dark,
 * noisy corners of a photo, which would otherwise print as dots and stretch the crop.
 */
const SPECK_NEIGHBOURS = 3;
const removeSpecks = (data: Uint8ClampedArray, width: number, height: number) => {
  const visible = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p += 1) visible[p] = (data[p * 4 + 3] ?? 0) >= CROP_ALPHA ? 1 : 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!visible[y * width + x]) continue;
      let neighbours = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if ((dx || dy) && visible[(y + dy) * width + (x + dx)] && x + dx >= 0 && x + dx < width) neighbours += 1;
        }
      }
      if (neighbours < SPECK_NEIGHBOURS) data[(y * width + x) * 4 + 3] = 0;
    }
  }
};

/**
 * Removes the paper from an uploaded signature and crops to the ink. Throws when no ink is found
 * (a blank or very faint image).
 */
export const removeSignatureBackground = async (file: File): Promise<File> => {
  const image = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Your browser couldn't process this image.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data, width, height } = pixels;
  const paperAt = paperTone(data, width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const darker = paperAt(x, y) - luminance(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
      const inkness = Math.min(1, Math.max(0, (darker - INK_START) / (INK_FULL - INK_START)));
      data[i + 3] = Math.round((data[i + 3] ?? 255) * inkness);
    }
  }
  removeSpecks(data, width, height);
  context.putImageData(pixels, 0, 0);

  const cropped = cropToInk(canvas);
  if (!cropped) throw new Error("No signature was found in this image. Use a clear photo of dark ink on light paper.");
  return toPngFile(cropped, `${file.name.replace(/\.[^.]+$/, "") || "signature"}.png`);
};

/** A drawn signature as a cropped, transparent PNG file, or null when nothing was drawn. */
export const drawnSignatureFile = async (canvas: HTMLCanvasElement, name = "signature.png") => {
  const cropped = cropToInk(canvas);
  return cropped ? toPngFile(cropped, name) : null;
};
