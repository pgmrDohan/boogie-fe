// Opens the system file chooser and resolves with the chosen image, or null if
// the user cancels. Must be called from a user gesture (click/tap handler).
export const pickImageFile = () =>
  new Promise<File | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.addEventListener("change", () => resolve(input.files?.[0] ?? null), {
      once: true,
    });
    input.addEventListener("cancel", () => resolve(null), {once: true});
    input.click();
  });

export type CropArea = {x: number; y: number; width: number; height: number};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

// Draws the cropped region of `src` onto a canvas and returns it as a JPEG,
// scaled down so the longest side is at most `maxSize` px.
export const cropToBlob = async (
  src: string,
  area: CropArea,
  maxSize = 1080,
) => {
  const image = await loadImage(src);
  const scale = Math.min(1, maxSize / Math.max(area.width, area.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  canvas
    .getContext("2d")
    ?.drawImage(
      image,
      area.x,
      area.y,
      area.width,
      area.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("crop failed"))),
      "image/jpeg",
      0.9,
    ),
  );
};
