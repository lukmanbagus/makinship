import type {
  CategoryListResponse,
  Category,
  Product,
  ProductListResponse,
  PublicHomeData,
  PublicProductList,
  PublicDigitalProduct,
  PublicOrder,
  OrderListResponse,
  PublicDonationPageData,
  PublicDonationOrder,
  DonationListResponse,
  Donation,
  DonationMilestone,
  PaymentNotificationLog,
  DashboardData,
  AdminSettings,
  UpdateInfo,
} from '../../shared/types'
import type { LoginInput, SetupInput } from '../../shared/schemas'
import type { Language } from '../../shared/i18n'

export interface SetupStatus {
  installed: boolean
  needsToken: boolean
  siteName: string
  faviconKey: string | null
  language: Language
  themeColor: string
  currency: string
}

let requestLanguage: Language = 'en'

export function setApiLanguage(language: Language): void {
  requestLanguage = language
}

export class ApiError extends Error {
  code: string
  status: number

  constructor(code: string, message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept-Language', requestLanguage)
  const method = (init.method ?? 'GET').toUpperCase()
  if (
    method !== 'GET' &&
    method !== 'HEAD' &&
    !(init.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers,
  })
  const data = (await response.json().catch(() => null)) as
    | { error?: { code?: string; message?: string } }
    | null
  if (!response.ok) {
    throw new ApiError(
      data?.error?.code ?? 'ERROR',
      data?.error?.message ?? 'Terjadi kesalahan. Silakan coba lagi.',
      response.status,
    )
  }
  return data as T
}

export interface ProductQuery {
  q?: string
  category?: string
  status?: string
  type?: string
  page?: number
  limit?: number
}

export interface FetchResult {
  title: string
  price: number
  imageUrl: string | null
  imageKey: string | null
  soldText: string | null
  affiliateUrl: string | null
  shopId: string
  itemId: string
  source: 'affiliate_api' | 'html'
  shopeeUrl: string
}

export const api = {
  setupStatus: () => request<SetupStatus>('/api/setup/status'),
  setup: (input: SetupInput) =>
    request<{ ok: true }>('/api/setup', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  login: (input: LoginInput) =>
    request<{ ok: true }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ username: string }>('/api/me'),

  home: () => request<PublicHomeData>('/api/public/home'),
  publicProducts: (query: {
    category?: string
    q?: string
    sort?: string
    type?: string
    page?: number
    limit?: number
    excludeTop?: boolean
  }) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === '' || value === false) continue
      params.set(key, value === true ? '1' : String(value))
    }
    const suffix = params.toString()
    return request<PublicProductList>(
      `/api/public/products${suffix ? `?${suffix}` : ''}`,
    )
  },
  publicDigitalProduct: (slug: string) =>
    request<{ product: PublicDigitalProduct }>(
      `/api/public/products/${encodeURIComponent(slug)}`,
    ),

  // Public Orders (Direct Checkout)
  createOrder: (input: {
    productSlug: string
    buyerName: string
    buyerEmail: string
    buyerNote?: string
  }) =>
    request<{ accessToken: string; order: PublicOrder }>('/api/public/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  getPublicOrder: (code: string, token: string) =>
    request<{ order: PublicOrder }>(
      `/api/public/orders/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`,
    ),
  claimOrderPaid: (code: string, token: string) =>
    request<{ ok: true; status: string }>(
      `/api/public/orders/${encodeURIComponent(code)}/confirm-claim?token=${encodeURIComponent(token)}`,
      { method: 'POST', body: JSON.stringify({}) },
    ),
  uploadOrderProof: (code: string, token: string, file: File) => {
    const body = new FormData()
    body.append('file', file)
    return request<{ ok: true; status: string }>(
      `/api/public/orders/${encodeURIComponent(code)}/proof?token=${encodeURIComponent(token)}`,
      { method: 'POST', body },
    )
  },

  // Public Donations
  donationPage: () => request<PublicDonationPageData>('/api/public/donations'),
  createDonation: (input: {
    supporterName?: string
    isAnonymous?: boolean
    supporterEmail?: string
    amount: number
    message?: string
  }) =>
    request<{ accessToken: string; donation: PublicDonationOrder }>(
      '/api/public/donations',
      { method: 'POST', body: JSON.stringify(input) },
    ),
  getPublicDonation: (code: string, token: string) =>
    request<{ donation: PublicDonationOrder }>(
      `/api/public/donations/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`,
    ),
  claimDonationPaid: (code: string, token: string) =>
    request<{ ok: true; status: string }>(
      `/api/public/donations/${encodeURIComponent(code)}/confirm-claim?token=${encodeURIComponent(token)}`,
      { method: 'POST', body: JSON.stringify({}) },
    ),
  uploadDonationProof: (code: string, token: string, file: File) => {
    const body = new FormData()
    body.append('file', file)
    return request<{ ok: true; status: string }>(
      `/api/public/donations/${encodeURIComponent(code)}/proof?token=${encodeURIComponent(token)}`,
      { method: 'POST', body },
    )
  },

  // Admin Categories & Products
  categories: () => request<CategoryListResponse>('/api/admin/categories'),
  createCategory: (input: Partial<Category> & { name: string }) =>
    request<{ category: Category }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateCategory: (id: number, input: Partial<Category>) =>
    request<{ category: Category }>(`/api/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deleteCategory: (id: number) =>
    request<{ ok: true }>(`/api/admin/categories/${id}`, { method: 'DELETE' }),

  products: (query: ProductQuery = {}) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params.set(key, String(value))
    }
    const suffix = params.toString()
    return request<ProductListResponse>(
      `/api/admin/products${suffix ? `?${suffix}` : ''}`,
    )
  },
  product: (id: number) =>
    request<{ product: Product }>(`/api/admin/products/${id}`),
  createProduct: (input: Record<string, unknown>) =>
    request<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateProduct: (id: number, input: Record<string, unknown>) =>
    request<{ product: Product }>(`/api/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deleteProduct: (id: number) =>
    request<{ ok: true }>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  fetchShopee: (url: string) =>
    request<FetchResult>('/api/admin/fetch', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),
  syncProduct: (id: number) =>
    request<{ product: Product }>(`/api/admin/products/${id}/sync`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  // Admin Orders
  adminOrders: (query: { status?: string; q?: string; page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params.set(key, String(value))
    }
    const suffix = params.toString()
    return request<OrderListResponse>(
      `/api/admin/orders${suffix ? `?${suffix}` : ''}`,
    )
  },
  confirmOrder: (id: number) =>
    request<{ ok: true; emailSent?: boolean; emailError?: string }>(
      `/api/admin/orders/${id}/confirm`,
      { method: 'POST', body: JSON.stringify({}) },
    ),
  cancelOrder: (id: number) =>
    request<{ ok: true }>(`/api/admin/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  resendOrderEmail: (id: number) =>
    request<{ ok: true }>(`/api/admin/orders/${id}/resend-email`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  resetOrderDownload: (id: number) =>
    request<{ ok: true }>(`/api/admin/orders/${id}/reset-download`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  // Admin Donations & Milestones
  adminDonations: (query: { status?: string; page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params.set(key, String(value))
    }
    const suffix = params.toString()
    return request<DonationListResponse>(
      `/api/admin/donations${suffix ? `?${suffix}` : ''}`,
    )
  },
  confirmDonation: (id: number) =>
    request<{ ok: true }>(`/api/admin/donations/${id}/confirm`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  cancelDonation: (id: number) =>
    request<{ ok: true }>(`/api/admin/donations/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  updateDonation: (
    id: number,
    input: { isPublic?: boolean; message?: string | null; creatorReply?: string | null },
  ) =>
    request<{ donation: Donation }>(`/api/admin/donations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  milestones: () => request<{ milestones: DonationMilestone[] }>('/api/admin/milestones'),
  createMilestone: (input: {
    title: string
    targetAmount: number
    startingAmount?: number
    isActive?: boolean
  }) =>
    request<{ id: number }>('/api/admin/milestones', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateMilestone: (
    id: number,
    input: {
      title?: string
      targetAmount?: number
      startingAmount?: number
      isActive?: boolean
    },
  ) =>
    request<{ ok: true }>(`/api/admin/milestones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deleteMilestone: (id: number) =>
    request<{ ok: true }>(`/api/admin/milestones/${id}`, { method: 'DELETE' }),

  // Admin Dashboard, Settings & Tests
  dashboard: () => request<DashboardData>('/api/admin/dashboard'),
  updateInfo: () => request<UpdateInfo>('/api/admin/update'),
  settings: () =>
    request<{ settings: AdminSettings }>('/api/admin/settings'),
  updateSettings: (input: Record<string, unknown>) =>
    request<{ ok: true }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  testQris: (
    input: { amount?: number; mode?: string; includeOrderRef?: boolean } = {},
  ) =>
    request<{
      qrisPayload: string
      amount: number
      mode: string
      merchantName: string
      acquirer: string
    }>('/api/admin/settings/test-qris', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  testEmail: (to: string) =>
    request<{ ok: true }>('/api/admin/settings/test-email', {
      method: 'POST',
      body: JSON.stringify({ to }),
    }),
  testTelegram: () =>
    request<{ ok: true }>('/api/admin/settings/test-telegram', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  paymentLogs: () =>
    request<{ logs: PaymentNotificationLog[] }>('/api/admin/payment-logs'),

  changePassword: (input: {
    currentPassword: string
    newPassword: string
    confirmPassword: string
  }) =>
    request<{ ok: true }>('/api/admin/password', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  upload: (file: File, kind: 'image' | 'favicon' = 'image') => {
    const body = new FormData()
    body.append('file', file)
    const path =
      kind === 'favicon' ? '/api/admin/upload?kind=favicon' : '/api/admin/upload'
    return request<{ key: string; url: string }>(path, {
      method: 'POST',
      body,
    })
  },
  uploadDigital: (file: File) => {
    const body = new FormData()
    body.append('file', file)
    return request<{
      key: string
      fileName: string
      fileSize: number
      fileMime: string
    }>('/api/admin/upload-digital', {
      method: 'POST',
      body,
    })
  },
}
