const SIZE = 192;

/** The middle of a photo as a small square JPEG, which also drops where it was taken. */
export async function smallPhoto(file: File): Promise<File> {
  const photo = await createImageBitmap(file);
  const side = Math.min(photo.width, photo.height);
  const canvas = new OffscreenCanvas(SIZE, SIZE);
  canvas
    .getContext("2d")!
    .drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  photo.close();
  return new File([await canvas.convertToBlob({ type: "image/jpeg", quality: 0.86 })], "photo.jpg", { type: "image/jpeg" });
}
