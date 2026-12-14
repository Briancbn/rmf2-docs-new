# RMF Industrial Developer Documentation

Documentation site for the **RMF Industrial**.

<https://dev.rmf-industrial.org/latest>

Built with [VitePress](https://vitepress.dev).

## Source Installation

Install `pnpm` (10 and later) and `NodeJS` (22 and later)

```bash
curl -fsSL https://get.pnpm.io/install.sh | sh -
source ~/.bashrc
pnpm env use --global 24
```

Install Git LFS (Large File Storage)

```bash
sudo apt install git-lfs
```

Clone the repo and pull the lfs

```bash
git clone https://github.com/ros-industrial/rmf2-docs.git
git lfs pull
cd rmf2-docs
```

Install dependencies

```bash
pnpm install
```

### Module API Documentation Generation

Install `UV`.

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Install Rust toolschains.

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Install Doxgen

```bash
sudo apt install doxygen graphviz
```

Generate Module API documentation

```bash
pnpm docs:generate-api
```

### Quick Start

Start the live dev server (hot reload) → <http://localhost:5173>

```bash
pnpm docs:dev
```

Open the printed URL in a browser; edits to any `.md` file reload instantly.

### Build & preview the static site

```bash
pnpm docs:build      # outputs static HTML to docs/.vitepress/dist/
pnpm docs:preview    # serve the built site locally to check it
```

`docs:build` fails on broken internal links, so a green build means every cross-page
link resolves.

## Project layout

```
docs/
├── index.md                   # home page (hero + module overview)
├── public/                    # guides
│   ├── <image-name>.png       # assets
│   └── ...
├── guide/                     # guides
│   ├── <page-name>.md         # individual guide pages
│   └── ...
├── services/                  # the running services (hand-written)
│   └── <service>/             # one per service, e.g. res_mapf/
│       └── overview.md
├── modules/                   # the code behind them (generated)
│   └── <module>/              # one per module, e.g. res_mapf/
│       ├── library/           # the repo's own README and docs/, gitignored
│       └── references/        # generated API references, gitignored
│           └── <language>/    # both written by `pnpm docs:generate-api`
└── .vitepress/
    ├── theme/                 # theme config, CSS overrides
    └── config.ts              # nav, sidebar, search
```

The navbar carries two dropdowns, each over its own tree. **Services** are the
hand-written pages for the running services, under `/services/<service>/`. Each is a
section of its own, holding that service's pages — only an `Overview` so far — and all
of them share one sidebar, so a reader can move between services without the navbar. **Modules** are the code behind
them, under `/modules/<module>/`, each with a sidebar holding **Library** and
**API References** — both generated from the module's own repo into the `outDir` that
its entry in `rmf2.repos.json` names, so nothing under `/modules/` is edited here.

The two lists are declared separately in `config.ts`, so a service can be renamed or
re-slugged without touching the module whose code implements it, and the sets need not
stay the same size.

Each manifest entry writes one of the two generated sections:

| Manifest `type`                  | Writes                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `markdown`                       | **Library** — the repo's `README.md` as the section's overview, plus the folder of pages named by `docsDir` (`docs` by default; `rmf2-unreal` uses `Documentation`) |
| `doxygen` / `griffe` / `rustdoc` | **API References** — one tree per language                                                                                                                          |

The `markdown` generator also translates what GitHub renders but VitePress does not:
`> [!NOTE]` and friends become `:::` containers, links to files left behind in the repo
become links to GitHub at the pinned version, referenced images are copied in, and
syntax Vue would execute is escaped. Each image's `width` and `height` attributes are
carried into an inline style, because the theme's own `img` rule would otherwise
override them and blow a sized screenshot up to the full width of the column. It needs
no toolchain — unlike the API generators, the markdown is already the source.

Sections that only earn their place on GitHub can be left out with
`excludeSections`, which takes heading titles and drops each one along with
everything under it, nested subsections included:

```json
{
  "type": "markdown",
  "outDir": "./docs/modules/vda5050_core/library",
  "excludeSections": ["Content", "Contents", "Table of Contents"]
}
```

A hand-written table of contents is the usual case — VitePress builds the page's
outline itself, so keeping one would show the same links twice. Matching ignores case
and backticks but is otherwise exact, so list every spelling a repo uses; a title that
matches nothing is reported rather than passed over, since that means it is still on
the page.

Adding a language means adding it in two places: `outDir` in the manifest, and an entry
under that module's `API References` in `config.ts`, where its `generateSidebar` call
carries the grouping options for that language alone.

## Editing tips

- **Add a page:** create a `.md` file, then add it to the `sidebar` (and `nav` if
  top-level) in `docs/.vitepress/config.ts`.
- **Internal links** use root-absolute paths without the `.md` extension, e.g.
  `[RES MAPF](/services/res_mapf/overview)`.
- **Callouts:** `::: tip` / `::: warning` / `::: danger` blocks are supported.
