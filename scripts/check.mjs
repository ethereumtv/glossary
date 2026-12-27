// The rules every file must pass. Returns the problems as plain sentences.
import { z } from 'zod'
import { CATEGORIES, LANGUAGES, shortHash, textHash } from './lib.mjs'

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date like 2026-12-27')
const line = z.string().trim().min(1)
const seconds = z.number().int().min(0)
const page = z.string().regex(/^\/(topics|eips|upgrades)(\/[a-z0-9-]+)*$/, 'must be a page on ethereumtv.co, such as /topics/protocol/consensus')
const video = {
  talk: z.string().regex(/^[a-z0-9-]+$/),
  title: line,
  speakers: z.array(line),
  event: line.optional(),
  date: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, 'must be a date like 2026-12-27, or 2026-12 when the day is unknown'),
  video: z.string().regex(/^[\w-]{11}$/, 'must be a YouTube video id'),
  at: seconds,
}
export const termSchema = z.strictObject({
  term: line,
  category: z.enum(CATEGORIES),
  checked: day,
  also: z.array(line).optional(),
  definition: line,
  note: line.optional(),
  sections: z.array(z.strictObject({ heading: line, text: z.array(line).min(1), figure: z.enum(['finality-epochs']).optional() })).min(1),
  current: z.strictObject({ text: line, review_by: day }).optional(),
  clip: z.strictObject({ ...video, until: seconds.optional(), quote: line.optional(), quote_note: line.optional() }),
  more: z.array(z.strictObject({ kind: z.enum(['start', 'deeper', 'recent']), why: line, ...video })).optional(),
  related: z.array(line),
  links: z.array(z.strictObject({ label: line, page })).optional(),
  sources: z.array(z.strictObject({ title: line, publisher: line, url: z.url({ protocol: /^https$/ }) })).min(1),
})
const shortSchema = z.array(z.strictObject({ term: line, definition: line, page: page.optional() }))
const fingerprint = z.string().regex(/^[0-9a-f]{12}$/, 'must be the fingerprint that `npm run translations -- --stamp` writes')
export const translationSchema = z.strictObject({
  term: line,
  of: fingerprint,
  native: line.nullable(),
  word: z.strictObject({ en: line, own: line }).optional(),
  also: z.array(line).optional(),
  definition: line,
  note: line.optional(),
  sections: z.array(z.strictObject({ heading: line, text: z.array(line).min(1), figure: z.string().optional() })).min(1),
  current: line.optional(),
  quotes: z.record(z.string(), line).optional(),
  quote_note: line.optional(),
  more: z.record(z.string(), line).optional(),
  links: z.record(z.string(), line).optional(),
})
const shortTranslationSchema = z.array(z.strictObject({ en: line, of: fingerprint, term: line, definition: line }))

const marks = text => [...text.matchAll(/\[(\d+)\]/g)].map(m => Number(m[1]))
const digits = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9 }
const arabic = '٠١٢٣٤٥٦٧٨٩'
/** Numbers in a text, whatever the separators and digits a language uses, without source marks. */
export const numbers = text =>
  text
    .replace(/\[\d+\]/g, '')
    .replace(/[०-९]/g, d => digits[d])
    .replace(/[٠-٩]/g, d => arabic.indexOf(d))
    .replace(/(?<=\d)[.,\s\u00a0\u202f٬٫](?=\d)/g, '')
    .match(/\d+/g) ?? []
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())

function shape(schema, value, file, problems) {
  const result = schema.safeParse(value)
  if (result.success) return true
  for (const issue of result.error.issues) problems.push(`${file}: ${issue.path.join('.') || 'file'}: ${issue.message}`)
  return false
}

