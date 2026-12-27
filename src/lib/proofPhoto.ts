import { api } from './api'

const MAX_SIDE = 1600
// The server refuses anything over 2 MB.
const MAX_BYTES = 1_900_000

// Phone photos are 3–12 MB, so shrink them here. Drawing an <img> also applies
// the photo's rotation, which the bare file only carries as metadata.
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No canvas')
    // JPEG has no transparency; without this a transparent PNG turns black.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.82, 0.6, 0.4]) {
      const blob = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, 'image/jpeg', quality)
      )
      if (blob && blob.size <= MAX_BYTES) return blob
    }
    throw new Error('Photo too large')
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Uploads the photo and returns the id that goes with the "done" call.
export async function uploadProofPhoto(file: File): Promise<number> {
  const form = new FormData()
  form.append('signatureImage', await shrink(file), `proof-${crypto.randomUUID()}.jpg`)
  const { data } = await api.post('/signatures', form)
  // This endpoint reports failures as a 200 without an id.
  if (typeof data?.signature_id !== 'number') throw new Error('Upload failed')
  return data.signature_id
}
