// The photo every filter thumbnail is previewed on.

export const SAMPLE_SRC = "/thumb-sample.jpg";

let img: HTMLImageElement | null = null;

/** Returns the sample photo once it has loaded (null until then; cards show their swatch meanwhile). */
export function sampleImage() {
  if (typeof window === "undefined") return null;
  if (!img) {
    img = new Image();
    img.decoding = "async";
    img.src = SAMPLE_SRC;
  }
  return img.complete && img.naturalWidth ? img : null;
}
