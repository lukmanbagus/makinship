import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { api, ApiError } from '../../lib/api'
import { useLanguage } from '../../lib/language'
import { useCurrency } from '../../lib/currency'
import { imageUrl } from '../../lib/format'
import { applyFavicon, applyThemeMeta } from '../../lib/seo'
import {
  AlertTriangleIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  HeartIcon,
  MailIcon,
  PackageIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  SlidersIcon,
  UploadIcon,
} from '../../components/icons'
import {
  decodeQrisFromImageFile,
  renderQrisDataUrl,
} from '../../lib/qrisBrowser'
import { LANGUAGES, type Language } from '../../../shared/i18n'
import {
  applyThemeColor,
  DEFAULT_THEME_COLOR,
  normalizeHexColor,
} from '../../../shared/theme'
import { CURRENCIES, type CurrencyCode } from '../../../shared/currency'
import {
  MAX_PRODUCTS_PER_PAGE,
  MIN_PRODUCTS_PER_PAGE,
} from '../../../shared/pagination'
import type {
  AdminSettings,
  CreatorSocialLink,
  DonationInputStyle,
  EmailProvider,
  HomepageMode,
  PaymentNotificationLog,
  QrisMode,
  UniqueCodeMode,
} from '../../../shared/types'

type SettingsTab =
  | 'general'
  | 'qris'
  | 'email'
  | 'donation'
  | 'shopee'
  | 'security'

