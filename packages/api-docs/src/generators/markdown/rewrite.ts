// Text transforms that turn a repo's hand-written markdown into a page
// VitePress can serve: GitHub's alert blockquotes become VitePress containers,
// syntax Vue would execute is escaped, and relative links are repointed. All of
// it is pure string work — `markdown-generator.ts` owns the filesystem and
// decides where a link should end up.

import { posix } from 'node:path'

const CODE_FENCE = /^\s*(?:```|~~~)/

// A markdown link or image: `[text](url)`, `![text](url)`, with an optional
// title and the `(<url>)` angle form. Reference-style links (`[text][ref]`) are
// left alone: none of the repos use them, and it is their definition that would
// need rewriting, not the reference.
const LINK =
  /(!?)\[((?:[^\][]|\[[^\][]*\])*)\]\(\s*<?([^)\s>]+)>?((?:\s+"[^"]*")?)\s*\)/g

// The other place a link hides: an HTML attribute. READMEs reach for
// `<img src="...">` whenever they want to size an image, and markdown has no
// syntax for that.
const ATTRIBUTE = /\b(src|href)=(["'])([^"']+)\2/g

// Inline code spans, which are shown verbatim and so are never rewritten.
const CODE_SPAN = /`+[^`]*`+/g

// Stands in for a code span while a line is transformed. A NUL can appear in
// neither markdown nor any of the patterns here.
const MASK = /\u0000(\d+)\u0000/g

/**
 * Apply `transform` to the parts of the page that are not code: fenced blocks
 * are skipped whole, and inline code is masked out of each line and put back
 * afterwards. Masking rather than splitting matters, because a code span is
 * routinely part of something larger that does need rewriting — the label of
 * `` [`res_ros2_msgs`](res_ros2_msgs/msg) `` is one.
 */
function outsideCode(
  markdown: string,
  transform: (text: string) => string
): string {
  let fenced = false
  return markdown
    .split('\n')
    .map((line) => {
      if (CODE_FENCE.test(line)) {
        fenced = !fenced
        return line
      }
      if (fenced) return line

      const spans: string[] = []
      const masked = line.replace(CODE_SPAN, (span) => {
        spans.push(span)
        return `\u0000${spans.length - 1}\u0000`
      })
      return transform(masked).replace(
        MASK,
        (_, index: string) => spans[+index]
      )
    })
    .join('\n')
}

const HEADING = /^(#{1,6})\s+(.*)$/

/**
 * The comparable form of a heading: without its trailing `{#anchor}` tag or any
 * inline-code backticks, trimmed and folded to lower case, so a section is
 * named in the manifest the way it reads on the page.
 */
function sectionKey(title: string): string {
  return title
    .replace(/\s*\{#[^}]*\}\s*$/, '')
    .replaceAll('`', '')
    .trim()
    .toLowerCase()
}

/**
 * Drop whole sections by heading: the heading itself and everything under it,
 * down to the next heading at the same level or higher, nested subsections
 * included. Meant for the parts of a README that only make sense on GitHub —
 * a hand-maintained "Table of Contents" is the usual one, since VitePress
 * builds the page's outline itself.
 *
 * Returns one entry per section removed, naming the title that matched it, so
 * the caller can both count them and report a title that never matched rather
 * than silently leaving it in place.
 */
export function dropSections(
  markdown: string,
  titles: string[]
): { content: string; dropped: string[] } {
  if (titles.length === 0) return { content: markdown, dropped: [] }

  const wanted = new Map(titles.map((title) => [sectionKey(title), title]))
  const dropped: string[] = []
  const out: string[] = []
  let fenced = false
  // The level of the section being dropped, or 0 when keeping lines.
  let skipping = 0

  for (const line of markdown.split('\n')) {
    if (CODE_FENCE.test(line)) {
      fenced = !fenced
      if (!skipping) out.push(line)
      continue
    }

    // A `#` inside a fence is code, not a heading — it can neither start a
    // section nor end one.
    const heading = fenced ? null : HEADING.exec(line)
    if (heading && skipping && heading[1].length <= skipping) skipping = 0

    const title = heading ? wanted.get(sectionKey(heading[2])) : undefined
    if (title !== undefined) {
      dropped.push(title)
      // Only the outermost match sets the level: a named section nested inside
      // one already being dropped must not shorten its reach, or the rest of
      // the outer section comes back.
      if (!skipping) skipping = heading![1].length
      continue
    }

    if (!skipping) out.push(line)
  }

  return { content: out.join('\n'), dropped }
}

// GitHub's alert kinds, and the VitePress container that carries the same
// weight. VitePress has no "important", so it borrows the neutral `info` box;
// `caution` is GitHub's strongest, which is `danger` here.
const ALERTS: Record<string, string> = {
  NOTE: 'info',
  TIP: 'tip',
  IMPORTANT: 'info',
  WARNING: 'warning',
  CAUTION: 'danger',
}

/**
 * Rewrite GitHub alerts as VitePress containers, keeping the label as the
 * container's title so the distinction between, say, NOTE and IMPORTANT is not
 * lost when both map to `info`:
 *
 *     > [!NOTE]              ::: info NOTE
 *     > Not in the stack      ->   Not in the stack
 *     > yet.                      yet.
 *                                 :::
 *
 * A blockquote that is not an alert, and an alert kind GitHub does not define,
 * are both left as they are.
 */
export function convertAlerts(markdown: string): string {
  const lines = markdown.split('\n')
  const out: string[] = []
  let fenced = false

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (CODE_FENCE.test(line)) {
      fenced = !fenced
      out.push(line)
      continue
    }

    const marker = fenced ? null : /^(\s*)>\s*\[!([A-Za-z]+)\]\s*$/.exec(line)
    const kind = marker ? ALERTS[marker[2].toUpperCase()] : undefined
    if (!marker || !kind) {
      out.push(line)
      continue
    }

    // The alert runs to the end of the blockquote: take every following quoted
    // line, stripped of its `> ` prefix.
    const indent = marker[1]
    const body: string[] = []
    let end = i + 1
    while (end < lines.length && /^\s*>/.test(lines[end])) {
      body.push(lines[end].replace(/^\s*>\s?/, ''))
      end += 1
    }

    out.push(
      `${indent}::: ${kind} ${marker[2].toUpperCase()}`,
      ...body.map((text) => (text ? `${indent}${text}` : '')),
      `${indent}:::`
    )
    i = end - 1
  }

  return out.join('\n')
}

// HTML that markdown authors really do write. Anything else that looks like a
// tag is prose, not markup.
const HTML_TAGS = new Set([
  'a',
  'abbr',
  'audio',
  'b',
  'blockquote',
  'br',
  'caption',
  'center',
  'code',
  'col',
  'colgroup',
  'dd',
  'del',
  'details',
  'dfn',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'font',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'iframe',
  'img',
  'ins',
  'kbd',
  'li',
  'mark',
  'ol',
  'p',
  'picture',
  'pre',
  'q',
  's',
  'samp',
  'section',
  'small',
  'source',
  'span',
  'strong',
  'sub',
  'summary',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
  'var',
  'video',
])

// `<https://example.com>` and `<user@host>` are markdown autolinks, which the
// markdown parser turns into links before Vue ever sees them.
const AUTOLINK = /^<(?:[a-z][a-z0-9+.-]*:|[^\s@]+@)/i

/**
 * Escape the two things Vue would try to execute. VitePress compiles every page
 * as a Vue template, so `{{ ... }}` becomes an interpolation and an unknown
 * `<Tag>` an unresolved component — the first renders as nothing, the second
 * fails the build outright, and a README means neither. Real HTML and markdown
 * autolinks are left alone.
 */
export function escapeVueSyntax(markdown: string): string {
  return outsideCode(markdown, (text) =>
    text
      .replace(/\{\{/g, '&#123;&#123;')
      .replace(
        /<(\/?)([A-Za-z][\w.-]*)/g,
        (match, slash: string, tag: string, offset: number, whole: string) =>
          // The autolink test needs what follows the tag name — `<http` only
          // looks like a tag until the `://` turns up.
          HTML_TAGS.has(tag.toLowerCase()) || AUTOLINK.test(whole.slice(offset))
            ? match
            : `&lt;${slash}${tag}`
      )
  )
}

/** Where a link should point once the page has moved into the docs site. */
export type LinkTarget =
  // Something copied alongside this page, given as a path relative to the
  // output directory; made relative to the page here.
  | { kind: 'output'; path: string }
  // An absolute URL, used as it is.
  | { kind: 'url'; href: string }
  // Not ours to touch.
  | { kind: 'keep' }

/**
 * Repoint every relative link and image on a page.
 *
 * `pagePath` and `outputPath` say where the page sits in the repo and where it
 * now sits under the output directory, so a link's target can be resolved the
 * way the author meant it and then expressed relative to the new location.
 * `resolve` decides what each target becomes — it is handed the path relative
 * to the repo root. Anchors, absolute URLs and site-absolute paths never reach
 * it.
 */
export function rewriteLinks(
  markdown: string,
  pagePath: string,
  outputPath: string,
  resolve: (repoPath: string, image: boolean) => LinkTarget
): string {
  const pageDir = posix.dirname(pagePath)
  const outputDir = posix.dirname(outputPath)

  /** Where this URL should point now, or nothing to leave it as it is. */
  function repoint(url: string, image: boolean): string | undefined {
    // Keep the fragment and query exactly as they were.
    const split = url.search(/[#?]/)
    const path = split === -1 ? url : url.slice(0, split)
    const suffix = split === -1 ? '' : url.slice(split)

    // An in-page anchor, an absolute URL or a site-absolute path: not a
    // reference to a file in the repo.
    if (
      path === '' ||
      path.startsWith('/') ||
      /^[a-z][a-z0-9+.-]*:/i.test(path)
    ) {
      return undefined
    }

    const target = resolve(
      posix.normalize(posix.join(pageDir, decodeURI(path))),
      image
    )
    if (target.kind === 'keep') return undefined
    if (target.kind === 'url') return `${target.href}${suffix}`

    const relative = posix.relative(outputDir, target.path)
    return `${relative.startsWith('.') ? relative : `./${relative}`}${suffix}`
  }

  /** Every markdown link in a stretch of non-code text. */
  function links(text: string): string {
    return text
      .replace(
        LINK,
        (match, bang: string, label: string, url: string, title) => {
          // The label of a badge holds a link of its own; it is strictly shorter
          // than the match, so this bottoms out.
          const inner = label.includes('](') ? links(label) : label
          const href = repoint(url, bang === '!')
          return href === undefined && inner === label
            ? match
            : `${bang}[${inner}](${href ?? url}${title})`
        }
      )
      .replace(ATTRIBUTE, (match, name: string, quote, url: string) => {
        const href = repoint(url, name === 'src')
        return href === undefined ? match : `${name}=${quote}${href}${quote}`
      })
  }

  return outsideCode(markdown, links)
}

/**
 * A page with no `# Heading` has no title in VitePress: nothing for the sidebar
 * to show, the tab to say or the outline to hang off. Give it one, derived from
 * its filename (`data_structures.md` -> "Data Structures"), which is what an
 * include-only fragment from a sphinx build is missing.
 */
const SIZED_TAG = /<(?:img|video)\b[^>]*>/gi
const SIZE_ATTR = /\s(width|height)=(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi

/** A size attribute as CSS: a bare number is pixels, a unit is kept as given. */
function cssLength(value: string): string | undefined {
  const size = value.trim()
  if (/^\d+(\.\d+)?$/.test(size)) return `${size}px`
  if (/^\d+(\.\d+)?(%|px|r?em|v[wh])$/.test(size)) return size
  return undefined
}

/**
 * Carry an image's `width` and `height` attributes into an inline style.
 *
 * The default theme sets `img { max-width: 100%; height: auto }`, and author
 * CSS outranks a presentational attribute, so a screenshot a README sizes with
 * `height="300"` is blown up to the full width of the column instead — and two
 * of them meant to sit side by side end up stacked. An inline style is the one
 * thing the theme rule cannot override, while its `max-width` still keeps the
 * image inside the column.
 */
export function inlineSizes(markdown: string): string {
  return outsideCode(markdown, (text) =>
    text.replace(SIZED_TAG, (tag) => {
      const style: string[] = []
      for (const [, name, quoted, single, bare] of tag.matchAll(SIZE_ATTR)) {
        const size = cssLength(quoted ?? single ?? bare)
        // An explicit style is the author's own, and stands.
        if (size && !new RegExp(`style=[^>]*\\b${name}\\s*:`, 'i').test(tag)) {
          style.push(`${name}: ${size}`)
        }
      }
      if (style.length === 0) return tag

      const declarations = style.join('; ')
      const merged = tag.replace(
        /\sstyle=(["'])\s*([^"']*?)\s*\1/i,
        (_match, quote: string, existing: string) =>
          ` style=${quote}${declarations}; ${existing.replace(/;$/, '')}${quote}`
      )
      if (merged !== tag) return merged
      return tag.replace(
        /\s*\/?>$/,
        (end) => ` style="${declarations}"${end.trim()}`
      )
    })
  )
}

export function ensureTitle(markdown: string, filename: string): string {
  if (/^#\s+\S/m.test(markdown)) return markdown

  const title = filename
    .replace(/\.md$/, '')
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ')
  return `# ${title}\n\n${markdown.replace(/^\n+/, '')}`
}
