# Ethical Tools 4 AI

[![CI](https://github.com/Ricardo-OB/tools4responsibleai/actions/workflows/ci.yml/badge.svg)](https://github.com/Ricardo-OB/tools4responsibleai/actions/workflows/ci.yml)
[![DOI](https://img.shields.io/badge/DOI-10.1007%2Fs10462--024--10740--3-blue)](https://doi.org/10.1007/s10462-024-10740-3)

Interactive typology of **352 tools and resources for developing and assessing responsible AI**, organised by
stage of the AI life cycle and high-level ethical principle. It is the companion website of the research article
_“Applying the ethics of AI: a systematic review of tools for developing and assessing AI-based systems”_,
Artificial Intelligence Review 57, 110 (2024).

- Website: https://ricardo-ob.github.io/tools4responsibleai/
- Article (open access): https://doi.org/10.1007/s10462-024-10740-3

## What the website offers

The site is available in **English** (`/`) and **Spanish** (`/es/`); the language switcher keeps the current page and
selection.

- **Typology diagram.** Rings are the principles (Explicability, Justice, Non-maleficence, Beneficence, Autonomy and,
  at the centre, Governance); sections are the six life-cycle stages. Every dot is a tool for a stage–principle pair;
  its colour is the stage and, on hover, it grows and shows the tool ID. The pointer catches the nearest dot, so small
  dots are easy to reach; on touch screens a tap selects the area instead.
- **Zoom and full screen.** Buttons (and Ctrl + scroll, pinch, or the `+` / `−` keys) zoom into the diagram up to
  400 %; drag to move around. The typology can also fill the screen.
- **How to use it.** Three steps on the home page, followed through a worked example (fairness of a credit-scoring
  model: Justice × Performance evaluation, Fairlearn), with a button that runs it in the diagram.
- **Explorer panel.** Next to the diagram: filters (stage, principle, search by name, author or ID, range of IDs), the
  number of tools per principle and per stage as a starting point, the list of the tools of the selection and the card
  of the selected tool. On narrow screens the panel goes under the diagram and cards open in a bottom sheet.
- **Tool cards** with the task, level of development, stages and their principles, type of resource, language, sector,
  links and authors. Up to four cards can be **pinned** under the diagram to compare them side by side.
- **Reading the typology:** definitions of the principles and stages, and the keys of tasks, sectors and levels.
- **Citation** in APA and BibTeX, ready to copy.
- **Table of all tools** with the columns of Appendix A (essential or all), filters shown as removable chips,
  highlighted search matches, sorting, CSV download and the card of each tool. Below 1100 px every tool is a card.
- Shareable links (`?stage=…&principle=…&tool=12&pinned=45,46`), keyboard navigation, screen-reader support and a
  layout that works from phones to wide screens.

## The data

`csv/final_resources_v2.csv` is Appendix A of the article and the **single source of truth**: the diagram, the table
and the counts are generated from it. Each row is a tool with these columns:

| Column                         | Format                                                                                                                                                    |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ID`                           | Unique positive integer.                                                                                                                                  |
| `Name`, `Article / Other Name` | Free text.                                                                                                                                                |
| `AI Life Cycle Stage`          | Stages separated by `; `.                                                                                                                                 |
| `High Level Principle`         | Principles separated by `; `. **Parallel to the stages**: the n-th principle goes with the n-th stage. `Governance`, which has no stage, goes at the end. |
| `Associated Principles`        | Separated by `; `.                                                                                                                                        |
| `Task`                         | Separated by `; `, or `Does not apply`.                                                                                                                   |
| `Level of Development`         | Number from 1 to 5 (decimal comma allowed, e.g. `4,2`), or `Does not apply`.                                                                              |
| `Sector`, `Tool Type`          | Separated by `; `.                                                                                                                                        |
| `Programming Language`         | Separated by `; `, or `Does not apply`.                                                                                                                   |
| `DOI / URL`                    | One `http(s)` link.                                                                                                                                       |
| `Year`                         | Four digits.                                                                                                                                              |
| `Authors / Owners`             | Free text.                                                                                                                                                |
| `Other Links`                  | Links separated by line breaks.                                                                                                                           |

For example, a tool with `Beneficence; Non-Maleficence; Governance` and
`Business and problem understanding; Planning and design` is drawn three times: Beneficence × Business, Non-maleficence
× Planning, and in the Governance centre.

**Adding a tool** only requires a new row: the dot is placed automatically in its ring and slice. Run `npm test` (or
`npm run build`): every row is validated and mistakes are reported with their row number, e.g. an unknown stage or a
principle list that does not match the stage list.

## Development

Requirements: Node.js 22.12 or newer (`.nvmrc` pins 24).

```bash
npm ci            # install
npm run dev       # development server at http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the production build at http://127.0.0.1:4173
```

Quality checks:

```bash
npm run check     # lint + type-check + unit tests + build
npm run test:e2e  # end-to-end tests (Chromium, Firefox, WebKit and two mobile devices)
npm run format    # format with Prettier
```

The first time, install the browsers for the end-to-end tests with `npx playwright install --with-deps`.

### Translations

The pages are written in English. Every text to translate carries a mark:
`data-i18n="key"` replaces the content of the element and `data-i18n-attr="placeholder:key"` an attribute. The Spanish
texts live in `src/i18n/pages-es.ts`; texts written by the scripts are in `src/i18n/ui.ts`, and the names of stages,
principles, tasks and the other values of the data in `src/data/taxonomy.ts`. `npm test` fails if a mark has no
translation or a translation is not used.

### Project structure

```
csv/                    data source (Appendix A of the article)
index.html              typology explorer, guide, glossary and citation (English source)
all-tools.html          table of all tools
about.html              team, project, article and how to suggest a tool
es/                     Spanish pages, generated at build time from the English ones
public/                 static files copied as-is (404 page, social image, robots.txt, sitemap)
build/                  Vite plugins: CSV → validated data module, partials and translated pages
src/data/               CSV parser, taxonomy (stages, principles, tasks… in both languages) and validation
src/i18n/               page language, texts of the scripts and Spanish texts of the pages
src/diagram/            geometry, automatic dot layout and SVG rendering
src/state/              search, filters and URL state
src/ui/, src/pages/     interface components and page scripts
src/styles/             CSS (tokens and shared components, layout, pages)
src/partials/           header and footer shared by every page
tests/unit/             Vitest: parser, dataset invariants, layout, filters
tests/e2e/              Playwright: user flows, accessibility (axe) and regressions
```

The site is static and has no runtime dependencies; it is built with [Vite](https://vite.dev) and TypeScript.

## Deployment

The repository has two branches:

- **`main`:** the development branch. A push runs the CI workflow and publishes nothing.
- **`gh-pages`:** the release branch, with the same source code. A push runs `.github/workflows/deploy.yml`: the CI
  checks and, when they pass, the build and its publication to GitHub Pages.

To publish what is in `main`, run `npm run deploy` with no uncommitted changes: it merges `main` into `gh-pages` and
pushes it. Merging a pull request from `main` into `gh-pages` does the same.

## Contributing

To suggest a new tool:

1. Gather its general data: name, creators, sector that created it (public, NGO, academic or private), a short
   description, year of creation and the relevant links.
2. Classify it: ML tasks (regression, classification, computer vision, NLP…), the stages of the AI life cycle where it
   can be used and the high-level ethical principles it helps to ensure, with any associated principles.
3. Send it to ricardo.ortegab@autonoma.edu.co. The research group reviews each proposal and assigns its level of
   development and type of resource.

Bug reports and improvements to the website are welcome as issues or pull requests.

## Citation

If the typology or the data are useful to you, please cite the article:

> Ortega-Bolaños, R., Bernal-Salcedo, J., Germán Ortiz, M., Galeano Sarmiento, J., Ruz, G. A., & Tabares-Soto, R.
> (2024). Applying the ethics of AI: A systematic review of tools for developing and assessing AI-based systems.
> _Artificial Intelligence Review, 57_(5), Article 110. https://doi.org/10.1007/s10462-024-10740-3

```bibtex
@article{OrtegaBolanos2024,
  author  = {Ortega-Bola{\~n}os, Ricardo and Bernal-Salcedo, Joshua and
             Germ{\'a}n Ortiz, Mariana and Galeano Sarmiento, Julian and
             Ruz, Gonzalo A. and Tabares-Soto, Reinel},
  title   = {Applying the ethics of {AI}: a systematic review of tools for
             developing and assessing {AI}-based systems},
  journal = {Artificial Intelligence Review},
  year    = {2024},
  volume  = {57},
  number  = {5},
  pages   = {110},
  doi     = {10.1007/s10462-024-10740-3},
  url     = {https://doi.org/10.1007/s10462-024-10740-3}
}
```

## Credits

The icons of the tool cards come from the original website: [Font Awesome Free](https://fontawesome.com/license/free)
(CC BY 4.0) and [Bootstrap Icons](https://icons.getbootstrap.com) (MIT), among others. The title animation is inspired by
[Rachel Smith](https://codepen.io/rachsmith).
