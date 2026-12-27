import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { check, numbers } from './check.mjs'
import { buildFile, LANGUAGES, loadGlossary, localize, shortHash, textHash, waiting } from './lib.mjs'
import { wordsTable } from './words.mjs'

const term = (over = {}) => ({
  term: 'Slot',
  category: 'consensus',
  checked: '2026-12-27',
  definition: 'A slot is 12 seconds long.',
  sections: [{ heading: 'How it works', text: ['A block may be added in each slot. [1]'] }],
  current: { text: 'A shorter slot is proposed.', review_by: '2027-01-26' },
  clip: { talk: 'a-talk', title: 'A talk', speakers: ['Ana'], date: '2024-01-02', video: 'abcdefghijk', at: 10, until: 20, quote: 'One block per slot, every time.' },
  more: [{ kind: 'start', why: 'The basics.', talk: 'b-talk', title: 'B', speakers: ['Bo'], date: '2023-05-06', video: 'abcdefghijk', at: 5 }],
  related: [],
  links: [{ label: 'Topic: Consensus', page: '/topics/protocol/consensus' }],
  sources: [{ title: 'Blocks', publisher: 'ethereum.org', url: 'https://ethereum.org/blocks/' }],
  ...over,
})
const french = (en, over = {}) => ({
  term: 'Créneau (slot)',
  of: textHash(en),
  native: null,
  word: { en: 'Slot stays in brackets.', own: 'On garde slot entre parenthèses.' },
  definition: 'Un créneau dure 12 secondes.',
  sections: [{ heading: 'Comment ça marche', text: ['Un bloc peut être ajouté dans chaque créneau. [1]'] }],
  current: 'Un créneau plus court est proposé.',
  quotes: { 'a-talk': 'Un bloc par créneau, à chaque fois.' },
  more: { 'b-talk': 'Les bases.' },
  links: { '/topics/protocol/consensus': 'Thème : Consensus' },
  ...over,
})
const glossary = (en, fr) => ({
  terms: new Map([['slot', en]]),
  short: [{ term: 'Token', definition: 'A unit.' }],
  translations: Object.fromEntries(LANGUAGES.map(l => [l, { terms: new Map(l === 'fr' && fr ? [['slot', fr]] : []), short: new Map() }])),
})

test('the files in this repository pass every rule', () => {
  assert.deepEqual(check(loadGlossary()), [])
})

test('WORDS.md is up to date (npm run words)', () => {
  assert.equal(fs.readFileSync(new URL('../WORDS.md', import.meta.url), 'utf8'), wordsTable(loadGlossary()))
})

test('a current translation is published with the English clip and sources', () => {
  const en = term()
  const g = glossary(en, french(en))
  assert.deepEqual(check(g), [])
  const [slot] = buildFile(g, 'fr', {}).terms
  assert.equal(slot.outdated, false)
  assert.equal(slot.clip.at, 10)
  assert.equal(slot.clip.translation, 'Un bloc par créneau, à chaque fois.')
  assert.deepEqual(slot.sources, en.sources)
  assert.equal(slot.words.en.definition, en.definition)
  assert.equal(buildFile(g, 'en', {}).terms[0].words.fr.why, 'Slot stays in brackets.')
})

test('when the English changes, the old translation stays, without source numbers, and is listed as waiting', () => {
  const en = term()
  const g = glossary({ ...en, definition: 'A slot is 12 seconds, for now.' }, french(en))
  assert.deepEqual(check(g), [])
  const [slot] = buildFile(g, 'fr', {}).terms
  assert.equal(slot.outdated, true)
  assert.equal(slot.sections[0].text[0], 'Un bloc peut être ajouté dans chaque créneau.')
  assert.ok(waiting(g).some(r => r.language === 'fr' && r.slug === 'slot' && r.reason === 'outdated'))
})

test('a new source or date does not make a translation outdated', () => {
  const en = term()
  assert.equal(textHash({ ...en, checked: '2027-02-01', sources: [] }), textHash(en))
})

test('a clip or statement that the translation does not know is left out, and the rest stays', () => {
  const en = term()
  const fr = french(en)
  const next = localize('slot', { ...en, current: undefined, more: [{ ...en.more[0], talk: 'new-talk' }] }, fr)
  assert.equal(next.current, undefined)
  assert.deepEqual(next.more, [])
})

test('a translation that loses a figure, a source number or a paragraph is refused', () => {
  const en = term()
  const problems = fr => check(glossary(en, french(en, fr))).join('\n')
  assert.match(problems({ definition: 'Un créneau dure 21 secondes.' }), /other figures/)
  assert.match(problems({ sections: [{ heading: 'Comment', text: ['Un bloc peut être ajouté.'] }] }), /other source numbers/)
  assert.match(problems({ current: undefined }), /current is missing/)
  assert.match(problems({ links: {} }), /links\.\/topics\/protocol\/consensus is missing/)
})

test('English rules: sources are cited, and names exist', () => {
  const problems = en => check(glossary(term(en))).join('\n')
  assert.match(problems({ sections: [{ heading: 'How', text: ['No source.'] }] }), /source 1 \(Blocks\) is not cited/)
  assert.match(problems({ definition: 'One — two.' }), /em dash/)
  assert.match(problems({ related: ['epoch'] }), /"epoch" does not exist/)
})

test('figures are compared whatever the digits and separators', () => {
  assert.deepEqual(numbers('3,200 ETH and 0.008'), ['3200', '0008'])
  assert.deepEqual(numbers('3 200 ETH et 0,008 [2]'), ['3200', '0008'])
  assert.deepEqual(numbers('३,२०० और ٣٢'), ['3200', '32'])
})

test('a changed short entry is listed too', () => {
  const g = glossary(term())
  g.translations.fr.short.set('Token', { en: 'Token', of: shortHash({ term: 'Token', definition: 'Old.' }), term: 'Jeton', definition: 'Une unité.' })
  assert.ok(waiting(g).some(r => r.slug === 'short entry: Token' && r.reason === 'outdated'))
  assert.equal(buildFile(g, 'fr', {}).short[0].term, 'Jeton')
})
