/**
 * EMVCo MPM / QRIS Indonesia TLV parser, CRC-16/CCITT-FALSE calculator,
 * validator, and Static-to-Dynamic QRIS converter.
 */

import type { QrisMode } from './types'

export interface TlvField {
  tag: string
  value: string
}

export interface ParsedQrisInfo {
  valid: boolean
  merchantName: string
  merchantCity: string
  countryCode: string
  pointOfInitiation: string
  acquirer: string
  isStatic: boolean
  isTransferQris: boolean
  rawPayload: string
}

export interface DynamicQrisOptions {
  mode?: QrisMode
  orderRef?: string
  includeOrderRef?: boolean
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF, xorOut 0x0000). */
export function computeCrc16Ccitt(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let crc = 0xffff
  for (const byte of bytes) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff
      } else {
        crc = (crc << 1) & 0xffff
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function parseTlv(payload: string): TlvField[] | null {
  const fields: TlvField[] = []
  let offset = 0
  while (offset < payload.length) {
    if (offset + 4 > payload.length) return null
    const tag = payload.slice(offset, offset + 2)
    const lenStr = payload.slice(offset + 2, offset + 4)
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) return null
    const length = Number(lenStr)
    const valueStart = offset + 4
    const valueEnd = valueStart + length
    if (valueEnd > payload.length) return null
    const value = payload.slice(valueStart, valueEnd)
    fields.push({ tag, value })
    offset = valueEnd
  }
  return fields
}

export function encodeTlv(fields: TlvField[]): string {
  let out = ''
  for (const field of fields) {
    const length = field.value.length
    if (length > 99) {
      throw new Error(`Nilai TLV terlalu panjang untuk tag ${field.tag}.`)
    }
    out += `${field.tag}${String(length).padStart(2, '0')}${field.value}`
  }
  return out
}

function extractAcquirer(fields: TlvField[]): string {
  for (const field of fields) {
    const num = Number(field.tag)
    if (num >= 26 && num <= 45) {
      const sub = parseTlv(field.value)
      const domain = sub?.find((item) => item.tag === '00')?.value
      if (domain) return domain.trim()
    }
  }
  return ''
}

function detectTransferQris(fields: TlvField[]): boolean {
  const tag62 = fields.find((f) => f.tag === '62')
  if (tag62) {
    const subs = parseTlv(tag62.value) ?? []
    const purpose = subs.find((s) => s.tag === '08')?.value?.toUpperCase()
    if (purpose === 'TQRF' || purpose === 'DMCT') return true
  }
  return false
}

export function validateQrisPayload(
  rawInput: string,
): { ok: true; info: ParsedQrisInfo } | { ok: false; error: string } {
  const raw = rawInput.trim()
  if (!raw || raw.length < 30) {
    return { ok: false, error: 'Payload QRIS tidak valid atau terlalu pendek.' }
  }
  if (!raw.startsWith('000201')) {
    return {
      ok: false,
      error:
        'Format QRIS tidak dikenali (harus diawali 000201). Pastikan yang diunggah adalah QRIS Merchant/Bisnis, bukan tautan QR Minta DANA personal.',
    }
  }

  const fields = parseTlv(raw)
  if (!fields || fields.length < 5) {
    return { ok: false, error: 'Struktur TLV QRIS tidak valid.' }
  }

  const last = fields[fields.length - 1]
  if (last.tag !== '63' || last.value.length !== 4) {
    return { ok: false, error: 'Checksum CRC-16 QRIS (tag 63) tidak ditemukan.' }
  }

  const bodyWithoutCrc = raw.slice(0, raw.length - 4)
  const expectedCrc = computeCrc16Ccitt(bodyWithoutCrc)
  if (expectedCrc !== last.value.toUpperCase()) {
    return {
      ok: false,
      error:
        'Checksum CRC-16 QRIS tidak cocok. Pastikan payload lengkap dan tidak terpotong.',
    }
  }

  const byTag = new Map<string, string>()
  for (const field of fields) {
    if (!byTag.has(field.tag)) byTag.set(field.tag, field.value)
  }

  const countryCode = (byTag.get('58') ?? '').toUpperCase()
  if (countryCode !== 'ID') {
    return {
      ok: false,
      error: 'QRIS harus berkode negara Indonesia (ID).',
    }
  }

  const pointOfInitiation = byTag.get('01') ?? '11'
  const merchantName = (byTag.get('59') ?? 'Merchant').trim()
  const merchantCity = (byTag.get('60') ?? '').trim()
  const acquirer = extractAcquirer(fields)
  const isTransferQris = detectTransferQris(fields)

  return {
    ok: true,
    info: {
      valid: true,
      merchantName,
      merchantCity,
      countryCode,
      pointOfInitiation,
      acquirer,
      isStatic: pointOfInitiation === '11',
      isTransferQris,
      rawPayload: raw,
    },
  }
}

