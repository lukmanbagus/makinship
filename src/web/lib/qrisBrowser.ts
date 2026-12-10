import QRCode from 'qrcode'
import jsQR from 'jsqr'

/** Membaca dan mendecode QRIS statis langsung dari file gambar di browser. */
export async function decodeQrisFromImageFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const maxDim = 1600
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.')

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)

    const imageData = ctx.getImageData(0, 0, width, height)
    const decoded = jsQR(imageData.data, width, height, {
      inversionAttempts: 'attemptBoth',
    })
    if (!decoded?.data) {
      throw new Error(
        'QR code tidak terbaca dari gambar. Pastikan gambar QRIS jelas dan tidak terpotong, atau tempel teks payload QRIS secara manual.',
      )
    }
    return decoded.data.trim()
  } finally {
    bitmap.close()
  }
}

/** Menghasilkan Data URL PNG untuk ditampilkan di tag <img> (kompatibel CSP img-src data:). */
export async function renderQrisDataUrl(
  payload: string,
  size = 320,
): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: size,
    color: {
      dark: '#111111',
      light: '#ffffff',
    },
  })
}

/** Menghasilkan kartu gambar QRIS PNG lengkap dengan nominal & kode pesanan untuk diunduh. */
export async function downloadQrisCardPng(params: {
  payload: string
  merchantName: string
  amountText: string
  referenceCode: string
  siteName?: string
  headerLabel?: string
  totalLabel?: string
}): Promise<void> {
  const qrUrl = await renderQrisDataUrl(params.payload, 360)
  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gagal memuat gambar QR.'))
    img.src = qrUrl
  })

  const width = 460
  const height = 600
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Latar belakang putih bersih
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  // Header strip
  ctx.fillStyle = '#faf7f5'
  ctx.fillRect(0, 0, width, 96)
  ctx.strokeStyle = '#efe7e2'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 96)
  ctx.lineTo(width, 96)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#da4c29'
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif'
  ctx.fillText(params.headerLabel || 'DYNAMIC QRIS PAYMENT', width / 2, 36)

  ctx.fillStyle = '#1f1f1f'
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif'
  ctx.fillText(params.merchantName.slice(0, 28), width / 2, 70)

  // Gambar QR di tengah
  ctx.drawImage(qrImg, (width - 340) / 2, 114, 340, 340)

  // Nominal & referensi
  ctx.fillStyle = '#6b6b6b'
  ctx.font = '600 13px system-ui, -apple-system, sans-serif'
  ctx.fillText(params.totalLabel || 'TOTAL PAYABLE', width / 2, 488)

  ctx.fillStyle = '#1f1f1f'
  ctx.font = '800 30px system-ui, -apple-system, sans-serif'
  ctx.fillText(params.amountText, width / 2, 524)

  ctx.fillStyle = '#6b6b6b'
  ctx.font = '600 14px monospace'
  ctx.fillText(params.referenceCode, width / 2, 558)

  if (params.siteName) {
    ctx.fillStyle = '#9b9b9b'
    ctx.font = '500 12px system-ui, -apple-system, sans-serif'
    ctx.fillText(params.siteName, width / 2, 584)
  }

  const link = document.createElement('a')
  link.download = `QRIS-${params.referenceCode}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}
