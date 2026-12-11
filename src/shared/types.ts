export type ProductType = 'affiliate' | 'digital'
export type DeliveryType = 'file' | 'link' | 'text' | 'mixed'
export type HomepageMode = 'combined' | 'affiliate' | 'commerce' | 'donation'
export type PaymentStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'paid'
  | 'expired'
  | 'cancelled'
export type EmailProvider = 'none' | 'resend' | 'brevo' | 'mailgun' | 'webhook'
export type UniqueCodeMode = 'add' | 'subtract' | 'off'
export type QrisMode = 'dynamic' | 'static_amount' | 'static_raw'
export type DonationInputStyle = 'presets' | 'unit'

export interface CreatorSocialLink {
  label: string
  url: string
}

export interface Category {
  id: number
  parentId: number | null
  slug: string
  name: string
  imageKey: string | null
  sortOrder: number
  productCount?: number
}

export interface Product {
  id: number
  categoryId: number | null
  categoryName: string | null
  productType: ProductType
  slug: string | null
  description: string | null
  comparePrice: number | null
  platformLabel: string | null
  shopeeUrl: string
  affiliateUrl: string | null
  deliveryType: DeliveryType | null
  digitalFileKey: string | null
  digitalFileName: string | null
  digitalFileSize: number | null
  digitalFileMime: string | null
  digitalExternalUrl: string | null
  digitalNote: string | null
  downloadLimit: number
  downloadExpiryDays: number
  salesCount: number
  title: string
  price: number
  soldText: string | null
  imageKey: string | null
  isTop: boolean
  status: 'published' | 'hidden'
  clickCount: number
  lastSyncedAt: number | null
  createdAt: number
  updatedAt: number
}

export interface ProductListResponse {
  products: Product[]
  total: number
  page: number
  limit: number
}

export interface CategoryListResponse {
  categories: Category[]
}

export interface PublicProduct {
  id: number
  productType: ProductType
  slug: string | null
  title: string
  price: number
  comparePrice: number | null
  soldText: string | null
  salesCount: number
  platformLabel: string | null
  deliveryType: DeliveryType | null
  imageKey: string | null
  isTop: boolean
  url: string
  categorySlug: string | null
  categoryName: string | null
}

export interface PublicDigitalProduct {
  id: number
  slug: string
  title: string
  description: string
  price: number
  comparePrice: number | null
  imageKey: string | null
  isTop: boolean
  salesCount: number
  soldText: string | null
  deliveryType: DeliveryType
  digitalFileName: string | null
  digitalFileSize: number | null
  downloadLimit: number
  downloadExpiryDays: number
  categorySlug: string | null
  categoryName: string | null
}

export interface ModuleConfig {
  affiliate: boolean
  commerce: boolean
  donation: boolean
  homepageMode: HomepageMode
}

export interface PublicSettings {
  siteName: string
  bannerText: string
  heroTitle: string
  heroDescription: string
  heroImageKey: string | null
  seoDescription: string
  faviconKey: string | null
  affiliateDisclosure: string
  language: 'en' | 'id'
  themeColor: string
  currency: string
  productsPerPage: number
  modules: ModuleConfig
  qrisConfigured: boolean
  creatorName: string
  creatorBio: string
  creatorAvatarKey: string | null
  creatorBannerKey: string | null
}

export interface PublicHomeData {
  settings: PublicSettings
  categories: Category[]
  topProducts: PublicProduct[]
}

export interface PublicProductList {
  products: PublicProduct[]
  total: number
  page: number
  limit: number
  category: Category | null
  parent: { slug: string; name: string } | null
  subcategories: Category[]
}

export interface Order {
  id: number
  orderCode: string
  productId: number | null
  productTitle: string
  deliveryType: DeliveryType
  digitalFileName: string | null
  digitalExternalUrl: string | null
  digitalNote: string | null
  buyerName: string
  buyerEmail: string
  buyerNote: string | null
  baseAmount: number
  uniqueCode: number
  payableAmount: number
  status: PaymentStatus
  proofImageKey: string | null
  emailSentAt: number | null
  emailError: string | null
  paidAt: number | null
  verifiedBy: string | null
  expiresAt: number
  createdAt: number
  updatedAt: number
  downloadCount: number
  maxDownloads: number
  downloadExpiresAt: number | null
}

export interface OrderListResponse {
  orders: Order[]
  total: number
  page: number
  limit: number
  pendingCount: number
}

export interface PublicOrder {
  orderCode: string
  productTitle: string
  productSlug: string | null
  deliveryType: DeliveryType
  buyerName: string
  buyerEmail: string
  baseAmount: number
  uniqueCode: number
  payableAmount: number
  qrisPayload: string
  merchantName: string
  status: PaymentStatus
  hasProof: boolean
  expiresAt: number
  paidAt: number | null
  createdAt: number
  downloadUrl: string | null
  downloadFileName: string | null
  downloadCount: number
  maxDownloads: number
  downloadExpiresAt: number | null
  digitalExternalUrl: string | null
  digitalNote: string | null
}

