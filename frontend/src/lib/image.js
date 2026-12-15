/**
 * Shrink a photo before upload so phone pictures (often 4–8 MB) upload fast on a
 * slow connection. Makes a WebP file where the browser can (older Safari makes JPEG).
 * The server turns every upload into an optimised WebP anyway; this only saves
 * upload time. Returns the original file if it is already small or the browser
 * cannot read it.
 */
export async function shrinkImage(file, { maxSide = 1600, quality = 0.9 } = {}) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file

  try {
    // Reading through createImageBitmap also turns a phone photo upright.
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))

    if (scale === 1 && file.size < 1_000_000) {
      bitmap.close()
      return file
    }

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)

    const context = canvas.getContext('2d')
    context.fillStyle = '#ffffff' // transparent PNGs would turn black as JPEG
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()

    // A browser that cannot make WebP returns a PNG instead: use JPEG then.
    let blob = await toBlob(canvas, 'image/webp', quality)
    if (blob?.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality)
    if (!blob || blob.size >= file.size) return file

    const name = file.name.replace(/\.[^.]+$/, '') || 'photo'
    const extension = blob.type === 'image/webp' ? 'webp' : 'jpg'
    return new File([blob], `${name}.${extension}`, { type: blob.type })
  } catch {
    return file
  }
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}
