import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { useLanguage } from '../../lib/language'
import { usePageMeta } from '../../lib/seo'
import AdminFooter from '../../components/AdminFooter'
import {
  ExternalLinkIcon,
  FolderIcon,
  HeartIcon,
  HomeIcon,
  LogOutIcon,
  PackageIcon,
  ReceiptIcon,
  SlidersIcon,
} from '../../components/icons'

interface NavItem {
  to: string
  label: string
  end: boolean
  icon: ReactNode
  badge?: number
}

export default function AdminLayout({
  siteName = 'Makinship',
}: {
  siteName?: string
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useLanguage()

  const adminSection = location.pathname.startsWith('/admin/produk')
    ? t('Produk')
    : location.pathname.startsWith('/admin/pesanan')
      ? t('Pesanan')
      : location.pathname.startsWith('/admin/donasi')
        ? t('Donasi')
        : location.pathname.startsWith('/admin/kategori')
          ? t('Kategori')
          : location.pathname.startsWith('/admin/pengaturan')
            ? t('Pengaturan')
            : t('Dashboard')

  usePageMeta({
    title: `${adminSection} · ${t('Admin')} — ${siteName}`,
    noindex: true,
  })

  const [username, setUsername] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)
  const [pendingOrders, setPendingOrders] = useState(0)
  const [pendingDonations, setPendingDonations] = useState(0)

  useEffect(() => {
    let active = true
    api
      .me()
      .then((data) => {
        if (active) setUsername(data.username)
      })
      .catch((error) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) {
          navigate('/admin/login', {
            replace: true,
            state: { from: location.pathname },
          })
        }
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [navigate, location.pathname])

  useEffect(() => {
    if (!username) return
    let active = true
    api
      .dashboard()
      .then((d) => {
        if (!active) return
        setPendingOrders(d.pendingOrders)
        setPendingDonations(d.pendingDonations)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [username, location.pathname])

  async function handleLogout() {
    try {
      await api.logout()
    } finally {
      navigate('/admin/login', { replace: true })
    }
  }

  if (checking) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <div className="bg-line/40 h-6 w-40 animate-pulse rounded" />
        <div className="bg-line/40 mt-4 h-40 w-full animate-pulse rounded-xl" />
      </div>
    )
  }

  const links: NavItem[] = [
    {
      to: '/admin',
      label: t('Dashboard'),
      end: true,
      icon: <HomeIcon className="h-4 w-4 shrink-0" />,
    },
    {
      to: '/admin/produk',
      label: t('Produk'),
      end: false,
      icon: <PackageIcon className="h-4 w-4 shrink-0" />,
    },
    {
      to: '/admin/pesanan',
      label: t('Pesanan'),
      end: false,
      icon: <ReceiptIcon className="h-4 w-4 shrink-0" />,
      badge: pendingOrders,
    },
    {
      to: '/admin/donasi',
      label: t('Donasi'),
      end: false,
      icon: <HeartIcon className="h-4 w-4 shrink-0" />,
      badge: pendingDonations,
    },
    {
      to: '/admin/kategori',
      label: t('Kategori'),
      end: false,
      icon: <FolderIcon className="h-4 w-4 shrink-0" />,
    },
    {
      to: '/admin/pengaturan',
      label: t('Pengaturan'),
      end: false,
      icon: <SlidersIcon className="h-4 w-4 shrink-0" />,
    },
  ]

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-line sticky top-0 z-20 border-b bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/admin"
            className="flex items-center gap-2 text-lg font-extrabold tracking-tight"
          >
            <span>
              Makin<span className="text-primary-text">ship</span>
            </span>
            <span className="bg-primary-soft text-primary-ink rounded-md px-2 py-0.5 text-[11px] font-bold">
              Admin
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              target="_blank"
              aria-label={t('Lihat Situs')}
              className="border-line text-muted hover:bg-page hover:text-ink inline-flex min-h-10 items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-semibold transition"
            >
              <ExternalLinkIcon className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('Lihat Situs')}</span>
            </Link>

            {username && (
              <span className="bg-page border-line hidden min-h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold text-ink md:inline-flex">
                <span className="bg-primary-soft text-primary-ink flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold uppercase">
                  {username.slice(0, 1)}
                </span>
                <span>{username}</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('Keluar')}
              className="border-line hover:bg-page inline-flex min-h-10 items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-semibold text-ink transition"
            >
              <LogOutIcon className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{t('Keluar')}</span>
            </button>
          </div>
        </div>

        <nav
          aria-label={t('Navigasi admin')}
          className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6"
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-primary-soft text-primary-ink shadow-2xs'
                    : 'text-muted hover:bg-page hover:text-ink'
                }`
              }
            >
              {link.icon}
              <span>{link.label}</span>
              {link.badge !== undefined && link.badge > 0 && (
                <span className="bg-primary inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-extrabold text-on-primary tabular-nums">
                  {link.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
      <AdminFooter />
    </div>
  )
}
