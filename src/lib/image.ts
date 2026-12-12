// Shrinks a phone photo to at most 1600 px on the long side as JPEG: readable for the model,
// small enough to upload on a weak 4G connection.
export async function compressImage(file: Blob, maxSide = 1600, quality = 0.85): Promise<{ base64: string; dataUrl: string; mimeType: string }> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('Could not open this image'))
      i.src = url
    })
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    return { dataUrl, base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' }
  } finally {
    URL.revokeObjectURL(url)
  }
}
