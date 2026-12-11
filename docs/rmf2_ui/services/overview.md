# Web UI

**Repo:** [`ros-industrial/rmf2-ui`](https://github.com/ros-industrial/rmf2-ui)

React component library and sample web dashboard for RMF2.

::: warning Not part of the demo
The Web UI is **not** included in the `ros_industrial_demo` stack. It will be added in a
future release.
:::

<p>
  <img src="/demo/desktop-light-schedule.png" alt="RMF2 dashboard — schedule view" height="300"/>
</p>

## What it is

The human-facing layer of RMF-Industrial: a set of reusable React components plus a
sample dashboard built from them, for viewing schedules, fleet state and task progress.
It is distributed as a `pnpm` monorepo so teams can either run the sample dashboard as
is, or build their own front end from the `@rmf2-ui/*` packages.

## Project structure

| Path              | Contents                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `apps/dashboard`  | The RMF2 sample dashboard                                                                 |
| `packages/chakra` | `@rmf2-ui/chakra` — prebuilt RMF2 React components on [Chakra UI](https://chakra-ui.com/) |
| `packages/client` | `@rmf2-ui/client` — generated OpenAPI TypeScript client and helpers                       |
| `packages/data`   | `@rmf2-ui/data` — shared TS/JS data structures used by the other packages                 |

## Source Installation

Install `pnpm` (10 and later) and `NodeJS` (22 and later)

```bash
curl -fsSL https://get.pnpm.io/install.sh | sh -
source ~/.bashrc
pnpm env use --global 24
```

Clone the repo

```bash
git clone git@github.com:ros-industrial/rmf2-ui.git
cd rmf2-ui
```

Install dependencies

```bash
pnpm install
```

## Usage

### Quick Start

Serve the dashboard.

```bash
pnpm start
```

The sample dashboard is accessible at <http://localhost:3000>.

::: tip
This command forces a clean rebuild of all the `@rmf2-ui/*` packages. Watch is
also disabled by default for these packages. Only changes to the `dashboard`
package gets live update to the webpage.
:::

### Build and Preview

Build all packages

```bash
pnpm build
```

Preview dashboard

```bash
pnpm app preview --port 3000
```

### Other Useful Commands

Build all `@rmf2-ui/*` packages

```bash
pnpm --filter @rmf2-ui/* build
```

Build specific `@rmf2-ui` packages (For example, `@rmf2-ui/chakra`)

```bash
pnpm --filter @rmf2-ui/chakra build

# or

pnpm chakra build
```

Enable live update for `@rmf2-ui` packages

```bash
pnpm --filter @rmf2-ui/chakra build --watch

# or

pnpm chakra build --watch
```

::: tip
This requires additional system resources that may be utilized by your IDE performance.
:::

Launch the dashboard

```bash
pnpm app dev
```

## Docker Usage

Run the dashboard

```bash
docker run -p 3000:80 --rm ghcr.io/ros-industrial/rmf2-ui/dashboard:main
```

The sample dashboard is accessible at <http://localhost:3000>. For more
information, check out the [detail docker instructions](https://github.com/ros-industrial/rmf2-ui/blob/main/docs/docker.md).

## Contribution Guidelines

- [Contributor Documentation](https://github.com/ros-industrial/rmf2-ui/blob/main/CONTRIBUTING.md).
