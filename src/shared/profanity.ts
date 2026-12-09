/**
 * Filter kata terlarang sederhana untuk pesan dukungan/donasi publik.
 */
export function parseWordList(raw: string): string[] {
  return raw
    .split(/[,\n]+/)
    .map((word) => word.trim().toLowerCase())
    .filter((word) => word.length >= 2)
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function maskProfanity(message: string, rawWordList: string): string {
  const words = parseWordList(rawWordList)
  if (!message || words.length === 0) return message
  let result = message
  for (const word of words) {
    const pattern = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'gi')
    result = result.replace(pattern, (match) => '*'.repeat(Math.max(3, match.length)))
  }
  return result
}
