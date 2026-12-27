// Helps translators.
//
//   npm run translations                      lists what waits for a translation, as Markdown
//   npm run translations -- --stamp fr        marks every French file as made from today's English
//   npm run translations -- --stamp fr slot   the same for one term
//
// Stamp a file only after you have brought its text in line with the English.
import fs from 'node:fs'
import path from 'node:path'
import { LANGUAGES, loadGlossary, root, shortHash, textHash, waiting } from './lib.mjs'

const [command, language, slug] = process.argv.slice(2)
const glossary = loadGlossary()

if (command === '--stamp') {
  if (!LANGUAGES.includes(language)) {
    console.error(`Give a language: ${LANGUAGES.join(', ')}`)
    process.exit(1)
  }
  let count = 0
  for (const [name, term] of glossary.terms) {
    const file = path.join(root, 'translations', language, `${name}.yaml`)
    if ((slug && slug !== name) || !fs.existsSync(file)) continue
    const text = fs.readFileSync(file, 'utf8')
    const line = `of: '${textHash(term)}'`
    fs.writeFileSync(file, /^of:.*$/m.test(text) ? text.replace(/^of:.*$/m, line) : text.replace(/^(term:.*)$/m, `$1\n${line}`))
    count++
  }
  const short = path.join(root, 'translations', `short-entries.${language}.yaml`)
  if (!slug && fs.existsSync(short)) {
    let text = fs.readFileSync(short, 'utf8')
    for (const entry of glossary.short) {
      const name = entry.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      text = text.replace(new RegExp(`^(- en: ['"]?${name}['"]?)\\n(  of:.*\\n)?`, 'm'), `$1\n  of: '${shortHash(entry)}'\n`)
    }
    fs.writeFileSync(short, text)
  }
  console.log(`${count} file(s) stamped`)
} else {
  const rows = waiting(glossary)
  for (const l of LANGUAGES) {
    const own = rows.filter(r => r.language === l)
    if (!own.length) continue
    console.log(`### ${l}\n`)
    for (const r of own) console.log(`- ${r.slug} (${r.reason === 'missing' ? 'not translated yet' : 'the English has changed'})`)
    console.log()
  }
}
