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
        ],

        // "Library" holds the repo's own prose: `pnpm docs:generate-api` writes
        // its README to `<module>/library/index.md` and the rest of its pages
        // beside it (the folder each repo keeps them in is `docsDir` in the
        // manifest), so they are listed from disk rather than named here. `separator` is a newline — the one thing a heading cannot
        // contain — because these titles are prose, and the default `::` would
        // split a heading like "vda5050_core::execution" into nested groups.
        // A module added without a repo in the manifest would need a
        // hand-written overview here instead.
        //
        // One sidebar per module section: "Services", "Library" and, where
        // `pnpm docs:generate-api` has written one, "API References" — a
        // collapsed entry per language, holding the tree `generateSidebar`
        // builds from the generated pages in `<module>/references/<language>/`
        // (see `outDir` in `rmf2.repos.json`). Every call carries its own
        // options, so one language's grouping can be tuned without touching the
        // others: Python names have no separator inside a segment, so they nest
        // on `.` and come from the filename, while C++ and Rust both use `::`,
        // which is the default. `maxDepth` is the nesting left after the
        // "API References" > "<language>" wrappers — the theme silently drops
        // anything deeper. `link` is `index.md` rather than a bare `index` so
        // VitePress normalizes it to `<language>/` and marks the entry active on
        // that landing page.
        '/unreal_engine/': [
          {
            text: 'Services',
            items: [
              { text: 'Overview', link: '/unreal_engine/services/overview' },
            ],
          },
          {
            text: 'Library',
            base: '/unreal_engine/library/',
            items: [
              { text: 'Overview', link: 'index.md' },
              ...(await generateSidebar(
                path.resolve(__dirname, '../unreal_engine/library'),
                { separator: '\n', groupDepth: 1 }
              )),
            ],
          },
        ],

        '/vda5050_core/': [
          {
            text: 'Services',
            items: [
              { text: 'Overview', link: '/vda5050_core/services/overview' },
            ],
          },
          {
            text: 'Library',
            base: '/vda5050_core/library/',
            items: [
              { text: 'Overview', link: 'index.md' },
              ...(await generateSidebar(
                path.resolve(__dirname, '../vda5050_core/library'),
                { separator: '\n', groupDepth: 1 }
              )),
            ],
          },
          {
            text: 'API References',
            items: [
              {
                text: 'C++',
                collapsed: true,
                base: '/vda5050_core/references/cpp/',
                link: 'index.md',
                items: await generateSidebar(
                  path.resolve(__dirname, '../vda5050_core/references/cpp')
                ),
              },
              {
                text: 'Python',
                collapsed: true,
                base: '/vda5050_core/references/python/',
                link: 'index.md',
                items: await generateSidebar(
                  path.resolve(__dirname, '../vda5050_core/references/python'),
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

        '/res_mapf/': [
          {
            text: 'Services',
            items: [{ text: 'Overview', link: '/res_mapf/services/overview' }],
          },
          {
            text: 'Library',
            base: '/res_mapf/library/',
            items: [
              { text: 'Overview', link: 'index.md' },
              ...(await generateSidebar(
                path.resolve(__dirname, '../res_mapf/library'),
                { separator: '\n', groupDepth: 1 }
              )),
            ],
          },
          {
            text: 'API References',
            items: [
              {
                text: 'Python',
                collapsed: true,
                base: '/res_mapf/references/python/',
                link: 'index.md',
                items: await generateSidebar(
                  path.resolve(__dirname, '../res_mapf/references/python'),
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

        '/rmf2_task_orchestrator/': [
          {
            text: 'Services',
            items: [
              {
                text: 'Overview',
                link: '/rmf2_task_orchestrator/services/overview',
              },
            ],
          },
          {
            text: 'Library',
            base: '/rmf2_task_orchestrator/library/',
            items: [
              { text: 'Overview', link: 'index.md' },
              ...(await generateSidebar(
                path.resolve(__dirname, '../rmf2_task_orchestrator/library'),
                { separator: '\n', groupDepth: 1 }
              )),
            ],
          },
          {
            text: 'API References',
            items: [
              {
                text: 'Rust',
                collapsed: true,
                base: '/rmf2_task_orchestrator/references/rust/',
                link: 'index.md',
                items: await generateSidebar(
                  path.resolve(
                    __dirname,
                    '../rmf2_task_orchestrator/references/rust'
                  ),
                  { maxDepth: 4 }
                ),
              },
            ],
          },
        ],

        '/rmf2_scheduler/': [
          {
            text: 'Services',
            items: [
              { text: 'Overview', link: '/rmf2_scheduler/services/overview' },
            ],
          },
          {
            text: 'Library',
            base: '/rmf2_scheduler/library/',
            items: [
              { text: 'Overview', link: 'index.md' },
              ...(await generateSidebar(
                path.resolve(__dirname, '../rmf2_scheduler/library'),
                { separator: '\n', groupDepth: 1 }
              )),
            ],
          },
          {
            text: 'API References',
            items: [
              {
                text: 'C++',
                collapsed: true,
                base: '/rmf2_scheduler/references/cpp/',
                link: 'index.md',
                items: await generateSidebar(
                  path.resolve(__dirname, '../rmf2_scheduler/references/cpp')
                ),
              },
              {
                text: 'Python',
                collapsed: true,
                base: '/rmf2_scheduler/references/python/',
                link: 'index.md',
                items: await generateSidebar(
                  path.resolve(
                    __dirname,
                    '../rmf2_scheduler/references/python'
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

        '/rmf2_ui/': [
          {
            text: 'Services',
            items: [{ text: 'Overview', link: '/rmf2_ui/services/overview' }],
          },
          {
            text: 'Library',
            base: '/rmf2_ui/library/',
            items: [
              { text: 'Overview', link: 'index.md' },
              ...(await generateSidebar(
                path.resolve(__dirname, '../rmf2_ui/library'),
                { separator: '\n', groupDepth: 1 }
              )),
            ],
          },
        ],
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
