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
├── <module>/                  # one per module, e.g. res_mapf/
│   ├── services/              # the running service (hand-written)
│   ├── library/               # the repo's own README and docs/, gitignored
│   └── references/            # generated API references, gitignored
│       └── <language>/        # both written by `pnpm docs:generate-api`
└── .vitepress/
    ├── theme/                 # theme config, CSS overrides
    └── config.ts              # nav, sidebar, search
```

Every module is a top-level nav entry whose sidebar holds **Services**, **Library** and
**API References**. Only **Services** is written by hand here; the other two come from
the module's own repo, generated into the `outDir` each entry in `rmf2.repos.json`
names, so a module keeps all of its documentation in one place:

| Manifest `type`                  | Writes                                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `markdown`                       | **Library** — the repo's `README.md` as the section's overview, plus the folder of pages named by `docsDir` (`docs` by default; `rmf2-unreal` uses `Documentation`) |
| `doxygen` / `griffe` / `rustdoc` | **API References** — one tree per language                                                                                                                          |

The `markdown` generator also translates what GitHub renders but VitePress does not:
`> [!NOTE]` and friends become `:::` containers, links to files left behind in the repo
become links to GitHub at the pinned version, referenced images are copied in, and
syntax Vue would execute is escaped. It needs no toolchain — unlike the API generators,
the markdown is already the source.

Sections that only earn their place on GitHub can be left out with
`excludeSections`, which takes heading titles and drops each one along with
everything under it, nested subsections included:

```json
{
  "type": "markdown",
  "outDir": "./docs/vda5050_core/library",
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
  `[RES MAPF](/res_mapf/services/overview)`.
- **Callouts:** `::: tip` / `::: warning` / `::: danger` blocks are supported.
