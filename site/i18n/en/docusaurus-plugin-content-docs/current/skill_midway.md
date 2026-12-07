import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Midway Skill Usage

`@midwayjs/skill-midway` is the official Midway AI skill package.

It helps you do two things in a Midway project:

- install a project-scoped Midway skill for AI coding tools
- query local Midway docs, APIs, packages, and changelog data

If you want Codex, Cursor, Trae, or similar tools to work with more stable Midway context, install this package in the project.

## Install

Install the package in your project:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npm i @midwayjs/skill-midway@4 --save-dev
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm add -D @midwayjs/skill-midway@4
```

</TabItem>

</Tabs>

Or add it to `package.json` and reinstall:

```json
{
  "devDependencies": {
    "@midwayjs/skill-midway": "^4.0.0"
  }
}
```

## Install Into AI Tools

After the package is installed, run the local `midway-skill` command. Use `npx` with npm, or `pnpm exec` with pnpm.

Run the installer without `--target` to choose interactively:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill install
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill install
```

</TabItem>

</Tabs>

Or choose a target explicitly:
The following are only common examples:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill install --target codex
$ npx midway-skill install --target cursor
$ npx midway-skill install --target trae
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill install --target codex
$ pnpm exec midway-skill install --target cursor
$ pnpm exec midway-skill install --target trae
```

</TabItem>

</Tabs>

Install all supported targets at once:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill install --target all
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill install --target all
```

</TabItem>

</Tabs>

Current supported targets:

```text
amazon-q
antigravity
auggie
claude
cline
codebuddy
codex
continue
costrict
crush
cursor
factory
gemini
github-copilot
iflow
kilocode
kiro
opencode
pi
qoder
qwen
roocode
trae
windsurf
```

Installation is project-scoped by default. Example paths:

- Codex: `.codex/skills/midway/SKILL.md`
- Cursor: `.cursor/commands/opsx-midway.md`
- Trae: `.trae/skills/midway/SKILL.md`

To overwrite an existing installation:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill update
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill update
```

</TabItem>

</Tabs>

## Query Docs And APIs

Resolve the requested Midway version first:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill resolve-version 3.20.12
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill resolve-version 3.20.12
```

</TabItem>

</Tabs>

Lookup docs:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill lookup-docs --query "mcp"
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill lookup-docs --query "mcp"
```

</TabItem>

</Tabs>

Lookup APIs:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill lookup-api --symbol "Configuration"
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill lookup-api --symbol "Configuration"
```

</TabItem>

</Tabs>

Lookup packages:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill lookup-packages --query "mcp"
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill lookup-packages --query "mcp"
```

</TabItem>

</Tabs>

Lookup changelog:

<Tabs groupId="package-manager">

<TabItem value="npm" label="npm">

```bash
$ npx midway-skill lookup-changelog --package "@midwayjs/mcp"
```

</TabItem>

<TabItem value="pnpm" label="pnpm">

```bash
$ pnpm exec midway-skill lookup-changelog --package "@midwayjs/mcp"
```

</TabItem>

</Tabs>

All lookup commands return JSON on stdout.

## Version Notes

- current major: `docs + api + changelog`
- historical majors: `docs + changelog`

Historical major versions do not guarantee exact API lookup results.
