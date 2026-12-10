import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api, ApiError } from '../../lib/api'
import { imageUrl } from '../../lib/format'
import { useLanguage } from '../../lib/language'
import IconButton from '../../components/IconButton'
import { PencilIcon, TrashIcon, UploadIcon } from '../../components/icons'
import type { Category } from '../../../shared/types'

interface FormState {
  id: number | null
  name: string
  parentId: string
  sortOrder: string
  imageKey: string | null
}

const emptyForm: FormState = {
  id: null,
  name: '',
  parentId: '',
  sortOrder: '0',
  imageKey: null,
}

export default function Categories() {
  const { t } = useLanguage()
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState<FormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function reload() {
    const data = await api.categories()
    setCategories(data.categories)
  }

  useEffect(() => {
    reload()
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.message : t('Gagal memuat kategori.'),
        ),
      )
      .finally(() => setLoading(false))
  }, [t])

  function startEdit(category: Category) {
    setForm({
      id: category.id,
      name: category.name,
      parentId: category.parentId ? String(category.parentId) : '',
      sortOrder: String(category.sortOrder),
      imageKey: category.imageKey,
    })
    setError(null)
    setNotice(null)
  }

  async function handleUpload(file: File | undefined) {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const data = await api.upload(file)
      setForm((current) => ({ ...current, imageKey: data.key }))
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('Gagal mengunggah gambar.'),
      )
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!form.name.trim()) {
      setError(t('Nama kategori wajib diisi.'))
      return
    }

    const payload = {
      name: form.name.trim(),
      parentId: form.parentId ? Number(form.parentId) : null,
      sortOrder: Number(form.sortOrder) || 0,
      imageKey: form.imageKey,
    }

    setSaving(true)
    try {
      if (form.id) {
        await api.updateCategory(form.id, payload)
      } else {
        await api.createCategory(payload)
      }
      await reload()
      setForm(emptyForm)
      setNotice(t('Kategori berhasil disimpan.'))
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('Gagal menyimpan kategori.'),
      )
    } finally {
      setSaving(false)
    }
  }

  async function remove(category: Category) {
    const confirmed = window.confirm(
      t(
        'Hapus kategori "{name}"? Produk di dalamnya tetap ada tanpa kategori.',
        { name: category.name },
      ),
    )
    if (!confirmed) return
    setError(null)
    setNotice(null)
    try {
      await api.deleteCategory(category.id)
      await reload()
      if (form.id === category.id) setForm(emptyForm)
      setNotice(t('Kategori berhasil dihapus.'))
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t('Gagal menghapus kategori.'),
      )
    }
  }

  const parents = categories.filter((item) => item.parentId === null)
  const rows = parents.flatMap((parent) => [
    parent,
    ...categories.filter((item) => item.parentId === parent.id),
  ])

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          {t('Kategori')}
        </h1>
        <p className="text-muted mt-1 text-sm">
          {t('Kelola kategori dan subkategori etalase Anda.')}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-800"
        >
          {notice}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <form
          onSubmit={handleSubmit}
          className={`h-fit rounded-2xl border bg-card p-5 shadow-2xs transition ${
            form.id
              ? 'border-primary/40 ring-2 ring-primary/15'
              : 'border-line'
          }`}
          noValidate
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">
              {form.id ? t('Ubah kategori') : t('Kategori baru')}
            </h2>
            {form.id && (
              <span className="bg-primary-soft text-primary-ink rounded-full px-2 py-0.5 text-[11px] font-bold">
                {t('Mode edit')}
              </span>
            )}
          </div>

          <label className="mt-4 block text-sm font-semibold" htmlFor="catName">
            {t('Nama kategori')}
          </label>
          <input
            id="catName"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            maxLength={50}
            className="border-line focus:border-primary focus:ring-primary/20 mt-1 min-h-11 w-full rounded-xl border px-3 text-sm outline-none transition focus:ring-2"
          />

          <label
            className="mt-3.5 block text-sm font-semibold"
            htmlFor="catParent"
          >
            {t('Induk (opsional)')}
          </label>
          <select
            id="catParent"
            value={form.parentId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                parentId: event.target.value,
              }))
            }
            className="border-line focus:border-primary focus:ring-primary/20 mt-1 min-h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none transition focus:ring-2"
          >
            <option value="">{t('Tanpa induk (kategori utama)')}</option>
            {parents
              .filter((item) => item.id !== form.id)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>

          <label
            className="mt-3.5 block text-sm font-semibold"
            htmlFor="catOrder"
          >
            {t('Urutan')}
          </label>
          <input
            id="catOrder"
            value={form.sortOrder}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                sortOrder: event.target.value,
              }))
            }
            inputMode="numeric"
            className="border-line focus:border-primary focus:ring-primary/20 mt-1 min-h-11 w-full rounded-xl border px-3 text-sm tabular-nums outline-none transition focus:ring-2"
          />

          <span className="mt-3.5 block text-sm font-semibold">
            {t('Gambar thumbnail (opsional)')}
          </span>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            {imageUrl(form.imageKey) ? (
              <img
                src={imageUrl(form.imageKey)!}
                alt=""
                width={56}
                height={56}
                className="border-line h-14 w-14 rounded-xl border object-cover"
              />
            ) : (
              <div className="bg-page border-line text-muted flex h-14 w-14 items-center justify-center rounded-xl border text-xs">
                —
              </div>
            )}
            <label
              htmlFor="catImage"
              className="border-line inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition hover:bg-page"
            >
              <UploadIcon className="h-3.5 w-3.5" />
              <span>{uploading ? t('Mengunggah…') : t('Pilih gambar')}</span>
            </label>
            {form.imageKey && (
              <button
                type="button"
                onClick={() =>
                  setForm((current) => ({ ...current, imageKey: null }))
                }
                className="border-line min-h-10 rounded-xl border px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                {t('Hapus')}
              </button>
            )}
            <input
              id="catImage"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => handleUpload(event.target.files?.[0])}
            />
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="submit"
              disabled={saving || uploading}
              className="bg-primary min-h-11 flex-1 rounded-xl px-4 text-sm font-bold text-on-primary shadow-xs transition hover:opacity-90 disabled:opacity-60"
            >
              {saving ? t('Menyimpan…') : t('Simpan')}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(emptyForm)}
                className="border-line min-h-11 rounded-xl border px-4 text-sm font-semibold transition hover:bg-page"
              >
                {t('Batal')}
              </button>
            )}
          </div>
        </form>

        <div className="border-line overflow-hidden rounded-2xl border bg-card shadow-2xs">
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-line/50 h-12 animate-pulse rounded-xl"
                />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <p className="font-bold">{t('Belum ada kategori.')}</p>
              <p className="text-muted mt-1 text-sm">
                {t('Buat kategori pertama lewat formulir di samping.')}
              </p>
            </div>
          ) : (
            <ul className="divide-line divide-y">
              {rows.map((category) => (
                <li
                  key={category.id}
                  className={`flex items-center gap-3 px-4 py-3.5 transition ${
                    category.parentId ? 'bg-page/40 pl-9' : 'hover:bg-page/50'
                  } ${form.id === category.id ? 'bg-primary-soft/40' : ''}`}
                >
                  {imageUrl(category.imageKey) ? (
                    <img
                      src={imageUrl(category.imageKey)!}
                      alt=""
                      width={40}
                      height={40}
                      className="border-line h-10 w-10 shrink-0 rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="bg-page text-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold">
                      {category.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {category.parentId && (
                        <span className="border-line bg-card text-muted rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase">
                          Sub
                        </span>
                      )}
                      <p className="truncate font-semibold">{category.name}</p>
                    </div>
                    <p className="text-muted mt-0.5 truncate text-xs tabular-nums">
                      {t('/k/{slug} · {count} produk · urutan {order}', {
                        slug: category.slug,
                        count: category.productCount ?? 0,
                        order: category.sortOrder,
                      })}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <IconButton
                      label={t('Edit')}
                      icon={<PencilIcon />}
                      onClick={() => startEdit(category)}
                    />
                    <IconButton
                      label={t('Hapus')}
                      icon={<TrashIcon />}
                      tone="danger"
                      onClick={() => remove(category)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
