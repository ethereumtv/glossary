# How to help

You do not need to know Git. [Open an issue](https://github.com/ethereumtv/glossary/issues/new/choose) and say it in your own words, in any of the six languages.

## Suggest a better word

A word wins when people who work on Ethereum in that language already say it, and a newcomer can understand it. A link to real use counts for more than a dictionary. If the language is your native one, say so: our translations were made with AI, and your view carries more weight than ours.

If there is something to say about why we chose a word, the `word` field of the translation says it, in English and in that language. Some words were settled earlier, for our translated guides:

- **Spanish, shielded pool.** ethereum.org has "fondo blindado". Spanish coverage says "pool blindado".
- **French, gas limit.** ETHGlossary has "limite de gaz". We keep "gas", the unit's name, so that it is not read as the everyday word.
- **Spanish, stablecoin.** ETHGlossary has "moneda estable". We use "stablecoin".
- **Hindi.** ethereum.org often uses formal words such as "सत्यापक". We use the English loanwords that people in the field say.
- **Arabic, data availability.** ethereum.org has "توفر البيانات". "توافر البيانات" is the topic's name on our site and means the same.
- **Nullifier, frame transaction, sparse blobpool.** We found no published glossary that translates them. The words are ours.

## Check a translation as a native speaker

Read a page on the site, or its file in `translations/<language>/`. Correct what is wrong, and put your name or handle in `native`, with the date: `native: Ana Souza, 2027-01-15`. The page then says that you checked it. Leave it as `null` if you only fixed a word.

## Change a page

Edit the file on GitHub with the pencil button, and it opens a pull request for you.

- **Facts need a source.** Each paragraph that states a fact ends with `[1]`, `[2]`..., the position of its source in the `sources` list. Prefer the specification, the proposal or the project's own documentation over news.
- **Write for someone new.** Plain words, short sentences, one idea per sentence. The definition must make sense on its own, in at most 260 characters.
- **Say how sure it is.** "Proposed", "planned", "usually" and "about" matter. Put anything that will soon be out of date in `current`, with a `review_by` date, after which the site stops showing it.
- **No prices, no advice to buy or sell, no em dashes.**

If you change the English of a term, you do not have to change the translations. They stay on the site until a translator updates them.

## Add a term

Open an issue first, so that nobody writes it twice. A term gets a page when people look for it and it takes more than two sentences to explain. If a [topic guide](https://github.com/ethereumtv/guides) or an [EIP page](https://ethereumtv.co/eips) already explains it, it goes in `short-entries.yaml` with a link.

## Check your files

With [Node.js](https://nodejs.org) 20 or later:

```
npm ci
npm run validate       # checks every file and says what is wrong
npm run words          # updates WORDS.md after you change a term's name
npm run translations   # lists what waits for a translator
npm test
```

After you update a translation, run `npm run translations -- --stamp fr finality` with your language and term. It records which version of the English you translated.
