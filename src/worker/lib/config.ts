import type {
  CreatorSocialLink,
  DonationInputStyle,
  EmailProvider,
  HomepageMode,
  ModuleConfig,
  QrisMode,
  UniqueCodeMode,
} from '../../shared/types'

export const DEFAULT_SITE_NAME = 'Makinship'
export const DEFAULT_DONATION_PRESETS = [5000, 10000, 25000, 50000, 100000]
export const DEFAULT_PAYMENT_EXPIRY_MINUTES = 30
export const DEFAULT_DONATION_MIN = 1000
export const DEFAULT_DONATION_MAX = 10000000
export const DEFAULT_DONATION_UNIT_PRICE = 15000
export const DEFAULT_DANA_REGEX = '(?:Rp\\.?\\s*)([0-9][0-9.,]*)'

export function parseBoolSetting(
  value: string | undefined,
  defaultValue: boolean,
): boolean {
  if (value === undefined) return defaultValue
  return value === 'true' || value === '1'
}

export function parseIntSetting(
  value: string | undefined,
  defaultValue: number,
  min: number,
  max: number,
): number {
  if (value === undefined || value === '') return defaultValue
  const parsed = Math.trunc(Number(value))
  if (!Number.isFinite(parsed)) return defaultValue
  return Math.min(max, Math.max(min, parsed))
}

export function normalizeHomepageMode(value: string | undefined): HomepageMode {
  if (
    value === 'combined' ||
    value === 'affiliate' ||
    value === 'commerce' ||
    value === 'donation'
  ) {
    return value
  }
  return 'combined'
}

export function normalizeEmailProvider(
  value: string | undefined,
): EmailProvider {
  if (
    value === 'none' ||
    value === 'resend' ||
    value === 'brevo' ||
    value === 'mailgun' ||
    value === 'webhook'
  ) {
    return value
  }
  return 'none'
}

export function normalizeUniqueCodeMode(
  value: string | undefined,
): UniqueCodeMode {
  if (value === 'add' || value === 'subtract' || value === 'off') return value
  return 'add'
}

export function normalizeQrisMode(value: string | undefined): QrisMode {
  if (value === 'dynamic' || value === 'static_amount' || value === 'static_raw') {
    return value
  }
  return 'dynamic'
}

export function normalizeDonationInputStyle(
  value: string | undefined,
): DonationInputStyle {
  if (value === 'presets' || value === 'unit') return value
  return 'presets'
}

export function parseDonationPresets(raw: string | undefined): number[] {
  if (!raw) return [...DEFAULT_DONATION_PRESETS]
  try {
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      const clean = parsed
        .map((n) => Math.trunc(Number(n)))
        .filter((n) => Number.isFinite(n) && n >= 1000 && n <= 100000000)
        .slice(0, 8)
      if (clean.length > 0) return clean
    }
  } catch {
    // fallback below
  }
  const csv = raw
    .split(',')
    .map((s) => Math.trunc(Number(s.trim())))
    .filter((n) => Number.isFinite(n) && n >= 1000 && n <= 100000000)
    .slice(0, 8)
  return csv.length > 0 ? csv : [...DEFAULT_DONATION_PRESETS]
}

export function parseSocialLinks(raw: string | undefined): CreatorSocialLink[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const out: CreatorSocialLink[] = []
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as { label?: unknown }).label === 'string' &&
        typeof (item as { url?: unknown }).url === 'string'
      ) {
        const label = (item as { label: string }).label.trim().slice(0, 40)
        const url = (item as { url: string }).url.trim()
        if (label && /^https?:\/\//i.test(url)) {
          out.push({ label, url })
        }
      }
      if (out.length >= 8) break
    }
    return out
  } catch {
    return []
  }
}

export function resolveModuleConfig(
  settings: Record<string, string>,
): ModuleConfig {
  const affiliate = parseBoolSetting(settings.module_affiliate_enabled, true)
  const commerce = parseBoolSetting(settings.module_commerce_enabled, true)
  const donation = parseBoolSetting(settings.module_donation_enabled, true)
  const requested = normalizeHomepageMode(settings.homepage_mode)

  // Pastikan homepageMode selalu mengarah ke modul yang aktif
  let homepageMode: HomepageMode = requested
  if (homepageMode === 'affiliate' && !affiliate) homepageMode = 'combined'
  if (homepageMode === 'commerce' && !commerce) homepageMode = 'combined'
  if (homepageMode === 'donation' && !donation) homepageMode = 'combined'
  if (homepageMode === 'combined') {
    if (!affiliate && !commerce && donation) homepageMode = 'donation'
    else if (affiliate && !commerce && !donation) homepageMode = 'affiliate'
    else if (!affiliate && commerce && !donation) homepageMode = 'commerce'
  }

  return { affiliate, commerce, donation, homepageMode }
}
