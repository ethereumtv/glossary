// Loads the glossary and joins each translation with its English term.
//
// English is the source. terms/<slug>.yaml holds the text and everything that is the same in every
// language: the clip, the sources and the links. translations/<language>/<slug>.yaml holds only
// words. Its `of` field is a fingerprint of the English text it was made from: when the English
// changes, the fingerprints differ, the translation stays on the site, and it is listed as waiting.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as yaml from 'js-yaml'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
/** The site's language codes. */
export const LANGUAGES = ['fr', 'es', 'pt-BR', 'hi', 'ar']
export const CATEGORIES = ['consensus', 'scaling', 'transactions', 'cryptography', 'privacy', 'wallets', 'defi', 'security', 'governance', 'infrastructure']

const read = file => yaml.load(fs.readFileSync(file, 'utf8'))
const yamlFiles = dir => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.yaml')).sort() : [])

/** { terms: Map slug → doc, short: [entry], translations: { fr: { terms: Map, short: Map term → words } } } */
export function loadGlossary(dir = root) {
  const load = sub => new Map(yamlFiles(path.join(dir, sub)).map(f => [f.replace(/\.yaml$/, ''), read(path.join(dir, sub, f))]))
  const translations = {}
  for (const language of LANGUAGES) {
    const shortFile = path.join(dir, 'translations', `short-entries.${language}.yaml`)
    translations[language] = {
      terms: load(`translations/${language}`),
      short: new Map((fs.existsSync(shortFile) ? read(shortFile) : []).map(e => [e.en, e])),
    }
  }
  return { terms: load('terms'), short: read(path.join(dir, 'short-entries.yaml')), translations }
}

const fingerprint = value => createHash('sha256').update(JSON.stringify(value).normalize('NFC')).digest('hex').slice(0, 12)

/** Fingerprint of the words a translator sees. Sources, dates and links can change without one. */
export function textHash(term) {
  return fingerprint([
    term.term,
    term.definition,
    term.note ?? null,
    term.sections.map(s => [s.heading, s.text]),
    term.current?.text ?? null,
    term.clip.quote ?? null,
    term.clip.quote_note ?? null,
    (term.more ?? []).map(m => m.why),
    (term.links ?? []).map(l => l.label),
  ])
}
export const shortHash = entry => fingerprint([entry.term, entry.definition])

const withoutMarks = text => text.replace(/\s*(?:\[\d+\])+/g, '')

/**
 * A term in one language, or null when it has no translation. The clip, sources and links are always
 * the English term's own. An outdated translation keeps its text but drops its source numbers, which
 * may no longer point at the right source.
 */
export function localize(slug, term, translation) {
  if (!translation) return null
  const outdated = translation.of !== textHash(term)
  const text = t => (outdated ? withoutMarks(t) : t)
  const { note, current, sections, ...shared } = term
  return {
    slug,
    ...shared,
    term: translation.term,
    also: translation.also ?? [],
    definition: translation.definition,
    ...(translation.note ? { note: text(translation.note) } : {}),
    sections: translation.sections.map(s => ({
      heading: s.heading,
      text: s.text.map(text),
      ...(s.figure ? { figure: s.figure } : {}),
    })),
    ...(current && translation.current ? { current: { ...current, text: text(translation.current) } } : {}),
    clip: { ...term.clip, translation: translation.quotes?.[term.clip.talk], quote_note: translation.quote_note },
    more: (term.more ?? []).flatMap(m => (translation.more?.[m.talk] ? [{ ...m, why: translation.more[m.talk] }] : [])),
    links: (term.links ?? []).flatMap(l => (translation.links?.[l.page] ? [{ ...l, label: translation.links[l.page] }] : [])),
    word: translation.word?.own,
    native: translation.native ?? null,
    outdated,
  }
}

/** The file the site reads for one language ('en' or one of LANGUAGES). */
export function buildFile(glossary, language, source) {
  const { terms, short, translations } = glossary
  const own = translations[language]
  const list = []
  for (const [slug, term] of terms) {
    const doc = language === 'en' ? { slug, ...term } : localize(slug, term, own.terms.get(slug))
    if (!doc) continue
    const words = {}
    for (const other of ['en', ...LANGUAGES]) {
      if (other === language) continue
      const t = other === 'en' ? term : translations[other].terms.get(slug)
      if (!t) continue
      words[other] = {
        term: t.term,
        definition: t.definition,
        ...(language === 'en' && t.word?.en ? { why: t.word.en } : {}),
        ...(other === 'en' ? {} : { native: t.native ?? null }),
      }
    }
    list.push({ ...doc, words })
  }
  return {
    language,
    source,
    terms: list,
    short: short.flatMap(entry => {
      const t = language === 'en' ? entry : own.short.get(entry.term)
      return t ? [{ term: t.term, definition: t.definition, ...(entry.page ? { page: entry.page } : {}) }] : []
    }),
  }
}

/** What waits for a translator: [{ language, slug, reason: 'missing' | 'outdated' }]. */
export function waiting({ terms, short, translations }) {
  const rows = []
  for (const language of LANGUAGES) {
    const own = translations[language]
    for (const [slug, term] of terms) {
      const t = own.terms.get(slug)
      if (!t) rows.push({ language, slug, reason: 'missing' })
      else if (t.of !== textHash(term)) rows.push({ language, slug, reason: 'outdated' })
    }
    for (const entry of short) {
      const t = own.short.get(entry.term)
      if (!t) rows.push({ language, slug: `short entry: ${entry.term}`, reason: 'missing' })
      else if (t.of !== shortHash(entry)) rows.push({ language, slug: `short entry: ${entry.term}`, reason: 'outdated' })
    }
  }
  return rows
}