export function sanitizeOrderRefForQris(orderRef: string): string {
  return orderRef.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 25)
}

/**
 * Mengubah payload QRIS Statis (mis. DANA Bisnis) menjadi QRIS bernominal:
 * - mode 'dynamic' (default): ubah Tag 01 -> 12, sisipkan Tag 54 (nominal) sebelum Tag 58, hitung ulang CRC-16.
 * - mode 'static_amount': pertahankan Tag 01 = 11 (statis), sisipkan Tag 54 (nominal), hitung ulang CRC-16.
 * - mode 'static_raw': kembalikan QRIS statis asli tanpa modifikasi (pembeli input nominal manual).
 *
 * Tag 62 tidak diubah secara default karena banyak acquirer (termasuk DANA) menolak
 * Bill Number (62.01) yang tidak terdaftar di sisi acquirer saat tombol Bayar ditekan.
 */
export function convertStaticToDynamicQris(
  staticPayload: string,
  amount: number,
  options: DynamicQrisOptions = {},
): string {
  const validation = validateQrisPayload(staticPayload)
  if (!validation.ok) {
    throw new Error(validation.error)
  }

  const mode: QrisMode = options.mode ?? 'dynamic'
  if (mode === 'static_raw') {
    return validation.info.rawPayload
  }

  const roundedAmount = Math.trunc(amount)
  if (!Number.isFinite(roundedAmount) || roundedAmount < 1) {
    throw new Error('Nominal QRIS harus minimal Rp 1.')
  }

  const originalFields = parseTlv(validation.info.rawPayload)
  if (!originalFields) {
    throw new Error('Gagal mem-parse struktur QRIS.')
  }

  const targetPointOfInitiation = mode === 'static_amount' ? '11' : '12'
  const cleanRef =
    options.includeOrderRef === true && options.orderRef
      ? sanitizeOrderRefForQris(options.orderRef)
      : ''

  // Pertahankan urutan tag asli persis seperti QRIS sumber
  const working: TlvField[] = []
  let hasTag01 = false
  let hasTag62 = false

  for (const field of originalFields) {
    if (field.tag === '63' || field.tag === '54') continue
    if (field.tag === '01') {
      hasTag01 = true
      working.push({ tag: '01', value: targetPointOfInitiation })
      continue
    }
    if (field.tag === '62') {
      hasTag62 = true
      if (cleanRef) {
        const subFields = parseTlv(field.value) ?? []
        const filteredSubs = subFields.filter((sub) => sub.tag !== '01')
        const mergedSubs: TlvField[] = [
          ...filteredSubs,
          { tag: '01', value: cleanRef },
        ]
        const encodedSub = encodeTlv(mergedSubs)
        if (encodedSub.length <= 99) {
          working.push({ tag: '62', value: encodedSub })
        } else {
          working.push(field)
        }
      } else {
        // Biarkan Tag 62 100% utuh persis seperti QRIS asli
        working.push(field)
      }
      continue
    }
    working.push(field)
  }

  if (!hasTag01) {
    const idx00 = working.findIndex((f) => f.tag === '00')
    working.splice(idx00 + 1, 0, {
      tag: '01',
      value: targetPointOfInitiation,
    })
  }

  // Sisipkan Tag 54 tepat sebelum Tag 58 (5802ID) — atau setelah Tag 53 jika 58 tidak ada
  const amountField: TlvField = { tag: '54', value: String(roundedAmount) }
  const idx58 = working.findIndex((f) => f.tag === '58')
  const idx53 = working.findIndex((f) => f.tag === '53')
  if (idx58 >= 0) {
    working.splice(idx58, 0, amountField)
  } else if (idx53 >= 0) {
    working.splice(idx53 + 1, 0, amountField)
  } else {
    working.push(amountField)
  }

  if (cleanRef && !hasTag62) {
    const encodedSub = encodeTlv([{ tag: '01', value: cleanRef }])
    if (encodedSub.length <= 99) {
      working.push({ tag: '62', value: encodedSub })
    }
  }

  const bodyWithCrcTag = `${encodeTlv(working)}6304`
  const crc = computeCrc16Ccitt(bodyWithCrcTag)
  return `${bodyWithCrcTag}${crc}`
}
