import path from 'path'
import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import {
  groupIconMdPlugin,
  groupIconVitePlugin,
} from 'vitepress-plugin-group-icons'
import { generateSidebar } from '@rmf2-docs/api-docs'

// Top-level module sections, each a sibling of `Guide` in the nav. `dir` is the
// directory under `docs/` holding that module's pages, split into a `services/`
// and a `library/` subsection; each has only an `overview` so far.
const modules = [
  { text: 'Unreal Engine', dir: 'unreal_engine' },
  { text: 'VDA5050 Core', dir: 'vda5050_core' },
  { text: 'RES MAPF', dir: 'res_mapf' },
  { text: 'Task Orchestrator', dir: 'rmf2_task_orchestrator' },
  { text: 'Scheduler', dir: 'rmf2_scheduler' },
  { text: 'Web UI', dir: 'rmf2_ui' },
]

/** Landing page of a module section. */
const moduleLink = (dir: string) => `/${dir}/services/overview`

// The six module links, and the same six as one dropdown. Only one of the two
// is ever on screen: `NavModulesFit` measures the navbar and `custom.css`
// swaps the links for the dropdown when they no longer fit. The marker spans
// (`nav-module`, `nav-modules-label`) are what those CSS rules select on —
// nav item text is rendered as HTML by the default theme.
const moduleNavLinks = modules.map(({ text, dir }) => ({
  text: `<span class="nav-module">${text}</span>`,
  link: moduleLink(dir),
}))

const moduleNavDropdown = {
  text: '<span class="nav-modules-label">Modules</span>',
  items: modules.map(({ text, dir }) => ({ text, link: moduleLink(dir) })),
}

