import { dirname, join, posix, relative, sep } from 'node:path'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import type { ApiDocsGenerator, GenerateContext } from '../../types'
import {
  convertAlerts,
  dropSections,
  ensureTitle,
  escapeVueSyntax,
  inlineSizes,
  rewriteLinks,
  type LinkTarget,
} from './rewrite'

// Same frontmatter as the generated API pages: surface H2/H3 in the right-hand
// "On this page" outline.
const FRONTMATTER = '---\noutline: [2, 3]\n---\n'

// Files worth copying into the site when a page links to one. Anything else
// that lives in the repo — a source file, a Cargo.toml, a whole directory — is
// linked back to GitHub instead, where it can actually be read.
const ASSET = /\.(?:png|jpe?g|gif|svg|webp|avif|ico|mp4|webm|pdf)$/i

// markdown-specific fields on a docs entry.
interface MarkdownConfig {
  // The page to use as the section's landing page, relative to the repo root.
  // Written out as `index.md`. Defaults to the repo's README.
  readme?: string
  // Directory of further pages, relative to the repo root. Its `.md` files are
  // copied in, keeping the layout they have inside it. Defaults to `docs`.
  docsDir?: string
  // Headings whose section is left out of every page of this entry — the
  // heading and everything under it. For the parts of a README that only earn
  // their place on GitHub: a hand-written "Table of Contents" duplicates the
  // outline VitePress builds itself. Matched on the heading as it reads, case
  // ignored, so each spelling a repo uses needs its own entry.
  excludeSections?: string[]
}

/** Every `.md` file under `dir`, as paths relative to the repo root. */
function markdownFiles(repoDir: string, dir: string): string[] {
  const root = join(repoDir, dir)
  if (!existsSync(root)) return []

  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) =>
      // `parentPath` is absolute; the repo-relative path is what links use.
      posix.join(
        ...relative(repoDir, join(entry.parentPath, entry.name)).split(sep)
      )
    )
    .sort()
}

/**
 * Hand-written markdown generator: takes a repo's README as the landing page of
 * a docs section and the rest of its `docs/` folder as the pages underneath,
 * then fixes up what GitHub renders but VitePress does not — alert blockquotes,
 * Vue-executable syntax, and links that pointed at files back in the repo.
 *
 * Unlike the API generators there is no tool to drive: the markdown is the
 * source, so this only ever reads, rewrites and copies.
 */
export const markdownGenerator: ApiDocsGenerator = {
  type: 'markdown',

  async generate({
    name,
    repoDir,
    outDir,
    sourceUrl,
    config,
  }: GenerateContext): Promise<void> {
    const doc = config as unknown as MarkdownConfig
    const readme = doc.readme ?? 'README.md'
    const docsDir = doc.docsDir ?? 'docs'
    const excluded = doc.excludeSections ?? []

    if (!existsSync(join(repoDir, readme))) {
      throw new Error(`${name}: no "${readme}" in the repo to use as overview`)
    }

    // A directory listing is a `tree` URL on GitHub, not a `blob` one.
    const treeUrl = sourceUrl.replace(/\/blob\/([^/]+)$/, '/tree/$1')

    // The README lands on `index.md` so it is the section's landing page, and
    // so the sidebar built from this directory leaves it out (it is listed
    // once, as "Overview"). The `docs/` tree keeps its own layout below that.
    const pages = new Map<string, string>([[readme, 'index.md']])
    for (const page of markdownFiles(repoDir, docsDir)) {
      pages.set(page, page.slice(`${docsDir}/`.length))
    }

    mkdirSync(outDir, { recursive: true })

    // Drop pages from a previous run, so one deleted upstream goes away here
    // too. Copied assets are left to be overwritten: they are the only other
    // thing in this directory, and a stale image is harmless next to a missing
    // one.
    for (const entry of readdirSync(outDir, { recursive: true })) {
      const file = join(outDir, entry as string)
      if (entry.toString().endsWith('.md') && statSync(file).isFile()) {
        rmSync(file)
      }
    }

    console.log(`\n⚙ markdown: ${name} -> ${outDir}`)

    // Assets are discovered while rewriting (a link to one is the only reason
    // to copy it) and copied once every page has been read.
    const assets = new Map<string, string>()
    const offsite: string[] = []
    const sectionsDropped = new Set<string>()
    let sections = 0

    for (const [pagePath, outputPath] of pages) {
      const source = readFileSync(join(repoDir, pagePath), 'utf8')

      const resolveLink = (repoPath: string, image: boolean): LinkTarget => {
        const page = pages.get(repoPath)
        if (page) return { kind: 'output', path: page }

        const full = join(repoDir, ...repoPath.split('/'))
        const stat = existsSync(full) ? statSync(full) : undefined

        // An image, or a file an image-like link points at, travels with the
        // page. Everything inside `docsDir` keeps its path relative to that,
        // like the pages do, so `docs/media/x.png` stays `./media/x.png`.
        if (stat?.isFile() && (image || ASSET.test(repoPath))) {
          const asset = repoPath.startsWith(`${docsDir}/`)
            ? repoPath.slice(`${docsDir}/`.length)
            : repoPath
          assets.set(repoPath, asset)
          return { kind: 'output', path: asset }
        }

        // Left in the repo: point at GitHub, which is where it can be read.
        // A target that is not there at all is reported — it was already
        // broken upstream, and a GitHub URL at least cannot break the build.
        if (!stat) offsite.push(`${pagePath} -> ${repoPath}`)
        const base = stat?.isDirectory() ? treeUrl : sourceUrl
        return { kind: 'url', href: `${base}/${repoPath}` }
      }

      const { content: kept, dropped } = dropSections(source, excluded)
      sections += dropped.length
      dropped.forEach((title) => sectionsDropped.add(title))

      const filename = posix.basename(outputPath)
      let content = convertAlerts(kept)
      content = rewriteLinks(content, pagePath, outputPath, resolveLink)
      content = inlineSizes(content)
      content = escapeVueSyntax(content)
      content = ensureTitle(content, filename)

      const file = join(outDir, ...outputPath.split('/'))
      mkdirSync(dirname(file), { recursive: true })
      // A page that brings its own frontmatter keeps it; ours would be a
      // second block and break the first.
      writeFileSync(
        file,
        content.startsWith('---\n') ? content : `${FRONTMATTER}\n${content}`
      )
    }

    for (const [repoPath, asset] of assets) {
      const file = join(outDir, ...asset.split('/'))
      mkdirSync(dirname(file), { recursive: true })
      copyFileSync(join(repoDir, ...repoPath.split('/')), file)
    }

    console.log(
      `  wrote ${pages.size} page(s) from ${readme} and ${docsDir}/` +
        (assets.size > 0 ? `, copied ${assets.size} asset(s)` : '') +
        (sections > 0 ? `, dropped ${sections} section(s)` : '')
    )
    // A section named in the manifest but found nowhere is a typo, or a
    // heading the repo has since renamed — either way it is still on the page.
    for (const title of excluded) {
      if (!sectionsDropped.has(title)) {
        console.warn(`  ⚠ no "${title}" section to drop in any page`)
      }
    }
    for (const link of offsite) {
      console.warn(`  ⚠ link to a missing path, sent to GitHub: ${link}`)
    }
  },
}
