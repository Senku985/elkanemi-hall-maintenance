const MAX_SIDE = 1600;
const QUALITY = 0.8;

/**
 * Shrinks a photo in the browser. A 5 MB phone photo becomes a few hundred KB.
 * Redrawing it also drops hidden data such as the GPS location.
 */
export async function resizePhoto(file: File): Promise<File> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  // JPEG has no transparency, so give transparent images a white background.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  if (!blob) throw new Error("The photo could not be converted");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}
