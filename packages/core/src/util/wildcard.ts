export * as Wildcard from "./wildcard.js"

/** Windows matches without case by default; `ignoreCase` overrides that per call (e.g. macOS file rules, or Linux sandboxes on Windows). */
export function match(input: string, pattern: string, ignoreCase = process.platform === "win32") {
  if (pattern === "*") return true
  const text = normalize(input, ignoreCase)
  const pat = normalize(pattern, ignoreCase)
  // A trailing " *" also matches the bare prefix without trailing arguments, matching `( .*)?`.
  if (pat.endsWith(" *")) return matchGlob(text, pat.slice(0, -2)) || matchGlob(text, pat)
  return matchGlob(text, pat)
}

function normalize(value: string, ignoreCase: boolean) {
  const slashed = value.includes("\\") ? value.replaceAll("\\", "/") : value
  return ignoreCase ? slashed.toLowerCase() : slashed
}

// Two-pointer wildcard match over UTF-16 code units (`*` = any run including newlines, `?` = any single unit).
// Runs in O(N * M) worst case with no regex compilation or exponential backtracking.
function matchGlob(text: string, pattern: string) {
  let ti = 0
  let pi = 0
  let star = -1
  let retry = 0
  while (ti < text.length) {
    if (pi < pattern.length) {
      const pc = pattern.charCodeAt(pi)
      if (pc === 42) {
        star = pi++
        retry = ti
        continue
      }
      if (pc === 63 || pc === text.charCodeAt(ti)) {
        pi++
        ti++
        continue
      }
    }
    if (star === -1) return false
    pi = star + 1
    ti = ++retry
  }
  while (pi < pattern.length && pattern.charCodeAt(pi) === 42) pi++
  return pi === pattern.length
}