export interface DonationMilestone {
  id: number
  title: string
  targetAmount: number
  startingAmount: number
  currentAmount?: number
  isActive: boolean
  createdAt: number
}

export interface Donation {
  id: number
  donationCode: string
  supporterName: string
  supporterEmail: string | null
  isAnonymous: boolean
  message: string | null
  creatorReply: string | null
  baseAmount: number
  uniqueCode: number
  payableAmount: number
  status: PaymentStatus
  isPublic: boolean
  proofImageKey: string | null
  emailSentAt: number | null
  paidAt: number | null
  verifiedBy: string | null
  expiresAt: number
  createdAt: number
  updatedAt: number
}

export interface DonationListResponse {
  donations: Donation[]
  total: number
  page: number
  limit: number
  pendingCount: number
  totalRaised: number
}

export interface PublicDonationFeedItem {
  id: number
  supporterName: string
  amount: number
  message: string | null
  creatorReply: string | null
  paidAt: number
}

export interface PublicLeaderboardItem {
  supporterName: string
  totalAmount: number
  donationCount: number
}

export interface PublicDonationPageData {
  enabled: boolean
  qrisConfigured: boolean
  creatorName: string
  creatorBio: string
  creatorAvatarKey: string | null
  creatorBannerKey: string | null
  creatorSocialLinks: CreatorSocialLink[]
  inputStyle: DonationInputStyle
  unitName: string
  unitEmoji: string
  unitPrice: number
  presets: number[]
  minAmount: number
  maxAmount: number
  showLeaderboard: boolean
  milestone: (DonationMilestone & { currentAmount: number }) | null
  recentDonations: PublicDonationFeedItem[]
  leaderboardMonth: PublicLeaderboardItem[]
  leaderboardAll: PublicLeaderboardItem[]
}

export interface PublicDonationOrder {
  donationCode: string
  supporterName: string
  isAnonymous: boolean
  message: string | null
  baseAmount: number
  uniqueCode: number
  payableAmount: number
  qrisPayload: string
  merchantName: string
  status: PaymentStatus
  hasProof: boolean
  expiresAt: number
  paidAt: number | null
  createdAt: number
}

export interface PaymentNotificationLog {
  id: number
  source: string
  rawTitle: string | null
  rawBody: string
  parsedAmount: number | null
  matchedType: 'order' | 'donation' | null
  matchedId: number | null
  createdAt: number
}

export interface DashboardData {
  totalProducts: number
  totalDigitalProducts: number
  totalAffiliateProducts: number
  clicks7: number
  clicks30: number
  ordersPaidCount: number
  ordersRevenue30: number
  ordersRevenueTotal: number
  pendingOrders: number
  donationsPaidCount: number
  donationsTotal30: number
  donationsTotalAll: number
  pendingDonations: number
  topProducts: Array<{
    id: number
    productType: ProductType
    title: string
    price: number
    imageKey: string | null
    clickCount: number
    salesCount: number
  }>
}

export interface AdminSettings {
  siteName: string
  bannerText: string
  heroTitle: string
  heroDescription: string
  heroImageKey: string | null
  seoDescription: string
  faviconKey: string | null
  affiliateDisclosure: string
  shopeeAppId: string
  hasShopeeSecret: boolean
  language: 'en' | 'id'
  themeColor: string
  currency: string
  productsPerPage: number
  // Multi-purpose modules
  moduleAffiliateEnabled: boolean
  moduleCommerceEnabled: boolean
  moduleDonationEnabled: boolean
  homepageMode: HomepageMode
  // QRIS & Payment
  qrisConfigured: boolean
  qrisMerchantName: string
  qrisMerchantCity: string
  qrisAcquirer: string
  qrisMode: QrisMode
  includeOrderRefInQris: boolean
  uniqueCodeMode: UniqueCodeMode
  paymentExpiryMinutes: number
  hasWebhookSecret: boolean
  danaNotificationRegex: string
  // Email & Notifications
  emailProvider: EmailProvider
  emailFromName: string
  emailFromAddress: string
  hasEmailApiKey: boolean
  mailgunDomain: string
  mailgunRegion: 'us' | 'eu'
  emailWebhookUrl: string
  adminNotifyEmail: string
  hasTelegramBotToken: boolean
  telegramChatId: string
  // Creator & Donation
  creatorName: string
  creatorBio: string
  creatorAvatarKey: string | null
  creatorBannerKey: string | null
  creatorSocialLinks: CreatorSocialLink[]
  donationInputStyle: DonationInputStyle
  donationUnitName: string
  donationUnitEmoji: string
  donationUnitPrice: number
  donationPresets: number[]
  donationMinAmount: number
  donationMaxAmount: number
  donationShowLeaderboard: boolean
  donationProfanityWords: string
}

export interface UpdateInfo {
  currentVersion: string
  latestVersion: string
  updateAvailable: boolean
  checked: boolean
  repository: string
  releaseUrl: string | null
  publishedAt: string | null
}
