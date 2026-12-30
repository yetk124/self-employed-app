const THUMBNAIL_SIZE = 240
const RECEIPT_MAX_SIDE = 1600

function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('사진을 열지 못했어요.'))
    image.src = url
  }).finally(() => URL.revokeObjectURL(url))
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return { canvas, context: canvas.getContext('2d')! }
}

/** 가운데를 기준으로 자른 정사각형 썸네일(data URL) */
export async function createThumbnail(file: File) {
  const image = await loadImage(file)
  const { canvas, context } = createCanvas(THUMBNAIL_SIZE, THUMBNAIL_SIZE)
  const scale = Math.max(THUMBNAIL_SIZE / image.width, THUMBNAIL_SIZE / image.height)
  const width = image.width * scale
  const height = image.height * scale
  context.drawImage(image, (THUMBNAIL_SIZE - width) / 2, (THUMBNAIL_SIZE - height) / 2, width, height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

/** 영수증 사진을 업로드용으로 줄인다. blob 은 전송, url 은 미리보기에 쓴다. */
export async function resizeForUpload(file: File): Promise<{ blob: Blob; url: string }> {
  const image = await loadImage(file)
  const scale = Math.min(1, RECEIPT_MAX_SIDE / Math.max(image.width, image.height))
  const { canvas, context } = createCanvas(image.width * scale, image.height * scale)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  if (!blob) throw new Error('사진을 줄이지 못했어요.')
  return { blob, url: canvas.toDataURL('image/jpeg', 0.7) }
}