export function check({ terms, short, translations }) {
  const problems = []
  for (const [slug, term] of terms) {
    const file = `terms/${slug}.yaml`
    const say = text => problems.push(`${file}: ${text}`)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) say('the file name must be lowercase words joined by hyphens')
    if (!shape(termSchema, term, file, problems)) continue
    const text = [term.definition, term.note ?? '', ...term.sections.flatMap(s => [s.heading, ...s.text]), term.current?.text ?? '']
    const cited = new Set(text.flatMap(marks))
    for (const n of cited) if (n < 1 || n > term.sources.length) say(`[${n}] has no source`)
    term.sources.forEach((s, i) => { if (!cited.has(i + 1)) say(`source ${i + 1} (${s.title}) is not cited in the text`) })
    if (marks(term.definition).length) say('the definition must not carry source numbers, because it is also shown on its own')
    if (text.join(' ').includes('—')) say('uses an em dash; use a comma or two sentences')
    if (term.definition.length > 260) say(`the definition has ${term.definition.length} characters; keep it under 260`)
    for (const r of term.related) if (!terms.has(r)) say(`related term "${r}" does not exist`)
    if (term.related.includes(slug)) say('lists itself as a related term')
    if (term.clip.until !== undefined && term.clip.until <= term.clip.at) say('the clip ends before it starts')
  }
  if (shape(shortSchema, short, 'short-entries.yaml', problems)) {
    const names = new Set([...terms.values()].map(t => t.term?.toLowerCase()))
    for (const e of short) {
      const name = e.term.toLowerCase()
      if (names.has(name)) problems.push(`short-entries.yaml: ${e.term} is listed twice, or already has a page`)
      names.add(name)
    }
  }
  for (const language of LANGUAGES) {
    const own = translations[language]
    for (const [slug, t] of own.terms) {
      const file = `translations/${language}/${slug}.yaml`
      const term = terms.get(slug)
      if (!term) { problems.push(`${file}: there is no English term ${slug}`); continue }
      if (!shape(translationSchema, t, file, problems)) continue
      // An outdated translation is allowed to differ from the English until someone updates it.
      if (t.of === textHash(term)) mirror(term, t, file, problems)
    }
    if (!shape(shortTranslationSchema, [...own.short.values()], `translations/short-entries.${language}.yaml`, problems)) continue
    for (const e of own.short.values()) {
      const entry = short.find(s => s.term === e.en)
      if (!entry) problems.push(`translations/short-entries.${language}.yaml: there is no English entry ${e.en}`)
    }
  }
  return problems
}

/** A current translation has the same parts, source numbers and figures as the English. */
function mirror(term, t, file, problems) {
  const say = text => problems.push(`${file}: ${text}`)
  const pair = (where, en, text) => {
    if (Boolean(en) !== Boolean(text)) return say(`${where} is ${en ? 'missing' : 'not in the English'}`)
    if (!en) return
    if (en === text && en.split(' ').length > 3) say(`${where} is still in English`)
    if (!same(marks(en), marks(text))) say(`${where} has other source numbers than the English`)
    if (!same(numbers(en), numbers(text))) say(`${where} has other figures than the English (${numbers(en).join(', ')} against ${numbers(text).join(', ')})`)
  }
  pair('definition', term.definition, t.definition)
  pair('note', term.note, t.note)
  pair('current', term.current?.text, t.current)
  if (t.sections.length !== term.sections.length) say(`has ${t.sections.length} sections, the English has ${term.sections.length}`)
  else term.sections.forEach((s, i) => {
    pair(`heading ${i + 1}`, s.heading, t.sections[i].heading)
    if (s.figure !== t.sections[i].figure) say(`section ${i + 1} needs figure: ${s.figure}`)
    if (s.text.length !== t.sections[i].text.length) say(`section ${i + 1} has a different number of paragraphs`)
    else s.text.forEach((p, n) => pair(`section ${i + 1}, paragraph ${n + 1}`, p, t.sections[i].text[n]))
  })
  const keyed = (where, en, own = {}) => {
    for (const [key, text] of en) pair(`${where}.${key}`, text, own[key])
    for (const key of Object.keys(own)) if (!en.some(([k]) => k === key)) say(`${where}.${key} is not in the English`)
  }
  keyed('quotes', term.clip.quote ? [[term.clip.talk, term.clip.quote]] : [], t.quotes)
  pair('quote_note', term.clip.quote_note, t.quote_note)
  keyed('more', (term.more ?? []).map(m => [m.talk, m.why]), t.more)
  keyed('links', (term.links ?? []).map(l => [l.page, l.label]), t.links)
}
