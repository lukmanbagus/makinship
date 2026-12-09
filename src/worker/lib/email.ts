import { getSettingsMap } from './schema'
import { DEFAULT_SITE_NAME, normalizeEmailProvider } from './config'
import { formatMoney, normalizeCurrency } from '../../shared/currency'
import { normalizeLanguage, type Language } from '../../shared/i18n'
import type { DeliveryType } from '../../shared/types'

export interface EmailMessage {
  to: string
  subject: string
  html: string
  text: string
}

export interface EmailSendResult {
  ok: boolean
  error?: string
  skipped?: boolean
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function sendEmail(
  db: D1Database,
  message: EmailMessage,
): Promise<EmailSendResult> {
  const settings = await getSettingsMap(db, [
    'site_name',
    'email_provider',
    'email_from_name',
    'email_from_address',
    'email_api_key',
    'mailgun_domain',
    'mailgun_region',
    'email_webhook_url',
  ])

  const provider = normalizeEmailProvider(settings.email_provider)
  if (provider === 'none') {
    return { ok: false, skipped: true, error: 'Provider email belum dikonfigurasi.' }
  }

  const fromName = (settings.email_from_name || settings.site_name || DEFAULT_SITE_NAME).trim()
  const fromEmail = (settings.email_from_address || '').trim()
  const apiKey = (settings.email_api_key || '').trim()

  if (provider !== 'webhook' && (!fromEmail || !apiKey)) {
    return {
      ok: false,
      error: 'Konfigurasi alamat pengirim atau API Key email belum lengkap.',
    }
  }

  try {
    if (provider === 'resend') {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
        signal: AbortSignal.timeout(12000),
      })
      if (!response.ok) {
        const body = await response.text().catch(() => '')
        return { ok: false, error: `Resend (${response.status}): ${body.slice(0, 180)}` }
      }
      return { ok: true }
    }

    if (provider === 'brevo') {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: fromName, email: fromEmail },
          to: [{ email: message.to }],
          subject: message.subject,
          htmlContent: message.html,
          textContent: message.text,
        }),
        signal: AbortSignal.timeout(12000),
      })
      if (!response.ok) {
        const body = await response.text().catch(() => '')
        return { ok: false, error: `Brevo (${response.status}): ${body.slice(0, 180)}` }
      }
      return { ok: true }
    }

    if (provider === 'mailgun') {
      const domain = (settings.mailgun_domain || '').trim()
      if (!domain) {
        return { ok: false, error: 'Domain Mailgun belum diisi.' }
      }
      const region = settings.mailgun_region === 'eu' ? 'eu' : 'us'
      const endpoint =
        region === 'eu'
          ? `https://api.eu.mailgun.net/v3/${encodeURIComponent(domain)}/messages`
          : `https://api.mailgun.net/v3/${encodeURIComponent(domain)}/messages`
      const form = new URLSearchParams()
      form.set('from', `${fromName} <${fromEmail}>`)
      form.set('to', message.to)
      form.set('subject', message.subject)
      form.set('html', message.html)
      form.set('text', message.text)

      const auth = btoa(`api:${apiKey}`)
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
        signal: AbortSignal.timeout(12000),
      })
      if (!response.ok) {
        const body = await response.text().catch(() => '')
        return { ok: false, error: `Mailgun (${response.status}): ${body.slice(0, 180)}` }
      }
      return { ok: true }
    }

    if (provider === 'webhook') {
      const webhookUrl = (settings.email_webhook_url || '').trim()
      if (!webhookUrl || !/^https?:\/\//i.test(webhookUrl)) {
        return { ok: false, error: 'URL Webhook Email tidak valid.' }
      }
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fromName,
          fromEmail,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
        signal: AbortSignal.timeout(12000),
      })
      if (!response.ok) {
        const body = await response.text().catch(() => '')
        return { ok: false, error: `Webhook (${response.status}): ${body.slice(0, 180)}` }
      }
      return { ok: true }
    }

    return { ok: false, error: 'Provider email tidak dikenal.' }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim email.',
    }
  }
}

export async function sendTelegramNotification(
  db: D1Database,
  text: string,
): Promise<EmailSendResult> {
  const settings = await getSettingsMap(db, [
    'telegram_bot_token',
    'telegram_chat_id',
  ])
  const token = (settings.telegram_bot_token || '').trim()
  const chatId = (settings.telegram_chat_id || '').trim()
  if (!token || !chatId) {
    return { ok: false, skipped: true, error: 'Telegram Bot belum dikonfigurasi.' }
  }
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(10000),
      },
    )
    if (!response.ok) {
      const body = await response.text().catch(() => '')
      return { ok: false, error: `Telegram (${response.status}): ${body.slice(0, 160)}` }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim pesan Telegram.',
    }
  }
}