export default function Settings() {
  const { t, setLanguage } = useLanguage()
  const { setCurrency } = useCurrency()

  const [tab, setTab] = useState<SettingsTab>('general')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'err'
    text: string
  } | null>(null)

  // Umum & Modul
  const [siteName, setSiteName] = useState('')
  const [bannerText, setBannerText] = useState('')
  const [heroTitle, setHeroTitle] = useState('')
  const [heroDescription, setHeroDescription] = useState('')
  const [heroImageKey, setHeroImageKey] = useState<string | null>(null)
  const [seoDescription, setSeoDescription] = useState('')
  const [faviconKey, setFaviconKey] = useState<string | null>(null)
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false)
  const [uploadingFavicon, setUploadingFavicon] = useState(false)
  const [affiliateDisclosure, setAffiliateDisclosure] = useState('')
  const [langValue, setLangValue] = useState<Language>('en')
  const [themeColor, setThemeColor] = useState(DEFAULT_THEME_COLOR)
  const [currencyValue, setCurrencyValue] = useState<CurrencyCode>('IDR')
  const [productsPerPage, setProductsPerPage] = useState('24')
  const [modAffiliate, setModAffiliate] = useState(true)
  const [modCommerce, setModCommerce] = useState(true)
  const [modDonation, setModDonation] = useState(true)
  const [homepageMode, setHomepageMode] = useState<HomepageMode>('combined')

  // QRIS & Pembayaran
  const [qrisConfigured, setQrisConfigured] = useState(false)
  const [qrisMerchantName, setQrisMerchantName] = useState('')
  const [qrisMerchantCity, setQrisMerchantCity] = useState('')
  const [qrisAcquirer, setQrisAcquirer] = useState('')
  const [qrisMode, setQrisMode] = useState<QrisMode>('dynamic')
  const [qrisRawInput, setQrisRawInput] = useState('')
  const [includeOrderRef, setIncludeOrderRef] = useState(false)
  const [uniqueCodeMode, setUniqueCodeMode] = useState<UniqueCodeMode>('add')
  const [paymentExpiry, setPaymentExpiry] = useState('30')
  const [hasWebhookSecret, setHasWebhookSecret] = useState(false)
  const [webhookSecretInput, setWebhookSecretInput] = useState('')
  const [danaRegex, setDanaRegex] = useState('')
  const [testQrisAmount, setTestQrisAmount] = useState('1000')
  const [testQrisDataUrl, setTestQrisDataUrl] = useState<string | null>(null)
  const [testQrisMeta, setTestQrisMeta] = useState<string | null>(null)
  const [paymentLogs, setPaymentLogs] = useState<PaymentNotificationLog[]>([])
  const [copiedWebhook, setCopiedWebhook] = useState(false)

  // Email & Notifikasi
  const [emailProvider, setEmailProvider] = useState<EmailProvider>('none')
  const [emailFromName, setEmailFromName] = useState('')
  const [emailFromAddress, setEmailFromAddress] = useState('')
  const [hasEmailApiKey, setHasEmailApiKey] = useState(false)
  const [emailApiKeyInput, setEmailApiKeyInput] = useState('')
  const [mailgunDomain, setMailgunDomain] = useState('')
  const [mailgunRegion, setMailgunRegion] = useState<'us' | 'eu'>('us')
  const [emailWebhookUrl, setEmailWebhookUrl] = useState('')
  const [adminNotifyEmail, setAdminNotifyEmail] = useState('')
  const [hasTelegramToken, setHasTelegramToken] = useState(false)
  const [telegramTokenInput, setTelegramTokenInput] = useState('')
  const [telegramChatId, setTelegramChatId] = useState('')
  const [testEmailTo, setTestEmailTo] = useState('')

  // Kreator & Donasi
  const [creatorName, setCreatorName] = useState('')
  const [creatorBio, setCreatorBio] = useState('')
  const [creatorAvatarKey, setCreatorAvatarKey] = useState<string | null>(null)
  const [creatorBannerKey, setCreatorBannerKey] = useState<string | null>(null)
  const [socialLinks, setSocialLinks] = useState<CreatorSocialLink[]>([])
  const [donationStyle, setDonationStyle] = useState<DonationInputStyle>('presets')
  const [donationUnitName, setDonationUnitName] = useState('Kopi')
  const [donationUnitEmoji, setDonationUnitEmoji] = useState('☕')
  const [donationUnitPrice, setDonationUnitPrice] = useState('15000')
  const [donationPresetsText, setDonationPresetsText] = useState(
    '5000, 10000, 25000, 50000, 100000',
  )
  const [donationMin, setDonationMin] = useState('1000')
  const [donationMax, setDonationMax] = useState('10000000')
  const [showLeaderboard, setShowLeaderboard] = useState(true)
  const [profanityWords, setProfanityWords] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)

  // Shopee
  const [shopeeAppId, setShopeeAppId] = useState('')
  const [shopeeAppSecret, setShopeeAppSecret] = useState('')
  const [hasShopeeSecret, setHasShopeeSecret] = useState(false)

  // Password
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPw, setChangingPw] = useState(false)

  function hydrate(s: AdminSettings) {
    setSiteName(s.siteName)
    setBannerText(s.bannerText)
    setHeroTitle(s.heroTitle)
    setHeroDescription(s.heroDescription)
    setHeroImageKey(s.heroImageKey)
    setSeoDescription(s.seoDescription)
    setFaviconKey(s.faviconKey)
    setAffiliateDisclosure(s.affiliateDisclosure)
    setLangValue(s.language)
    setThemeColor(s.themeColor)
    setCurrencyValue(s.currency as CurrencyCode)
    setProductsPerPage(String(s.productsPerPage))
    setModAffiliate(s.moduleAffiliateEnabled)
    setModCommerce(s.moduleCommerceEnabled)
    setModDonation(s.moduleDonationEnabled)
    setHomepageMode(s.homepageMode)

    setQrisConfigured(s.qrisConfigured)
    setQrisMerchantName(s.qrisMerchantName)
    setQrisMerchantCity(s.qrisMerchantCity)
    setQrisAcquirer(s.qrisAcquirer)
    setQrisMode(s.qrisMode)
    setIncludeOrderRef(s.includeOrderRefInQris)
    setUniqueCodeMode(s.uniqueCodeMode)
    setPaymentExpiry(String(s.paymentExpiryMinutes))
    setHasWebhookSecret(s.hasWebhookSecret)
    setDanaRegex(s.danaNotificationRegex)

    setEmailProvider(s.emailProvider)
    setEmailFromName(s.emailFromName)
    setEmailFromAddress(s.emailFromAddress)
    setHasEmailApiKey(s.hasEmailApiKey)
    setMailgunDomain(s.mailgunDomain)
    setMailgunRegion(s.mailgunRegion)
    setEmailWebhookUrl(s.emailWebhookUrl)
    setAdminNotifyEmail(s.adminNotifyEmail)
    setHasTelegramToken(s.hasTelegramBotToken)
    setTelegramChatId(s.telegramChatId)

    setCreatorName(s.creatorName)
    setCreatorBio(s.creatorBio)
    setCreatorAvatarKey(s.creatorAvatarKey)
    setCreatorBannerKey(s.creatorBannerKey)
    setSocialLinks(s.creatorSocialLinks)
    setDonationStyle(s.donationInputStyle)
    setDonationUnitName(s.donationUnitName)
    setDonationUnitEmoji(s.donationUnitEmoji)
    setDonationUnitPrice(String(s.donationUnitPrice))
    setDonationPresetsText(s.donationPresets.join(', '))
    setDonationMin(String(s.donationMinAmount))
    setDonationMax(String(s.donationMaxAmount))
    setShowLeaderboard(s.donationShowLeaderboard)
    setProfanityWords(s.donationProfanityWords)

    setShopeeAppId(s.shopeeAppId)
    setHasShopeeSecret(s.hasShopeeSecret)
  }

  async function reloadSettings() {
    const data = await api.settings()
    hydrate(data.settings)
  }

  useEffect(() => {
    let active = true
    api
      .settings()
      .then((data) => {
        if (active) hydrate(data.settings)
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            tone: 'err',
            text:
              err instanceof ApiError
                ? err.message
                : t('Gagal memuat pengaturan.'),
          })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [t])

  useEffect(() => {
    if (tab !== 'qris') return
    api
      .paymentLogs()
      .then((res) => setPaymentLogs(res.logs))
      .catch(() => undefined)
  }, [tab])

  async function savePatch(
    patch: Record<string, unknown>,
    successMsg = t('Pengaturan berhasil disimpan.'),
  ) {
    setSaving(true)
    setFeedback(null)
    try {
      await api.updateSettings(patch)
      await reloadSettings()
      if (patch.language) setLanguage(patch.language as Language)
      if (patch.themeColor) {
        const norm = normalizeHexColor(String(patch.themeColor))
        if (norm) {
          applyThemeColor(norm)
          applyThemeMeta(norm)
        }
      }
      if ('faviconKey' in patch) {
        applyFavicon((patch.faviconKey as string | null) ?? null)
      }
      if (typeof patch.siteName === 'string' && patch.siteName.trim()) {
        document.title = `${t('Pengaturan')} · ${t('Admin')} — ${patch.siteName.trim()}`
      }
      if (patch.currency) setCurrency(patch.currency as CurrencyCode)
      setFeedback({ tone: 'ok', text: successMsg })
    } catch (err) {
      setFeedback({
        tone: 'err',
        text:
          err instanceof ApiError
            ? err.message
            : t('Gagal menyimpan pengaturan.'),
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleDecodeQrisImage(file: File | undefined) {
    if (!file) return
    setFeedback(null)
    try {
      const payload = await decodeQrisFromImageFile(file)
      setQrisRawInput(payload)
      setFeedback({
        tone: 'ok',
        text: t('QRIS berhasil dibaca dari gambar. Klik "Simpan Pengaturan QRIS" untuk memvalidasi & mengaktifkan.'),
      })
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof Error ? err.message : t('Gagal membaca gambar QRIS.'),
      })
    }
  }

  async function handleTestQris(overrideMode?: QrisMode) {
    setFeedback(null)
    const amountNum = Math.max(
      1,
      Math.trunc(Number(testQrisAmount.replace(/[^\d]/g, '')) || 1000),
    )
    const activeMode = overrideMode ?? qrisMode
    try {
      const res = await api.testQris({
        amount: amountNum,
        mode: activeMode,
        includeOrderRef: includeOrderRef,
      })
      const url = await renderQrisDataUrl(res.qrisPayload, 260)
      setTestQrisDataUrl(url)
      setTestQrisMeta(
        `${res.merchantName} · Rp ${res.amount.toLocaleString('id-ID')} (${res.mode})`,
      )
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal menguji QRIS.'),
      })
    }
  }

  async function handleTestEmail() {
    if (!testEmailTo.trim()) {
      setFeedback({
        tone: 'err',
        text: t('Masukkan email tujuan untuk tes pengiriman.'),
      })
      return
    }
    setFeedback(null)
    try {
      await api.testEmail(testEmailTo.trim())
      setFeedback({
        tone: 'ok',
        text: t('Email uji coba berhasil dikirim ke {email}.', {
          email: testEmailTo.trim(),
        }),
      })
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal mengirim email tes.'),
      })
    }
  }

  async function handleTestTelegram() {
    setFeedback(null)
    try {
      await api.testTelegram()
      setFeedback({ tone: 'ok', text: t('Pesan tes Telegram berhasil dikirim.') })
    } catch (err) {
      setFeedback({
        tone: 'err',
        text:
          err instanceof ApiError
            ? err.message
            : t('Gagal mengirim pesan tes Telegram.'),
      })
    }
  }

  async function handleAvatarUpload(file: File | undefined) {
    if (!file) return
    setUploadingAvatar(true)
    try {
      const res = await api.upload(file)
      setCreatorAvatarKey(res.key)
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal mengunggah avatar.'),
      })
    } finally {
      setUploadingAvatar(false)
    }
  }

  async function handleBannerUpload(file: File | undefined) {
    if (!file) return
    setUploadingBanner(true)
    setFeedback(null)
    try {
      const res = await api.upload(file)
      setCreatorBannerKey(res.key)
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal mengunggah banner.'),
      })
    } finally {
      setUploadingBanner(false)
    }
  }

  async function handleHeroImageUpload(file: File | undefined) {
    if (!file) return
    setUploadingHeroImage(true)
    setFeedback(null)
    try {
      const res = await api.upload(file)
      setHeroImageKey(res.key)
    } catch (err) {
      setFeedback({
        tone: 'err',
        text:
          err instanceof ApiError
            ? err.message
            : t('Gagal mengunggah gambar latar hero.'),
      })
    } finally {
      setUploadingHeroImage(false)
    }
  }

  async function handleFaviconUpload(file: File | undefined) {
    if (!file) return
    setUploadingFavicon(true)
    setFeedback(null)
    try {
      const res = await api.upload(file, 'favicon')
      setFaviconKey(res.key)
    } catch (err) {
      setFeedback({
        tone: 'err',
        text:
          err instanceof ApiError ? err.message : t('Gagal mengunggah favicon.'),
      })
    } finally {
      setUploadingFavicon(false)
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setChangingPw(true)
    setFeedback(null)
    try {
      await api.changePassword({ currentPassword, newPassword, confirmPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setFeedback({ tone: 'ok', text: t('Password berhasil diubah.') })
    } catch (err) {
      setFeedback({
        tone: 'err',
        text: err instanceof ApiError ? err.message : t('Gagal mengubah password.'),
      })
    } finally {
      setChangingPw(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="bg-line/40 h-8 w-44 animate-pulse rounded" />
        <div className="bg-line/40 h-72 animate-pulse rounded-xl" />
      </div>
    )
  }

  const tabs: Array<{ id: SettingsTab; label: string; icon: ReactNode }> = [
    {
      id: 'general',
      label: t('Umum & Modul'),
      icon: <SlidersIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'qris',
      label: t('Pembayaran QRIS'),
      icon: <QrCodeIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'email',
      label: t('Email & Notifikasi'),
      icon: <MailIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'donation',
      label: t('Kreator & Donasi'),
      icon: <HeartIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'shopee',
      label: t('Shopee API'),
      icon: <PackageIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'security',
      label: t('Keamanan'),
      icon: <ShieldCheckIcon className="h-4 w-4 shrink-0" />,
    },
  ]

  const webhookEndpoint = `${window.location.origin}/api/webhooks/payment-notification`

  async function copyWebhookUrl() {
    try {
      await navigator.clipboard.writeText(webhookEndpoint)
      setCopiedWebhook(true)
      window.setTimeout(() => setCopiedWebhook(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          {t('Pengaturan')}
        </h1>
        <p className="text-muted mt-1 text-sm">
          {t('Atur modul aktif, pembayaran QRIS DANA, pengiriman email, dan profil kreator Anda.')}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        <div
          role="tablist"
          aria-label={t('Kategori pengaturan')}
          className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => {
                setTab(item.id)
                setFeedback(null)
              }}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3.5 text-left text-xs font-bold transition lg:w-full lg:text-sm ${
                tab === item.id
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'border-line border bg-card text-muted hover:border-primary/40 hover:text-ink lg:border-transparent lg:bg-transparent lg:hover:bg-card'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="min-w-0 space-y-4">
          {feedback && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-sm ${
                feedback.tone === 'ok'
                  ? 'border-green-200 bg-green-50 text-green-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

      {/* TAB 1: UMUM & MODUL */}
      {tab === 'general' && (
        <form
          className="border-line mt-4 space-y-5 rounded-xl border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault()
            savePatch({
              siteName,
              bannerText,
              heroTitle,
              heroDescription,
              heroImageKey,
              seoDescription,
              faviconKey,
              language: langValue,
              themeColor,
              currency: currencyValue,
              productsPerPage: Math.min(
                MAX_PRODUCTS_PER_PAGE,
                Math.max(MIN_PRODUCTS_PER_PAGE, Number(productsPerPage) || 24),
              ),
              moduleAffiliateEnabled: modAffiliate,
              moduleCommerceEnabled: modCommerce,
              moduleDonationEnabled: modDonation,
              homepageMode,
            })
          }}
        >
          <div>
            <h2 className="text-sm font-extrabold uppercase">
              {t('Modul Aktif (Multi-Purpose)')}
            </h2>
            <p className="text-muted mt-0.5 text-xs">
              {t('Aktifkan satu, dua, atau ketiga modul sesuai kebutuhan situs Anda.')}
            </p>
            <div className="mt-3 space-y-2.5">
              <label className="border-line flex cursor-pointer items-start gap-3 rounded-xl border p-3">
                <input
                  type="checkbox"
                  checked={modCommerce}
                  onChange={(e) => setModCommerce(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
                />
                <div>
                  <p className="text-sm font-bold">{t('Toko Produk Digital')}</p>
                  <p className="text-muted text-xs">
                    {t('Jual produk digital sendiri dengan QRIS dinamis dan pengiriman via email.')}
                  </p>
                </div>
              </label>

              <label className="border-line flex cursor-pointer items-start gap-3 rounded-xl border p-3">
                <input
                  type="checkbox"
                  checked={modAffiliate}
                  onChange={(e) => setModAffiliate(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
                />
                <div>
                  <p className="text-sm font-bold">{t('Katalog Link Afiliasi')}</p>
                  <p className="text-muted text-xs">
                    {t('Kurasi produk afiliasi Shopee atau platform lain tanpa transaksi.')}
                  </p>
                </div>
              </label>

              <label className="border-line flex cursor-pointer items-start gap-3 rounded-xl border p-3">
                <input
                  type="checkbox"
                  checked={modDonation}
                  onChange={(e) => setModDonation(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
                />
                <div>
                  <p className="text-sm font-bold">{t('Sistem Donasi / Dukungan')}</p>
                  <p className="text-muted text-xs">
                    {t('Terima dukungan dana & pesan ala Buy Me a Coffee / Saweria via QRIS.')}
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold" htmlFor="homepageMode">
              {t('Tampilan Halaman Utama (/)')}
            </label>
            <select
              id="homepageMode"
              value={homepageMode}
              onChange={(e) => setHomepageMode(e.target.value as HomepageMode)}
              className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
            >
              <option value="combined">{t('Etalase Gabungan (Digital + Afiliasi)')}</option>
              <option value="commerce">{t('Fokus Toko Produk Digital')}</option>
              <option value="affiliate">{t('Fokus Katalog Afiliasi')}</option>
              <option value="donation">{t('Langsung Halaman Donasi')}</option>
            </select>
          </div>

          <hr className="border-line" />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold" htmlFor="siteName">
                {t('Nama situs')}
              </label>
              <input
                id="siteName"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                maxLength={60}
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="language">
                {t('Bahasa')}
              </label>
              <select
                id="language"
                value={langValue}
                onChange={(e) => setLangValue(e.target.value as Language)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold" htmlFor="bannerText">
              {t('Teks banner atas')}
            </label>
            <input
              id="bannerText"
              value={bannerText}
              onChange={(e) => setBannerText(e.target.value)}
              maxLength={120}
              className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold" htmlFor="heroTitle">
              {t('Judul hero')}
            </label>
            <input
              id="heroTitle"
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              maxLength={120}
              className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold" htmlFor="heroDesc">
              {t('Deskripsi hero')}
            </label>
            <textarea
              id="heroDesc"
              rows={2}
              value={heroDescription}
              onChange={(e) => setHeroDescription(e.target.value)}
              maxLength={300}
              className="border-line mt-1 w-full rounded-lg border p-3 text-sm"
            />
          </div>

          {/* Gambar Latar Hero */}
          <div>
            <p className="block text-sm font-semibold">
              {t('Gambar latar hero')}
            </p>
            <p className="text-muted mt-0.5 text-xs">
              {t('Opsional. Mengganti latar belakang hero halaman depan dengan foto (rekomendasi rasio lebar 1200×380 px).')}
            </p>
            <div className="mt-2 space-y-2.5">
              {imageUrl(heroImageKey) ? (
                <div className="border-line relative h-28 w-full overflow-hidden rounded-xl border bg-slate-900">
                  <img
                    src={imageUrl(heroImageKey)!}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/45 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3">
                    <p className="truncate text-sm font-extrabold text-white">
                      {heroTitle || siteName || 'Makinship'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="border-line from-primary-soft via-card to-card flex h-20 w-full items-center justify-center rounded-xl border border-dashed bg-gradient-to-br text-xs text-muted">
                  {t('Menggunakan latar gradasi tema bawaan')}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <label className="border-line inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-bold hover:bg-page">
                  <UploadIcon className="h-3.5 w-3.5" />
                  <span>
                    {uploadingHeroImage
                      ? t('Mengunggah…')
                      : heroImageKey
                        ? t('Ganti Gambar Hero')
                        : t('Unggah Gambar Hero')}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploadingHeroImage}
                    onChange={(e) => {
                      handleHeroImageUpload(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </label>
                {heroImageKey && (
                  <button
                    type="button"
                    onClick={() => setHeroImageKey(null)}
                    className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    {t('Hapus')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <hr className="border-line" />

          {/* Favicon & SEO */}
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold uppercase">
              {t('Favicon & SEO On-Page')}
            </h2>

            <div className="flex flex-wrap items-center gap-4">
              <div className="border-line bg-page flex items-center gap-2.5 rounded-xl border px-3 py-2">
                <div className="border-line flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-card">
                  {imageUrl(faviconKey) ? (
                    <img
                      src={imageUrl(faviconKey)!}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="bg-primary flex h-full w-full items-center justify-center text-xs font-extrabold text-on-primary">
                      {(siteName.trim().slice(0, 1) || 'M').toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="max-w-44 truncate text-xs font-semibold">
                  {siteName || 'Makinship'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="border-line inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-bold hover:bg-page">
                  <UploadIcon className="h-3.5 w-3.5" />
                  <span>
                    {uploadingFavicon
                      ? t('Mengunggah…')
                      : faviconKey
                        ? t('Ganti Favicon')
                        : t('Unggah Favicon')}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg,image/x-icon,.ico"
                    className="sr-only"
                    disabled={uploadingFavicon}
                    onChange={(e) => {
                      handleFaviconUpload(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </label>
                {faviconKey && (
                  <button
                    type="button"
                    onClick={() => setFaviconKey(null)}
                    className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    {t('Hapus')}
                  </button>
                )}
              </div>
            </div>
            <p className="text-muted text-xs">
              {t('Format PNG, WebP, JPEG, atau ICO (maks 1 MB, ideal 64×64 atau 192×192 px). Jika kosong, otomatis memakai inisial nama situs.')}
            </p>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-sm font-semibold" htmlFor="seoDesc">
                  {t('Meta Description (SEO)')}
                </label>
                <span className="text-muted text-[11px] tabular-nums">
                  {seoDescription.length} / 160
                </span>
              </div>
              <textarea
                id="seoDesc"
                rows={2}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                maxLength={300}
                placeholder={t('Deskripsi singkat situs untuk hasil pencarian Google dan pratinjau tautan.')}
                className="border-line mt-1 w-full rounded-lg border p-3 text-sm"
              />
              <p className="text-muted mt-1 text-xs">
                {t('Jika dikosongkan, otomatis menggunakan Deskripsi Hero. Sitemap aktif di /sitemap.xml dan robots di /robots.txt.')}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold" htmlFor="themeColor">
                {t('Warna tema')}
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  id="themeColor"
                  type="color"
                  value={normalizeHexColor(themeColor) ?? DEFAULT_THEME_COLOR}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="border-line h-11 w-12 cursor-pointer rounded-lg border p-1"
                />
                <input
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="border-line min-h-11 w-full rounded-lg border px-2 font-mono text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="currency">
                {t('Mata uang')}
              </label>
              <select
                id="currency"
                value={currencyValue}
                onChange={(e) => setCurrencyValue(e.target.value as CurrencyCode)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-2 text-sm"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="perPage">
                {t('Produk per muatan')}
              </label>
              <input
                id="perPage"
                type="number"
                min={MIN_PRODUCTS_PER_PAGE}
                max={MAX_PRODUCTS_PER_PAGE}
                value={productsPerPage}
                onChange={(e) => setProductsPerPage(e.target.value)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-primary min-h-11 rounded-lg px-5 text-sm font-bold text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            {saving ? t('Menyimpan…') : t('Simpan Pengaturan Umum')}
          </button>
        </form>
      )}

      {/* TAB 2: PEMBAYARAN QRIS (DANA) */}
      {tab === 'qris' && (
        <div className="mt-4 space-y-5">
          <form
            className="border-line space-y-4 rounded-xl border bg-card p-5"
            onSubmit={async (e) => {
              e.preventDefault()
              const patch: Record<string, unknown> = {
                qrisMode,
                includeOrderRefInQris: includeOrderRef,
                uniqueCodeMode,
                paymentExpiryMinutes: Math.min(
                  180,
                  Math.max(10, Number(paymentExpiry) || 30),
                ),
                danaNotificationRegex: danaRegex,
              }
              if (qrisRawInput.trim()) {
                patch.qrisStaticPayload = qrisRawInput.trim()
              }
              if (webhookSecretInput.trim()) {
                patch.paymentWebhookSecret = webhookSecretInput.trim()
              }
              await savePatch(patch, t('Pengaturan pembayaran QRIS disimpan.'))
              setQrisRawInput('')
              setWebhookSecretInput('')
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">
                  {t('QRIS Statis DANA → Dinamis')}
                </h2>
                <p className="text-muted text-xs">
                  {t('Unggah gambar QRIS statis dari aplikasi DANA Bisnis/Merchant. Sistem otomatis mengubahnya menjadi QRIS dinamis sesuai nominal & nomor pesanan.')}
                </p>
              </div>
              {qrisConfigured && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                  <CheckIcon className="h-3.5 w-3.5" />
                  <span>
                    {qrisMerchantName}
                    {qrisMerchantCity ? ` (${qrisMerchantCity})` : ''}
                    {qrisAcquirer ? ` · ${qrisAcquirer}` : ''}
                  </span>
                </span>
              )}
            </div>

            <div className="bg-page border-line space-y-3 rounded-xl border p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="bg-primary inline-flex min-h-10 cursor-pointer items-center rounded-lg px-4 text-xs font-bold text-on-primary hover:opacity-90">
                  {t('Unggah Gambar QRIS Statis')}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleDecodeQrisImage(e.target.files?.[0])}
                  />
                </label>
                {qrisConfigured && (
                  <button
                    type="button"
                    onClick={() =>
                      savePatch(
                        { clearQris: true },
                        t('QRIS statis telah dihapus.'),
                      )
                    }
                    className="border-line min-h-10 rounded-lg border bg-card px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    {t('Hapus QRIS Tersimpan')}
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold" htmlFor="qrisRaw">
                  {t('Atau tempel teks payload QRIS mentah (000201…)')}
                </label>
                <textarea
                  id="qrisRaw"
                  rows={3}
                  value={qrisRawInput}
                  onChange={(e) => setQrisRawInput(e.target.value)}
                  placeholder={
                    qrisConfigured
                      ? t('QRIS sudah tersimpan. Kosongkan jika tidak ingin mengganti.')
                      : '00020101021126...'
                  }
                  className="border-line mt-1 w-full rounded-lg border bg-card p-2.5 font-mono text-xs outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold" htmlFor="qrisMode">
                {t('Mode Konversi QRIS')}
              </label>
              <select
                id="qrisMode"
                value={qrisMode}
                onChange={(e) => setQrisMode(e.target.value as QrisMode)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
              >
                <option value="dynamic">
                  {t('QRIS Dinamis (010212 + Nominal otomatis, Tag 62 utuh) — Standar')}
                </option>
                <option value="static_amount">
                  {t('QRIS Statis Bernominal (010211 + Nominal otomatis) — Alternatif bila 010212 ditolak')}
                </option>
                <option value="static_raw">
                  {t('QRIS Statis Asli (tanpa ubah payload, pembeli input nominal manual)')}
                </option>
              </select>
              <p className="text-muted mt-1 text-xs">
                {t('Jika saat klik Bayar transaksi tertolak oleh DANA/bank, pastikan opsi Tag 62 di bawah MATI, lalu uji Mode "QRIS Statis Bernominal" atau "QRIS Statis Asli" dengan tombol tes di bawah.')}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold" htmlFor="uniqueMode">
                  {t('Mode Kode Unik (1–999)')}
                </label>
                <select
                  id="uniqueMode"
                  value={uniqueCodeMode}
                  onChange={(e) =>
                    setUniqueCodeMode(e.target.value as UniqueCodeMode)
                  }
                  className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
                >
                  <option value="add">{t('Tambahkan ke nominal (disarankan)')}</option>
                  <option value="subtract">{t('Kurangkan dari nominal')}</option>
                  <option value="off">{t('Nonaktif (nominal pas)')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold" htmlFor="expiryMin">
                  {t('Batas Waktu Pembayaran (Menit)')}
                </label>
                <input
                  id="expiryMin"
                  type="number"
                  min={10}
                  max={180}
                  value={paymentExpiry}
                  onChange={(e) => setPaymentExpiry(e.target.value)}
                  className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={includeOrderRef}
                onChange={(e) => setIncludeOrderRef(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>
                <strong>{t('Sisipkan Nomor Pesanan pada Tag 62 QRIS')}</strong>{' '}
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900">
                  {t('Eksperimental')}
                </span>
                <span className="text-muted block text-xs">
                  {t('Biarkan MATI untuk DANA & mayoritas QRIS statis. Mengubah Tag 62 (Bill Number) sering membuat transaksi ditolak saat klik Bayar karena nomor tagihan tidak terdaftar di server acquirer.')}
                </span>
              </span>
            </label>

            {includeOrderRef && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  {t('Opsi Tag 62 sedang aktif. Jika pembayaran QRIS DANA tertolak saat klik Bayar, matikan centang ini lalu simpan.')}
                </span>
              </div>
            )}

            {/* Tes Scan QRIS */}
            {qrisConfigured && (
              <div className="border-line bg-page rounded-xl border p-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-[200px] flex-1">
                    <p className="text-sm font-bold">
                      {t('Uji Scan & Bayar QRIS')}
                    </p>
                    <p className="text-muted text-xs">
                      {t('Gunakan minimal Rp 1.000 dan bayar dari akun e-wallet/bank yang berbeda (bukan akun DANA pemilik QRIS sendiri).')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      inputMode="numeric"
                      value={testQrisAmount}
                      onChange={(e) => setTestQrisAmount(e.target.value)}
                      aria-label={t('Nominal tes QRIS')}
                      className="border-line min-h-10 w-28 rounded-lg border bg-card px-2.5 text-sm font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => handleTestQris('dynamic')}
                      className="border-line min-h-10 rounded-lg border bg-card px-3 text-xs font-bold hover:bg-page"
                    >
                      {t('Tes Dinamis (010212)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestQris('static_amount')}
                      className="border-line min-h-10 rounded-lg border bg-card px-3 text-xs font-bold hover:bg-page"
                    >
                      {t('Tes Statis+Nominal (010211)')}
                    </button>
                  </div>
                </div>
                {testQrisDataUrl && (
                  <div className="mt-4 flex flex-col items-center">
                    <img
                      src={testQrisDataUrl}
                      alt="QRIS Test"
                      className="h-52 w-52 rounded-lg bg-white p-2 shadow-xs"
                    />
                    <p className="text-muted mt-2 text-xs font-semibold">
                      {testQrisMeta}
                    </p>
                  </div>
                )}
              </div>
            )}

            <hr className="border-line" />

            {/* Auto-Confirm Webhook */}
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold uppercase">
                {t('Verifikasi Otomatis via Notifikasi HP (Opsional)')}
              </h3>
              <p className="text-muted text-xs leading-relaxed">
                {t('Untuk konfirmasi lunas otomatis tanpa klik manual, teruskan notifikasi pembayaran masuk dari aplikasi DANA di HP Android Anda (via MacroDroid / Tasker) ke endpoint berikut:')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="border-line bg-page min-w-0 flex-1 overflow-x-auto rounded-lg border px-3 py-2.5 font-mono text-xs">
                  POST {webhookEndpoint}
                </code>
                <button
                  type="button"
                  onClick={copyWebhookUrl}
                  className="border-line inline-flex min-h-10 items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-bold transition hover:bg-page"
                >
                  {copiedWebhook ? (
                    <CheckIcon className="h-3.5 w-3.5 text-green-600" />
                  ) : (
                    <CopyIcon className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedWebhook ? t('Tersalin') : t('Salin')}</span>
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold" htmlFor="whSecret">
                    {t('Webhook Secret (Header Authorization: Bearer …)')}
                  </label>
                  <input
                    id="whSecret"
                    type="password"
                    value={webhookSecretInput}
                    onChange={(e) => setWebhookSecretInput(e.target.value)}
                    placeholder={
                      hasWebhookSecret
                        ? t('Sudah diatur (isi untuk mengganti)')
                        : t('Masukkan token rahasia acak')
                    }
                    className="border-line mt-1 min-h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold" htmlFor="danaRegex">
                    {t('Pola Regex Nominal DANA')}
                  </label>
                  <input
                    id="danaRegex"
                    value={danaRegex}
                    onChange={(e) => setDanaRegex(e.target.value)}
                    className="border-line mt-1 min-h-10 w-full rounded-lg border px-3 font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="bg-primary min-h-11 rounded-lg px-5 text-sm font-bold text-on-primary hover:opacity-90 disabled:opacity-60"
            >
              {saving ? t('Menyimpan…') : t('Simpan Pengaturan QRIS')}
            </button>
          </form>

          {paymentLogs.length > 0 && (
            <div className="border-line rounded-xl border bg-card p-5">
              <h3 className="text-sm font-bold">{t('Log Notifikasi Webhook Terbaru')}</h3>
              <ul className="divide-line mt-3 divide-y text-xs">
                {paymentLogs.slice(0, 10).map((log) => (
                  <li key={log.id} className="py-2">
                    <div className="flex justify-between font-semibold">
                      <span>
                        {log.source}{' '}
                        {log.parsedAmount !== null
                          ? `· Rp${log.parsedAmount.toLocaleString('id-ID')}`
                          : ''}
                      </span>
                      <span
                        className={
                          log.matchedType ? 'text-green-700' : 'text-muted'
                        }
                      >
                        {log.matchedType
                          ? t('Cocok: {type} #{id}', {
                              type: log.matchedType,
                              id: log.matchedId ?? '',
                            })
                          : t('Tidak cocok')}
                      </span>
                    </div>
                    <p className="text-muted mt-0.5 truncate">{log.rawBody}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EMAIL & NOTIFIKASI */}
      {tab === 'email' && (
        <form
          className="border-line mt-4 space-y-5 rounded-xl border bg-card p-5"
          onSubmit={async (e) => {
            e.preventDefault()
            const patch: Record<string, unknown> = {
              emailProvider,
              emailFromName,
              emailFromAddress,
              mailgunDomain,
              mailgunRegion,
              emailWebhookUrl,
              adminNotifyEmail,
              telegramChatId,
            }
            if (emailApiKeyInput.trim()) patch.emailApiKey = emailApiKeyInput.trim()
            if (telegramTokenInput.trim()) {
              patch.telegramBotToken = telegramTokenInput.trim()
            }
            await savePatch(patch, t('Pengaturan email & notifikasi disimpan.'))
            setEmailApiKeyInput('')
            setTelegramTokenInput('')
          }}
        >
          <div>
            <h2 className="text-base font-bold">
              {t('Pengiriman Email Produk Digital')}
            </h2>
            <p className="text-muted text-xs">
              {t('Gunakan HTTP Email API agar pengiriman file produk digital berjalan cepat dan andal di Cloudflare Workers.')}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold" htmlFor="emailProv">
                {t('Provider Email')}
              </label>
              <select
                id="emailProv"
                value={emailProvider}
                onChange={(e) =>
                  setEmailProvider(e.target.value as EmailProvider)
                }
                className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
              >
                <option value="none">{t('Nonaktif')}</option>
                <option value="resend">{t('Resend (Rekomendasi)')}</option>
                <option value="brevo">Brevo (Sendinblue)</option>
                <option value="mailgun">Mailgun</option>
                <option value="webhook">Custom HTTP Webhook</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="emailKey">
                {t('API Key / Bearer Secret')}
              </label>
              <input
                id="emailKey"
                type="password"
                value={emailApiKeyInput}
                onChange={(e) => setEmailApiKeyInput(e.target.value)}
                placeholder={
                  hasEmailApiKey
                    ? t('Tersimpan (isi untuk mengganti)')
                    : 're_xxxxxxxx'
                }
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold" htmlFor="fromName">
                {t('Nama Pengirim')}
              </label>
              <input
                id="fromName"
                value={emailFromName}
                onChange={(e) => setEmailFromName(e.target.value)}
                placeholder={siteName || 'Makinship'}
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="fromAddr">
                {t('Alamat Email Pengirim')}
              </label>
              <input
                id="fromAddr"
                type="email"
                value={emailFromAddress}
                onChange={(e) => setEmailFromAddress(e.target.value)}
                placeholder="noreply@domainanda.com"
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
          </div>

          {emailProvider === 'mailgun' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold" htmlFor="mgDom">
                  Mailgun Domain
                </label>
                <input
                  id="mgDom"
                  value={mailgunDomain}
                  onChange={(e) => setMailgunDomain(e.target.value)}
                  placeholder="mg.domainanda.com"
                  className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold" htmlFor="mgReg">
                  Mailgun Region
                </label>
                <select
                  id="mgReg"
                  value={mailgunRegion}
                  onChange={(e) =>
                    setMailgunRegion(e.target.value as 'us' | 'eu')
                  }
                  className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
                >
                  <option value="us">US (api.mailgun.net)</option>
                  <option value="eu">EU (api.eu.mailgun.net)</option>
                </select>
              </div>
            </div>
          )}

          {emailProvider === 'webhook' && (
            <div>
              <label className="block text-sm font-semibold" htmlFor="emailWhUrl">
                Custom Email Webhook URL
              </label>
              <input
                id="emailWhUrl"
                type="url"
                value={emailWebhookUrl}
                onChange={(e) => setEmailWebhookUrl(e.target.value)}
                placeholder="https://n8n.domainanda.com/webhook/send-email"
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
          )}

          <div className="bg-page border-line flex flex-wrap items-end gap-2 rounded-xl border p-3.5">
            <div className="min-w-[200px] flex-1">
              <label className="block text-xs font-semibold" htmlFor="testTo">
                {t('Uji Pengiriman Email')}
              </label>
              <input
                id="testTo"
                type="email"
                value={testEmailTo}
                onChange={(e) => setTestEmailTo(e.target.value)}
                placeholder="emailanda@gmail.com"
                className="border-line mt-1 min-h-10 w-full rounded-lg border bg-card px-3 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleTestEmail}
              className="border-line min-h-10 rounded-lg border bg-card px-4 text-xs font-bold hover:bg-page"
            >
              {t('Kirim Email Tes')}
            </button>
          </div>

          <hr className="border-line" />

          <div>
            <h3 className="text-sm font-extrabold uppercase">
              {t('Notifikasi Admin (Pesanan & Donasi Baru)')}
            </h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold" htmlFor="admEmail">
                  {t('Email Notifikasi Admin (opsional)')}
                </label>
                <input
                  id="admEmail"
                  type="email"
                  value={adminNotifyEmail}
                  onChange={(e) => setAdminNotifyEmail(e.target.value)}
                  placeholder="admin@domainanda.com"
                  className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold" htmlFor="tgToken">
                  Telegram Bot Token
                </label>
                <input
                  id="tgToken"
                  type="password"
                  value={telegramTokenInput}
                  onChange={(e) => setTelegramTokenInput(e.target.value)}
                  placeholder={
                    hasTelegramToken
                      ? t('Tersimpan (isi untuk mengganti)')
                      : '123456:ABC-DEF...'
                  }
                  className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold" htmlFor="tgChat">
                  Telegram Chat ID
                </label>
                <input
                  id="tgChat"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="123456789"
                  className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleTestTelegram}
              className="border-line mt-3 min-h-9 rounded-lg border px-3.5 text-xs font-bold hover:bg-page"
            >
              {t('Kirim Tes Telegram')}
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-primary min-h-11 rounded-lg px-5 text-sm font-bold text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            {saving ? t('Menyimpan…') : t('Simpan Pengaturan Email')}
          </button>
        </form>
      )}

      {/* TAB 4: KREATOR & DONASI */}
      {tab === 'donation' && (
        <form
          className="border-line mt-4 space-y-5 rounded-xl border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault()
            const parsedPresets = donationPresetsText
              .split(',')
              .map((s) => Math.trunc(Number(s.trim())))
              .filter((n) => Number.isFinite(n) && n >= 1000)
            savePatch(
              {
                creatorName,
                creatorBio,
                creatorAvatarKey,
                creatorBannerKey,
                creatorSocialLinks: socialLinks.filter(
                  (l) => l.label.trim() && l.url.trim(),
                ),
                donationInputStyle: donationStyle,
                donationUnitName,
                donationUnitEmoji,
                donationUnitPrice: Math.max(
                  1000,
                  Math.trunc(Number(donationUnitPrice) || 15000),
                ),
                donationPresets:
                  parsedPresets.length > 0
                    ? parsedPresets
                    : [5000, 10000, 25000, 50000, 100000],
                donationMinAmount: Math.max(
                  1000,
                  Math.trunc(Number(donationMin) || 1000),
                ),
                donationMaxAmount: Math.max(
                  10000,
                  Math.trunc(Number(donationMax) || 10000000),
                ),
                donationShowLeaderboard: showLeaderboard,
                donationProfanityWords: profanityWords,
              },
              t('Pengaturan kreator & donasi disimpan.'),
            )
          }}
        >
          {/* Banner Header Halaman Donasi */}
          <div>
            <p className="block text-sm font-semibold">
              {t('Banner header halaman donasi')}
            </p>
            <p className="text-muted mt-0.5 text-xs">
              {t('Opsional. Gambar latar di bagian atas kartu profil kreator (rekomendasi 1200×320 px).')}
            </p>
            <div className="mt-2 space-y-2.5">
              <div className="border-line relative h-28 w-full overflow-hidden rounded-xl border">
                {imageUrl(creatorBannerKey) ? (
                  <img
                    src={imageUrl(creatorBannerKey)!}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="from-primary-soft via-primary/15 to-primary-soft flex h-full w-full items-center justify-center bg-gradient-to-r text-xs text-muted">
                    {t('Menggunakan gradasi bawaan')}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="border-line inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-bold hover:bg-page">
                  <UploadIcon className="h-3.5 w-3.5" />
                  <span>
                    {uploadingBanner
                      ? t('Mengunggah…')
                      : creatorBannerKey
                        ? t('Ganti Banner Donasi')
                        : t('Unggah Banner Donasi')}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploadingBanner}
                    onChange={(e) => {
                      handleBannerUpload(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </label>
                {creatorBannerKey && (
                  <button
                    type="button"
                    onClick={() => setCreatorBannerKey(null)}
                    className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    {t('Hapus')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="border-line bg-page flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border text-lg font-bold">
              {imageUrl(creatorAvatarKey) ? (
                <img
                  src={imageUrl(creatorAvatarKey)!}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                creatorName.slice(0, 1).toUpperCase() || 'M'
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="border-line inline-flex min-h-9 cursor-pointer items-center rounded-lg border px-3 text-xs font-bold hover:bg-page">
                {uploadingAvatar ? t('Mengunggah…') : t('Unggah Avatar Kreator')}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploadingAvatar}
                  onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                />
              </label>
              {creatorAvatarKey && (
                <button
                  type="button"
                  onClick={() => setCreatorAvatarKey(null)}
                  className="border-line min-h-9 rounded-lg border px-3 text-xs font-semibold text-red-600"
                >
                  {t('Hapus')}
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold" htmlFor="cName">
                {t('Nama Kreator')}
              </label>
              <input
                id="cName"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="dStyle">
                {t('Gaya Pilihan Nominal Donasi')}
              </label>
              <select
                id="dStyle"
                value={donationStyle}
                onChange={(e) =>
                  setDonationStyle(e.target.value as DonationInputStyle)
                }
                className="border-line mt-1 min-h-11 w-full rounded-lg border bg-card px-3 text-sm"
              >
                <option value="presets">
                  {t('Tombol Nominal Cepat (ala Saweria)')}
                </option>
                <option value="unit">
                  {t('Satuan Traktir / Kopi (ala Buy Me a Coffee)')}
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold" htmlFor="cBio">
              {t('Bio / Ajakan Dukungan')}
            </label>
            <textarea
              id="cBio"
              rows={2}
              value={creatorBio}
              onChange={(e) => setCreatorBio(e.target.value)}
              placeholder={t('Terima kasih sudah mendukung karya open source dan konten saya!')}
              className="border-line mt-1 w-full rounded-lg border p-3 text-sm"
            />
          </div>

          {donationStyle === 'unit' ? (
            <div className="bg-page border-line grid gap-3 rounded-xl border p-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold" htmlFor="uEmoji">
                  {t('Emoji')}
                </label>
                <input
                  id="uEmoji"
                  value={donationUnitEmoji}
                  onChange={(e) => setDonationUnitEmoji(e.target.value)}
                  className="border-line mt-1 min-h-10 w-full rounded-lg border bg-card px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold" htmlFor="uName">
                  {t('Nama Satuan')}
                </label>
                <input
                  id="uName"
                  value={donationUnitName}
                  onChange={(e) => setDonationUnitName(e.target.value)}
                  placeholder={t('Kopi')}
                  className="border-line mt-1 min-h-10 w-full rounded-lg border bg-card px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold" htmlFor="uPrice">
                  {t('Harga per Satuan')}
                </label>
                <input
                  id="uPrice"
                  inputMode="numeric"
                  value={donationUnitPrice}
                  onChange={(e) => setDonationUnitPrice(e.target.value)}
                  className="border-line mt-1 min-h-10 w-full rounded-lg border bg-card px-3 text-sm"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold" htmlFor="presets">
                {t('Daftar Preset Nominal (pisahkan dengan koma)')}
              </label>
              <input
                id="presets"
                value={donationPresetsText}
                onChange={(e) => setDonationPresetsText(e.target.value)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold" htmlFor="dMin">
                {t('Minimal Donasi')}
              </label>
              <input
                id="dMin"
                inputMode="numeric"
                value={donationMin}
                onChange={(e) => setDonationMin(e.target.value)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="dMax">
                {t('Maksimal Donasi')}
              </label>
              <input
                id="dMax"
                inputMode="numeric"
                value={donationMax}
                onChange={(e) => setDonationMax(e.target.value)}
                className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={showLeaderboard}
              onChange={(e) => setShowLeaderboard(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
            {t('Tampilkan Leaderboard Pendukung Teratas')}
          </label>

          <div>
            <label className="block text-sm font-semibold" htmlFor="profanity">
              {t('Filter Kata Terlarang (pisahkan koma)')}
            </label>
            <textarea
              id="profanity"
              rows={2}
              value={profanityWords}
              onChange={(e) => setProfanityWords(e.target.value)}
              placeholder="kata1, kata2"
              className="border-line mt-1 w-full rounded-lg border p-3 text-sm"
            />
          </div>

          {/* Tautan Sosial */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{t('Tautan Media Sosial')}</span>
              <button
                type="button"
                onClick={() =>
                  setSocialLinks((prev) => [...prev, { label: '', url: '' }])
                }
                className="text-primary-text text-xs font-bold"
              >
                + {t('Tambah Tautan')}
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {socialLinks.map((link, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    value={link.label}
                    onChange={(e) =>
                      setSocialLinks((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="YouTube"
                    className="border-line min-h-10 w-32 rounded-lg border px-3 text-xs"
                  />
                  <input
                    value={link.url}
                    onChange={(e) =>
                      setSocialLinks((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, url: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="https://youtube.com/@..."
                    className="border-line min-h-10 flex-1 rounded-lg border px-3 text-xs"
                  />
                  <button
                    type="button"
                    aria-label={t('Hapus tautan')}
                    onClick={() =>
                      setSocialLinks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="border-line inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border text-red-600 transition hover:bg-red-50"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-primary min-h-11 rounded-lg px-5 text-sm font-bold text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            {saving ? t('Menyimpan…') : t('Simpan Pengaturan Donasi')}
          </button>
        </form>
      )}

      {/* TAB 5: SHOPEE API */}
      {tab === 'shopee' && (
        <form
          className="border-line mt-4 space-y-4 rounded-xl border bg-card p-5"
          onSubmit={async (e) => {
            e.preventDefault()
            await savePatch({
              affiliateDisclosure,
              shopeeAppId,
              shopeeAppSecret: shopeeAppSecret || undefined,
            })
            setShopeeAppSecret('')
          }}
        >
          <div>
            <label className="block text-sm font-semibold" htmlFor="affDisc">
              {t('Pernyataan afiliasi (footer)')}
            </label>
            <textarea
              id="affDisc"
              rows={3}
              value={affiliateDisclosure}
              onChange={(e) => setAffiliateDisclosure(e.target.value)}
              className="border-line mt-1 w-full rounded-lg border p-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold" htmlFor="appId">
              Shopee Affiliate App ID
            </label>
            <input
              id="appId"
              value={shopeeAppId}
              onChange={(e) => setShopeeAppId(e.target.value)}
              className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold" htmlFor="appSec">
              Shopee Affiliate App Secret
            </label>
            <input
              id="appSec"
              type="password"
              value={shopeeAppSecret}
              onChange={(e) => setShopeeAppSecret(e.target.value)}
              placeholder={
                hasShopeeSecret
                  ? t('Tersimpan di server (isi untuk mengganti)')
                  : ''
              }
              className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-primary min-h-11 rounded-lg px-5 text-sm font-bold text-on-primary"
            >
              {saving ? t('Menyimpan…') : t('Simpan')}
            </button>
            {(shopeeAppId || hasShopeeSecret) && (
              <button
                type="button"
                onClick={() =>
                  savePatch(
                    { clearShopeeCredentials: true },
                    t('Kredensial Shopee dihapus.'),
                  )
                }
                className="border-line min-h-11 rounded-lg border px-4 text-sm font-semibold text-red-600"
              >
                {t('Hapus Kredensial')}
              </button>
            )}
          </div>
        </form>
      )}

      {/* TAB 6: KEAMANAN */}
      {tab === 'security' && (
        <form
          onSubmit={handleChangePassword}
          className="border-line mt-4 space-y-4 rounded-xl border bg-card p-5"
        >
          <h2 className="text-base font-bold">{t('Ubah Password Admin')}</h2>
          <div>
            <label className="block text-sm font-semibold" htmlFor="curPw">
              {t('Password saat ini')}
            </label>
            <input
              id="curPw"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold" htmlFor="newPw">
              {t('Password baru (min. 10 karakter)')}
            </label>
            <input
              id="newPw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold" htmlFor="confPw">
              {t('Konfirmasi password baru')}
            </label>
            <input
              id="confPw"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="border-line mt-1 min-h-11 w-full rounded-lg border px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={changingPw}
            className="bg-primary min-h-11 rounded-lg px-5 text-sm font-bold text-on-primary"
          >
            {changingPw ? t('Mengubah…') : t('Ubah Password')}
          </button>
        </form>
      )}
        </div>
      </div>
    </section>
  )
}
