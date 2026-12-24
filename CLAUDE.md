# MkDocs Material Preview — VS Code Extension

## What This Is

A VS Code extension that enhances the built-in Markdown preview to render **Material for MkDocs** and **Zensical** (its successor, by the same team) components that are not supported by the default Markdown renderer. Both use the same Markdown syntax.

### Supported Components

`README.md` lists the supported syntax, and `ROADMAP.md` the state of every Material feature, including what is out of scope and why.

## Architecture

The extension uses VS Code's **Markdown Extension API**:
- `markdown.markdownItPlugins` — registers custom `markdown-it` block-level parser rules
- `markdown.previewStyles` — injects CSS to style the rendered components
- `markdown.previewScripts` — `media/preview.js`, only for linked tabs; prefer solutions without scripts

No runtime dependencies: plugins are written in TypeScript, and icons are packed from npm dev dependencies at build time.

### Key Files

| File | Purpose |
|---|---|
| `src/extension.ts` | Entry point; reads the project configuration and returns `extendMarkdownIt` |
| `src/markdown.ts` | Registers all plugins. The order matters |
| `src/project.ts` | Options from `mkdocs.yml` / `zensical.toml`, and safe reading of snippets |
| `src/plugins/block-utils.ts` | Shared helpers: `tokenizeRange`, `pushInline`, `findClose`... Use them in new block rules |
| `src/plugins/admonition.ts` | `!!!` / `???`; exports `pushAdmonition` |
| `src/plugins/content-tabs.ts` | `===`; exports `pushTabs` |
| `src/plugins/blocks.ts` | PyMdown blocks (`/// name`); exports `parseBlock` |
| `src/plugins/caption.ts` | `/// caption`, `figure-caption`, `table-caption` |
| `src/plugins/callouts.ts` | `> [!NOTE]` |
| `src/plugins/code-enhancements.ts` | Fence renderer: title, highlighted lines, line numbers |
| `src/plugins/annotations.ts` | `(1)` markers in text and code |
| `src/plugins/attr-list.ts` | `{ .class #id key="value" }` |
| `src/plugins/md-in-html.ts` | `<div markdown>`, used by grids |
| `src/plugins/formatting.ts`, `keys.ts` | Mark, ins, sup, sub and keys |
| `src/plugins/critic.ts` | Critic markup |
| `src/plugins/definitions.ts` | Definition lists and abbreviations |
| `src/plugins/footnotes.ts` | Footnotes |
| `src/plugins/icons.ts` | Icons and emojis |
| `src/plugins/smart-text.ts` | Smart symbols, `\(math\)` and highlighted inline code |
| `src/plugins/snippets.ts` | `--8<--` |
| `src/plugins/task-lists.ts` | `- [x]` |
| `scripts/build-data.js` | Packs icons, emojis and licenses into `dist/data` |
| `media/mkdocs-material.css` | All visual styling |
| `samples/` | One Markdown file per feature. `samples/mkdocs.yml` enables the optional syntax |

## Workflow for Every Change

Do all of this without being asked:

1. Work on a branch and open a pull request. Merge with squash.
2. Compare new syntax with the output of Python-Markdown and PyMdown Extensions (`pip install mkdocs-material`), which are the reference.
3. Text that is not MkDocs syntax must render as before. Add ambiguous cases to `test/standard-markdown.test.ts`. If a syntax changes plain text, enable it only through `src/project.ts`.
4. Add tests in `test/` and a sample in `samples/`.
5. Update the feature list in `README.md` (it is the Marketplace page), `CHANGELOG.md` (its Changelog tab), `ROADMAP.md`, and this file if the structure changes.
6. For visual changes, check the light and dark themes in VS Code and update `media/screenshots/`. Without a desktop, `npm install code-server` runs a real VS Code that Playwright can drive.
7. Bump the version in `package.json` and `package-lock.json`: minor for features, patch for fixes.
8. Mention the issues that the pull request closes (`Closes #n`).

Constraints:

- Keep markdown-it on the major version that the VS Code preview uses (14).
- Keep `@types/vscode` at `^1.75.0`, to match `engines.vscode`.
- Style with `--vscode-*` variables, so that all themes work.

## How to Test in Development

### Prerequisites

- VS Code installed
- Node.js installed

### Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Compile**
   ```bash
   npm run compile
   ```
   This also packs the icons. For continuous recompilation of the TypeScript code, run afterwards:
   ```bash
   npm run watch
   ```

3. **Launch Extension Development Host**
   - Open this project folder in VS Code
   - Press `F5` (or Run → Start Debugging)
   - This opens a new VS Code window with the extension loaded

4. **Test in the Development Host**
   - Open any file from `samples/` (e.g., `samples/test-admonitions.md`)
   - Open the Markdown preview: `Ctrl+Shift+V` (or `Cmd+Shift+V` on Mac)
   - You should see styled admonitions, working tabs, and enhanced code blocks

5. **Iterate**
   - Edit plugin code in `src/plugins/`
   - If running `npm run watch`, TypeScript recompiles automatically
   - In the Development Host, run `Developer: Reload Window` (`Ctrl+Shift+P`) to pick up changes

### Automated Tests

`npm test` packs the icons and runs all tests with Vitest.

### What to Verify

- Admonitions render with colored left border and title bar
- All 12 admonition types have distinct colors (note, warning, danger, tip, etc.)
- Collapsible admonitions (`???`) can be toggled open/closed
- `???+` admonitions start open
- Nested admonitions render correctly
- Content tabs switch between panels when clicked
- Code blocks with `title=` show a filename header
- Code blocks with `hl_lines=` highlight specified lines
- Code blocks with `linenums=` show line numbers
- Every file in `samples/` renders without leftover syntax
- Annotations open when clicked, and linked tabs change together
- Regular Markdown (bold, lists, blockquotes, tables) still renders normally

## Building for Distribution

```bash
npm install -g @vscode/vsce
vsce package
```

This produces a `.vsix` file that can be installed via `Extensions: Install from VSIX...` in VS Code.

## Publishing

CI publishes to the VS Code Marketplace when a version tag is pushed. Merging does not publish. After merging a version bump:

1. Create the tag from `main`, either with `git tag v<version> && git push origin v<version>`, or on GitHub under **Releases → New release**. Claude Code on the web can't push tags (403), so give the user the link `https://github.com/0x10-z/mkdocs-material-preview/releases/new?tag=v<version>&target=main&title=v<version>`.
2. The `publish` job waits for the user to approve the **Production** environment in the Actions run (**Review deployments → Approve and deploy**).
3. Check that the run succeeds and that the release has the `.vsix`.
