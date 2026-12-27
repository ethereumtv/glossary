// Writes the files the site reads: glossary.json in English and glossary.<language>.json.
//
// Usage: COMMIT=<sha> node scripts/publish.mjs <folder>
import fs from 'node:fs'
import path from 'node:path'
import { check } from './check.mjs'
import { buildFile, LANGUAGES, loadGlossary } from './lib.mjs'

const folder = process.argv[2]
const { COMMIT } = process.env
if (!folder || !/^[0-9a-f]{40}$/.test(COMMIT ?? '')) {
  console.error('Usage: COMMIT=<sha> node scripts/publish.mjs <folder>')
  process.exit(1)
}
const glossary = loadGlossary()
const problems = check(glossary)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
fs.mkdirSync(folder, { recursive: true })
for (const language of ['en', ...LANGUAGES]) {
  const data = buildFile(glossary, language, { repo: 'ethereumtv/glossary', commit: COMMIT })
  const name = language === 'en' ? 'glossary.json' : `glossary.${language}.json`
  fs.writeFileSync(path.join(folder, name), JSON.stringify(data) + '\n')
  console.log(`${name}: ${data.terms.length} terms, ${data.short.length} short entries`)
}
