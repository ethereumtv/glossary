// Checks every file. Run it before you open a pull request: npm run validate
import { check } from './check.mjs'
import { LANGUAGES, loadGlossary, waiting } from './lib.mjs'

const glossary = loadGlossary()
const problems = check(glossary)
for (const p of problems) console.error(p)
const rows = waiting(glossary)
for (const language of LANGUAGES) {
  const n = rows.filter(r => r.language === language).length
  if (n) console.log(`${language}: ${n} waiting for a translator`)
}
console.log(`${glossary.terms.size} terms, ${glossary.short.length} short entries, ${problems.length} problem(s)`)
process.exit(problems.length ? 1 : 0)