// https://vitepress.dev/reference/site-config
export default withMermaid(
  defineConfig({
    title: 'RMF-Industrial',
    description: 'RMF2 Documentation',
    // localhost URLs in module docs are runtime endpoints, not site links
    ignoreDeadLinks: [/^https?:\/\/localhost/],
    head: [
      [
        'link',
        {
          rel: 'icon',
          href: '/icons/logo-light.svg',
          media: '(prefers-color-scheme: light)',
        },
      ],
      [
        'link',
        {
          rel: 'icon',
          href: '/icons/logo-dark.svg',
          media: '(prefers-color-scheme: dark)',
        },
      ],
    ],
    themeConfig: {
      // https://vitepress.dev/reference/default-theme-config
      logo: {
        light: '/icons/rmfi-logo-light.svg',
        dark: '/icons/rmfi-logo-dark.svg',
        alt: 'RMF Industrial',
      },
      siteTitle: false,
      nav: [
        { text: 'Guide', link: '/guide/what-is-rmf2' },
        ...moduleNavLinks,
        moduleNavDropdown,
        { text: 'References', link: '/references/overview' },
        {
          text: process.env.VITE_DOCS_VERSION ?? 'latest',
          items: [
            {
              text: 'latest',
              link: 'http://dev.rmf-industrial.org',
            },
          ],
        },
      ],

      search: {
        provider: 'local',
      },

      sidebar: {
        // Sidebar config for `guide` directory
        '/guide/': [
          {
            text: 'Introduction',
            items: [
              { text: 'What is RMF-Industrial?', link: '/guide/what-is-rmf2' },
              { text: 'Architecture', link: '/guide/architecture' },
              { text: 'Getting Started', link: '/guide/getting-started' },
              { text: 'Demos', link: '/guide/demos' },
            ],
          },
          {
            text: 'How-tos',
            items: [
              { text: 'Launch scripts', link: '/guide/launch-scripts' },
              { text: 'Create a workflow', link: '/guide/create-workflow' },
            ],
          },
          { text: 'Config & API References', link: '/references/overview' },
        ],

        // One sidebar per module section, e.g. `/res_mapf/` -> "Services" and
        // "Library", each listing its own pages. Grows as pages are added.
        ...Object.fromEntries(
          modules.map(({ dir }) => [
            `/${dir}/`,
            [
              {
                text: 'Services',
                items: [{ text: 'Overview', link: moduleLink(dir) }],
              },
              {
                text: 'Library',
                items: [{ text: 'Overview', link: `/${dir}/library/overview` }],
              },
            ],
          ])
        ),

        '/references': {
          base: '/references/',
          items: [
            { text: 'Overview', link: 'overview' },
            {
              text: 'VDA5050 Core',
              items: [
                {
                  text: 'C++',
                  collapsed: true,
                  base: '/references/vda5050_core/cpp/',
                  // `.md` so VitePress normalizes the link to `.../cpp/` and
                  // marks the item active on the index page (a bare `index`
                  // stays `.../cpp/index` and never matches).
                  link: 'index.md',
                  items: await generateSidebar(
                    path.resolve(__dirname, '../references/vda5050_core/cpp')
                  ),
                },
                {
                  text: 'Python',
                  collapsed: true,
                  base: '/references/vda5050_core/python/',
                  link: 'index.md',
                  items: await generateSidebar(
                    path.resolve(
                      __dirname,
                      '../references/vda5050_core/python'
                    ),
                    {
                      separator: '.',
                      fromFilename: true,
                      groupDepth: Infinity,
                      maxDepth: 4,
                    }
                  ),
                },
              ],
            },
            {
              text: 'RES MAPF',
              items: [
                {
                  text: 'Python',
                  collapsed: true,
                  base: '/references/res_mapf/python/',
                  link: 'index.md',
                  items: await generateSidebar(
                    path.resolve(__dirname, '../references/res_mapf/python'),
                    // Full module-tree nesting (Python names have no separator
                    // inside a segment, unlike C++ template args), bounded by
                    // the levels left after the "RES MAPF" > "Python" wrappers
                    // — the theme silently drops anything deeper.
                    {
                      separator: '.',
                      fromFilename: true,
                      groupDepth: Infinity,
                      maxDepth: 4,
                    }
                  ),
                },
              ],
            },
            {
              text: 'Task Orchestrator',
              items: [
                {
                  text: 'Rust',
                  collapsed: true,
                  base: '/references/rmf2_task_orchestrator/rust/',
                  link: 'index.md',
                  items: await generateSidebar(
                    path.resolve(
                      __dirname,
                      '../references/rmf2_task_orchestrator/rust'
                    ),
                    // Rust paths use `::` like C++, so the default grouping
                    // applies; bounded by the levels left after the
                    // "Task Orchestrator" > "Rust" wrappers.
                    { maxDepth: 4 }
                  ),
                },
              ],
            },
            {
              text: 'Scheduler',
              items: [
                {
                  text: 'C++',
                  collapsed: true,
                  base: '/references/rmf2_scheduler/cpp/',
                  link: 'index.md',
                  items: await generateSidebar(
                    path.resolve(__dirname, '../references/rmf2_scheduler/cpp')
                  ),
                },
                {
                  text: 'Python',
                  collapsed: true,
                  base: '/references/rmf2_scheduler/python/',
                  link: 'index.md',
                  items: await generateSidebar(
                    path.resolve(
                      __dirname,
                      '../references/rmf2_scheduler/python'
                    ),
                    {
                      separator: '.',
                      fromFilename: true,
                      groupDepth: Infinity,
                      maxDepth: 4,
                    }
                  ),
                },
              ],
            },
          ],
        },
      },

      footer: {
        message:
          'For collaboration opportunities, please reach out to <a href="mailto:ros-i_asia@a-star.edu.sg">ros-i_asia@a-star.edu.sg</a>',
        copyright:
          'Released under the <a href="https://www.apache.org/licenses/LICENSE-2.0.html">Apache-2.0 License</a>  |  © 2026 <a href="https://rosindustrial.org/ric-apac">ROS-Industrial Consortium Asia Pacific</a>',
      },

      socialLinks: [
        {
          icon: {
            svg: '<svg width="1em" height="1em" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true" ><path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z" /><path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z" /></svg>',
          },
          link: 'mailto:ros-i_asia@a-star.edu.sg',
          ariaLabel: 'email',
        },
        {
          icon: 'github',
          link: 'https://github.com/ros-industrial/rmf_industrial',
        },
      ],
    },
    mermaid: {},
    markdown: {
      config(md) {
        md.use(groupIconMdPlugin)
      },
    },
    vite: {
      plugins: [groupIconVitePlugin()],
    },
  })
)
