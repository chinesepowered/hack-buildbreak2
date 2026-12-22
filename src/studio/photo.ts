export type Photo = { file: Blob; url: string };

const LONGEST_SIDE = 1600;

/**
 * Redraws a photo at a sensible size. That also drops everything a phone hides inside the file, like
 * where it was taken.
 */
export async function preparePhoto(file: Blob): Promise<Photo> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("We can't read this picture. Try a JPEG or PNG.");
  });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { file: await (await fetch(url)).blob(), url };
}
