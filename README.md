# Ethereum TV glossary

What the words of Ethereum mean, in plain language and in six languages: English, French, Spanish, Brazilian Portuguese, Hindi and Arabic. Read it at [ethereumtv.co/glossary](https://ethereumtv.co/glossary).

Each of the 50 main terms has a short definition, a clear explanation, a moment in a recorded talk where someone explains it, and the sources behind every fact. Sixteen more terms have a definition only.

- [Every term in six languages](WORDS.md)
- [How to suggest a better word, report a mistake or add a term](CONTRIBUTING.md)

## What has been checked

- **The English** was written from the sources each page lists, then checked against them by separate reviewers, and the corrections were checked again. Writer and reviewers were AI models. `checked` in each file is the date.
- **The translations** were made by an AI model and corrected by a second one. No native speaker has checked them yet. When someone does, their name goes in the `native` field, and the page says so.
- **The clips** were placed using the talks' captions and transcripts. A few start times are estimates.

A mistake is always possible. [Tell us](https://github.com/ethereumtv/glossary/issues/new/choose) and we will fix it.

## What is where

| | |
| --- | --- |
| `terms/<name>.yaml` | One term in English, with its clip, links and sources |
| `translations/<language>/<name>.yaml` | The same term's words in another language |
| `short-entries.yaml` | Terms with a definition only |
| `translations/short-entries.<language>.yaml` | Their translations |
| `WORDS.md` | A table of all the terms, made from the files above |

When the English of a term changes, its translations stay on the site as they are, and [an issue](https://github.com/ethereumtv/glossary/issues) lists what waits for a translator.

## Use it in your own project

Every change on `main` that passes the checks is published on the `published` branch, as one JSON file per language: [`glossary.json`](https://raw.githubusercontent.com/ethereumtv/glossary/published/glossary.json) in English, then `glossary.fr.json`, `glossary.es.json`, `glossary.pt-BR.json`, `glossary.hi.json` and `glossary.ar.json`.

The text is under [CC BY-SA 4.0](LICENSE). You may copy and change it, also in commercial work, if you credit Ethereum TV with a link and share your version under the same licence. Quotes from talks belong to their speakers.

## Other glossaries

- [ethereum.org's glossary](https://ethereum.org/glossary/), short definitions in many languages.
- [ETHGlossary](https://glossary.ethereum.org), from the Ethereum Foundation: over 500 translated terms in 24 languages. Its `source` field says how each translation was made.
