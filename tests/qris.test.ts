import { describe, expect, it } from 'vitest'
import {
  computeCrc16Ccitt,
  convertStaticToDynamicQris,
  encodeTlv,
  parseTlv,
  sanitizeOrderRefForQris,
  validateQrisPayload,
} from '../src/shared/qris'

function buildSampleDanaStaticQris(): string {
  const merchantInfo = encodeTlv([
    { tag: '00', value: 'ID.DANA.WWW' },
    { tag: '01', value: '936009153000123456' },
    { tag: '02', value: '20261208001' },
    { tag: '03', value: 'UMI' },
  ])
  const tag62 = encodeTlv([{ tag: '07', value: 'A01' }])
  const body =
    encodeTlv([
      { tag: '00', value: '01' },
      { tag: '01', value: '11' },
      { tag: '26', value: merchantInfo },
      { tag: '52', value: '5812' },
      { tag: '53', value: '360' },
      { tag: '58', value: 'ID' },
      { tag: '59', value: 'MAKINSHIP STORE' },
      { tag: '60', value: 'JAKARTA' },
      { tag: '61', value: '12345' },
      { tag: '62', value: tag62 },
    ]) + '6304'
  return body + computeCrc16Ccitt(body)
}

describe('QRIS EMVCo Static -> Dynamic engine', () => {
  it('menghitung CRC-16/CCITT-FALSE sesuai vektor standar', () => {
    expect(computeCrc16Ccitt('123456789')).toBe('29B1')
  })

  it('memvalidasi QRIS statis DANA dan mengekstrak nama, kota, serta acquirer', () => {
    const sample = buildSampleDanaStaticQris()
    const result = validateQrisPayload(sample)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.info.merchantName).toBe('MAKINSHIP STORE')
      expect(result.info.merchantCity).toBe('JAKARTA')
      expect(result.info.acquirer).toBe('ID.DANA.WWW')
      expect(result.info.countryCode).toBe('ID')
      expect(result.info.isStatic).toBe(true)
    }
  })

  it('mode dynamic default tidak mengubah Tag 62 agar tidak ditolak acquirer DANA', () => {
    const staticQris = buildSampleDanaStaticQris()
    const dynamicQris = convertStaticToDynamicQris(staticQris, 15123)
    const validation = validateQrisPayload(dynamicQris)
    expect(validation.ok).toBe(true)
    const fields = parseTlv(dynamicQris)!
    expect(fields.find((f) => f.tag === '01')?.value).toBe('12')
    expect(fields.find((f) => f.tag === '54')?.value).toBe('15123')
    const sub62 = parseTlv(fields.find((f) => f.tag === '62')!.value)!
    expect(sub62.find((f) => f.tag === '01')).toBeUndefined()
    expect(sub62.find((f) => f.tag === '07')?.value).toBe('A01')
  })

  it('mode static_amount mempertahankan Tag 01 = 11 sambil menyisipkan nominal Tag 54', () => {
    const staticQris = buildSampleDanaStaticQris()
    const qris = convertStaticToDynamicQris(staticQris, 25000, {
      mode: 'static_amount',
    })
    const validation = validateQrisPayload(qris)
    expect(validation.ok).toBe(true)
    const fields = parseTlv(qris)!
    expect(fields.find((f) => f.tag === '01')?.value).toBe('11')
    expect(fields.find((f) => f.tag === '54')?.value).toBe('25000')
  })

  it('mode static_raw mengembalikan payload QRIS statis asli tanpa modifikasi', () => {
    const staticQris = buildSampleDanaStaticQris()
    expect(
      convertStaticToDynamicQris(staticQris, 25000, { mode: 'static_raw' }),
    ).toBe(staticQris)
  })

  it('menolak payload QRIS dengan checksum CRC salah', () => {
    const sample = buildSampleDanaStaticQris()
    const tampered = sample.slice(0, -1) + (sample.endsWith('0') ? '1' : '0')
    const result = validateQrisPayload(tampered)
    expect(result.ok).toBe(false)
  })

  it('menolak payload tanpa header 000201', () => {
    expect(validateQrisPayload('hello-world-not-a-qris-payload-1234567890').ok).toBe(
      false,
    )
  })

  it('mengonversi QRIS statis menjadi dinamis dengan nominal & bill number valid', () => {
    const staticQris = buildSampleDanaStaticQris()
    const dynamicQris = convertStaticToDynamicQris(staticQris, 50123, {
      includeOrderRef: true,
      orderRef: 'INV-261208-A7K2',
    })

    const validation = validateQrisPayload(dynamicQris)
    expect(validation.ok).toBe(true)
    if (validation.ok) {
      expect(validation.info.isStatic).toBe(false)
      expect(validation.info.pointOfInitiation).toBe('12')
      expect(validation.info.merchantName).toBe('MAKINSHIP STORE')
    }

    const fields = parseTlv(dynamicQris)!
    const tag54 = fields.find((f) => f.tag === '54')
    expect(tag54?.value).toBe('50123')

    const tag62 = fields.find((f) => f.tag === '62')
    expect(tag62).toBeDefined()
    const sub62 = parseTlv(tag62!.value)!
    // Sub-tag 01 (Bill Number) terinjeksi dan sub-tag 07 bawaan DANA tetap utuh
    expect(sub62.find((f) => f.tag === '01')?.value).toBe('INV261208A7K2')
    expect(sub62.find((f) => f.tag === '07')?.value).toBe('A01')
  })

  it('tidak menyisipkan Bill Number saat includeOrderRef = false', () => {
    const staticQris = buildSampleDanaStaticQris()
    const dynamicQris = convertStaticToDynamicQris(staticQris, 25000, {
      includeOrderRef: false,
      orderRef: 'INV-261208-A7K2',
    })

    const validation = validateQrisPayload(dynamicQris)
    expect(validation.ok).toBe(true)
    const fields = parseTlv(dynamicQris)!
    expect(fields.find((f) => f.tag === '54')?.value).toBe('25000')
    const sub62 = parseTlv(fields.find((f) => f.tag === '62')!.value)!
    expect(sub62.find((f) => f.tag === '01')).toBeUndefined()
    expect(sub62.find((f) => f.tag === '07')?.value).toBe('A01')
  })

  it('menormalisasi referensi pesanan untuk Tag 62', () => {
    expect(sanitizeOrderRefForQris('INV-261208-a7k2')).toBe('INV261208A7K2')
    expect(sanitizeOrderRefForQris('a'.repeat(40)).length).toBe(25)
  })
})