export async function notifyAdmin(
  db: D1Database,
  subject: string,
  plainText: string,
): Promise<void> {
  const settings = await getSettingsMap(db, [
    'admin_notify_email',
    'site_name',
  ])
  const siteName = settings.site_name || DEFAULT_SITE_NAME
  const tasks: Promise<unknown>[] = [
    sendTelegramNotification(db, `[${siteName}] ${subject}\n\n${plainText}`).catch(
      () => undefined,
    ),
  ]

  const adminEmail = (settings.admin_notify_email || '').trim()
  if (adminEmail) {
    tasks.push(
      sendEmail(db, {
        to: adminEmail,
        subject: `[${siteName}] ${subject}`,
        text: plainText,
        html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:20px;color:#1f1f1f">
          <h2 style="margin:0 0 12px">${escapeHtml(subject)}</h2>
          <pre style="white-space:pre-wrap;font-family:inherit;background:#faf7f5;padding:14px;border-radius:10px;border:1px solid #efe7e2">${escapeHtml(plainText)}</pre>
        </div>`,
      }).catch(() => undefined),
    )
  }

  await Promise.all(tasks)
}

export function buildDigitalOrderEmail(params: {
  siteName: string
  language: Language
  currency: string
  orderCode: string
  buyerName: string
  productTitle: string
  payableAmount: number
  deliveryType: DeliveryType
  downloadUrl: string | null
  downloadFileName: string | null
  maxDownloads: number
  downloadExpiryDays: number
  digitalExternalUrl: string | null
  digitalNote: string | null
  orderStatusUrl: string | null
}): EmailMessage {
  const lang = normalizeLanguage(params.language)
  const priceText = formatMoney(
    params.payableAmount,
    normalizeCurrency(params.currency),
  )
  const isEn = lang === 'en'

  const subject = isEn
    ? `Your digital product is ready — ${params.productTitle} (${params.orderCode})`
    : `Produk digital Anda siap — ${params.productTitle} (${params.orderCode})`

  const greeting = isEn
    ? `Hi ${params.buyerName},`
    : `Halo ${params.buyerName},`
  const intro = isEn
    ? `Thank you for your purchase at ${params.siteName}! Your payment has been confirmed.`
    : `Terima kasih atas pembelian Anda di ${params.siteName}! Pembayaran Anda telah dikonfirmasi.`

  const htmlParts: string[] = []
  const textParts: string[] = [
    greeting,
    '',
    intro,
    '',
    `${isEn ? 'Order Code' : 'Nomor Pesanan'}: ${params.orderCode}`,
    `${isEn ? 'Product' : 'Produk'}: ${params.productTitle}`,
    `${isEn ? 'Total Paid' : 'Total Dibayar'}: ${priceText}`,
    '',
  ]

  if (params.downloadUrl) {
    const btnLabel = isEn
      ? `Download ${params.downloadFileName || 'Digital File'}`
      : `Unduh ${params.downloadFileName || 'File Produk'}`
    const limitNote = isEn
      ? `Valid for ${params.downloadExpiryDays} days (up to ${params.maxDownloads} downloads).`
      : `Berlaku ${params.downloadExpiryDays} hari (maksimal ${params.maxDownloads}x unduhan).`
    htmlParts.push(`
      <div style="margin:20px 0">
        <a href="${escapeHtml(params.downloadUrl)}" style="display:inline-block;background:#f2542d;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${escapeHtml(btnLabel)}</a>
        <p style="margin:8px 0 0;font-size:12px;color:#6b6b6b">${escapeHtml(limitNote)}</p>
      </div>
    `)
    textParts.push(`${btnLabel}: ${params.downloadUrl}`, limitNote, '')
  }

  if (params.digitalExternalUrl) {
    const linkLabel = isEn ? 'Access Link' : 'Tautan Akses Produk'
    htmlParts.push(`
      <div style="margin:16px 0;padding:14px;background:#faf7f5;border:1px solid #efe7e2;border-radius:10px">
        <p style="margin:0 0 6px;font-size:13px;font-weight:700">${escapeHtml(linkLabel)}</p>
        <a href="${escapeHtml(params.digitalExternalUrl)}" style="color:#da4c29;word-break:break-all">${escapeHtml(params.digitalExternalUrl)}</a>
      </div>
    `)
    textParts.push(`${linkLabel}: ${params.digitalExternalUrl}`, '')
  }

  if (params.digitalNote) {
    const noteLabel = isEn ? 'Notes & Access Details' : 'Catatan & Info Akses'
    htmlParts.push(`
      <div style="margin:16px 0;padding:14px;background:#faf7f5;border:1px solid #efe7e2;border-radius:10px">
        <p style="margin:0 0 6px;font-size:13px;font-weight:700">${escapeHtml(noteLabel)}</p>
        <p style="margin:0;white-space:pre-wrap;font-size:14px">${escapeHtml(params.digitalNote)}</p>
      </div>
    `)
    textParts.push(`${noteLabel}:`, params.digitalNote, '')
  }

  if (params.orderStatusUrl) {
    const portalLabel = isEn
      ? 'View order status & re-download'
      : 'Lihat halaman pesanan & unduh ulang'
    htmlParts.push(`
      <p style="margin-top:20px;font-size:12px;color:#6b6b6b">
        ${escapeHtml(portalLabel)}: <a href="${escapeHtml(params.orderStatusUrl)}" style="color:#da4c29">${escapeHtml(params.orderStatusUrl)}</a>
      </p>
    `)
    textParts.push(`${portalLabel}: ${params.orderStatusUrl}`)
  }

  const html = `
    <div style="font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;max-width:580px;margin:0 auto;padding:24px;background:#ffffff;color:#1f1f1f;border:1px solid #efe7e2;border-radius:16px">
      <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#da4c29;text-transform:uppercase">${escapeHtml(params.siteName)}</p>
      <h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(isEn ? 'Payment Confirmed' : 'Pembayaran Dikonfirmasi')}</h1>
      <p style="margin:0 0 12px;font-size:14px">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6">${escapeHtml(intro)}</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px">
        <tr><td style="padding:6px 0;color:#6b6b6b">${escapeHtml(isEn ? 'Order Code' : 'Nomor Pesanan')}</td><td style="padding:6px 0;text-align:right;font-weight:700">${escapeHtml(params.orderCode)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b6b6b">${escapeHtml(isEn ? 'Product' : 'Produk')}</td><td style="padding:6px 0;text-align:right;font-weight:700">${escapeHtml(params.productTitle)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b6b6b">${escapeHtml(isEn ? 'Total Paid' : 'Total Dibayar')}</td><td style="padding:6px 0;text-align:right;font-weight:700">${escapeHtml(priceText)}</td></tr>
      </table>
      ${htmlParts.join('')}
    </div>
  `

  return {
    to: '',
    subject,
    html,
    text: textParts.join('\n'),
  }
}

export function buildDonationThankYouEmail(params: {
  siteName: string
  creatorName: string
  language: Language
  currency: string
  donationCode: string
  supporterName: string
  amount: number
  message: string | null
}): EmailMessage {
  const isEn = normalizeLanguage(params.language) === 'en'
  const amountText = formatMoney(
    params.amount,
    normalizeCurrency(params.currency),
  )
  const subject = isEn
    ? `Thank you for supporting ${params.creatorName}! (${params.donationCode})`
    : `Terima kasih telah mendukung ${params.creatorName}! (${params.donationCode})`

  const bodyLine = isEn
    ? `Your support of ${amountText} has been confirmed. Thank you for helping ${params.creatorName} keep creating!`
    : `Dukungan Anda sebesar ${amountText} telah dikonfirmasi. Terima kasih banyak telah membantu ${params.creatorName} terus berkarya!`

  const html = `
    <div style="font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#ffffff;color:#1f1f1f;border:1px solid #efe7e2;border-radius:16px">
      <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#da4c29;text-transform:uppercase">${escapeHtml(params.siteName)}</p>
      <h1 style="margin:0 0 14px;font-size:20px">${escapeHtml(isEn ? 'Thank You for Your Support!' : 'Terima Kasih atas Dukungan Anda!')}</h1>
      <p style="margin:0 0 12px;font-size:14px">${escapeHtml(isEn ? `Hi ${params.supporterName},` : `Halo ${params.supporterName},`)}</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6">${escapeHtml(bodyLine)}</p>
      ${
        params.message
          ? `<blockquote style="margin:14px 0;padding:12px 14px;background:#faf7f5;border-left:3px solid #f2542d;border-radius:6px;font-size:13px">${escapeHtml(params.message)}</blockquote>`
          : ''
      }
      <p style="margin:16px 0 0;font-size:12px;color:#6b6b6b">${escapeHtml(isEn ? 'Reference' : 'Referensi')}: ${escapeHtml(params.donationCode)}</p>
    </div>
  `

  const text = [
    isEn ? `Hi ${params.supporterName},` : `Halo ${params.supporterName},`,
    '',
    bodyLine,
    params.message ? `\n"${params.message}"` : '',
    `\n${isEn ? 'Reference' : 'Referensi'}: ${params.donationCode}`,
  ].join('\n')

  return { to: '', subject, html, text }
}
