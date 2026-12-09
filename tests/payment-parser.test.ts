import { describe, expect, it } from 'vitest'
import { parseDanaNotificationAmount } from '../src/worker/lib/payment'
import { maskProfanity } from '../src/shared/profanity'
import { resolveModuleConfig } from '../src/worker/lib/config'

describe('Parser notifikasi pembayaran DANA', () => {
  it('mengekstrak nominal Rupiah dari berbagai format notifikasi DANA', () => {
    expect(
      parseDanaNotificationAmount('Kamu menerima Rp50.123 dari QRIS'),
    ).toBe(50123)
    expect(
      parseDanaNotificationAmount(
        'Pembayaran QRIS sebesar Rp 125.456 berhasil diterima',
      ),
    ).toBe(125456)
    expect(
      parseDanaNotificationAmount('DANA Bisnis: Transaksi masuk Rp15.000,00'),
    ).toBe(15000)
    expect(
      parseDanaNotificationAmount('Transfer masuk IDR 99.500 via QRIS'),
    ).toBe(99500)
  })

  it('mendukung custom regex', () => {
    expect(
      parseDanaNotificationAmount(
        'Incoming payment amount=42500 ok',
        'amount=([0-9]+)',
      ),
    ).toBe(42500)
  })

  it('mengembalikan null jika tidak ada nominal', () => {
    expect(parseDanaNotificationAmount('Promo cashback hari ini!')).toBeNull()
  })
})

describe('Filter kata terlarang (profanity)', () => {
  it('menyensor kata yang terdaftar tanpa merusak kata lain', () => {
    expect(
      maskProfanity('Semangat terus bro, jangan spam ya!', 'spam, kasar'),
    ).toBe('Semangat terus bro, jangan **** ya!')
  })

  it('mengembalikan pesan utuh jika daftar kata kosong', () => {
    expect(maskProfanity('Halo keren!', '')).toBe('Halo keren!')
  })
})

describe('Resolusi konfigurasi modul multi-purpose', () => {
  it('fallback homepageMode ke modul aktif jika modul pilihan dimatikan', () => {
    const cfg = resolveModuleConfig({
      module_affiliate_enabled: 'false',
      module_commerce_enabled: 'false',
      module_donation_enabled: 'true',
      homepage_mode: 'combined',
    })
    expect(cfg.homepageMode).toBe('donation')
  })

  it('mempertahankan homepageMode saat modul terkait aktif', () => {
    const cfg = resolveModuleConfig({
      module_affiliate_enabled: 'true',
      module_commerce_enabled: 'true',
      module_donation_enabled: 'true',
      homepage_mode: 'commerce',
    })
    expect(cfg.homepageMode).toBe('commerce')
  })
})
