# MkDocs Material Preview

A VS Code extension that enhances the built-in Markdown preview to render **[Material for MkDocs](https://squidfunk.github.io/mkdocs-material/)** and **[Zensical](https://zensical.org)** components that are not supported by the default Markdown renderer.

> **Compatible with:**
> [![Material for MkDocs](https://img.shields.io/badge/Material_for_MkDocs-526CFE?logo=MaterialForMkDocs&logoColor=white)](https://squidfunk.github.io/mkdocs-material/)
> [![Zensical](https://img.shields.io/badge/Zensical-FF6B35?logoColor=white)](https://zensical.org)
>
> Zensical is the successor to Material for MkDocs, built by the same team. Both use the same Markdown syntax, so this extension works seamlessly with either.

Unlike other solutions, this extension **does not require MkDocs, Python, or any external server**. It works directly on top of VS Code's native Markdown preview by extending its `markdown-it` parser with custom plugins. This makes it the fastest way to preview Material for MkDocs / Zensical syntax — just open the preview and it's there, with zero setup and instant rendering.

![Typing admonitions, tabs, annotations and grids with the preview on the side](media/demo.gif)

## Features

- **Admonitions** — `!!! type "title"` (standard), `??? type` (collapsible), `???+ type` (collapsible, open)
- **Content Tabs** — `=== "Tab Title"` with CSS-only tab switching
- **Code Enhancements** — `title="file.py"`, `hl_lines="2 4-6"`, `linenums="1"` on fenced code blocks, also as `{ .py title="file.py" }`
- **Grids** — `<div class="grid cards" markdown>`, and Markdown inside other HTML blocks
- **Buttons and attribute lists** — `{ .md-button }` after a link, `{ align=left width="300" }` after an image
- **Formatting** — `==highlight==`, `^^underline^^`, `H~2~O`, `A^T^A`, `++ctrl+alt+del++`
- **Task lists** — `- [x] Done`
- **Icons and emojis** — `:material-check:`, `:fontawesome-brands-github:`, `:octicons-tag-16:`, `:simple-python:`, `:lucide-rocket:`, `:smile:`
- **Annotations** — `(1)` in text with `{ .annotate }`, and `# (1)!` in code
- **Footnotes, definition lists and abbreviations** — `[^1]`, `:   Definition`, `*[HTML]: ...`
- **PyMdown blocks** — `/// note | Title`, `/// details`, `/// tab`, `/// html`, `/// define`
- **Captions** — `/// caption`, `/// figure-caption`, `/// table-caption`
- **Callouts** — `> [!NOTE]`
- **Critic markup** — `{++added++}`, `{--deleted--}`
- **Highlighted inline code** — `` `#!python range()` ``
- **Snippets** — `--8<-- "file.md"`, read only from inside the project
- **Light and dark images** — `image.png#only-dark`

Mermaid diagrams and `$math$` are already part of VS Code.

### Options read from your project

Some syntax would change plain text, so it is only on if `mkdocs.yml` or `zensical.toml` enables it:

| Syntax | Enabled by |
|---|---|
| Smart symbols: `(c)`, `-->`, `1/2` | `pymdownx.smartsymbols` |
| Math with `\(...\)` and `\[...\]` | `pymdownx.arithmatex` |
| Linked content tabs | `content.tabs.link` |
| More block types, such as `/// version-added` | `types` of `pymdownx.blocks.admonition` and `pymdownx.blocks.details` |
| Snippet folders and glossary | `base_path` and `auto_append` of `pymdownx.snippets` |

See the [roadmap](ROADMAP.md) for the state of each feature, and the [changelog](CHANGELOG.md) for what is new.

## Examples

Each file in [`samples/`](samples/) shows one feature. Open it and start the preview to try it.

### Grids

Source: [`test-grids.md`](samples/test-grids.md)

![Card grid and generic grid in the preview](media/screenshots/grids.png)

### Buttons and aligned images

Source: [`test-attributes.md`](samples/test-attributes.md)

![Buttons and aligned images in the preview](media/screenshots/buttons-images.png)

### Icons and emojis

Source: [`test-icons.md`](samples/test-icons.md)

![Icons and emojis in the preview](media/screenshots/icons.png)

### Annotations

Source: [`test-annotations.md`](samples/test-annotations.md)

![An open annotation in the preview](media/screenshots/annotations.png)

### PyMdown blocks

Source: [`test-blocks.md`](samples/test-blocks.md)

![Admonitions, tabs and captions written as PyMdown blocks](media/screenshots/blocks.png)

### Formatting, keys and task lists

Source: [`test-formatting.md`](samples/test-formatting.md)

![Formatting, keys and task lists in the preview](media/screenshots/formatting.png)

### Code blocks

Source: [`test-code.md`](samples/test-code.md)

![Code block with a title, line numbers and highlighted lines](media/screenshots/code.png)

More: [admonitions](samples/test-admonitions.md), [inline admonitions](samples/test-inline.md), [content tabs](samples/test-tabs.md), [captions](samples/test-captions.md), [footnotes, definitions and critic markup](samples/test-references.md), and [project options](samples/test-project-options.md).

## Installation

### From the Marketplace

Install directly from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=0x10.mkdocs-material-preview), or search for **"MkDocs Material Preview"** in VS Code's Extensions panel.

### From VSIX

1. Download the `.vsix` file from [Releases](https://github.com/0x10-z/mkdocs-material-preview/releases) or [Actions artifacts](https://github.com/0x10-z/mkdocs-material-preview/actions)
2. In VS Code: `Extensions: Install from VSIX...` (`Ctrl+Shift+P`)

### From Source

```bash
git clone https://github.com/0x10-z/mkdocs-material-preview.git
cd mkdocs-material-preview
npm install
npm install -g @vscode/vsce
vsce package
```

Then install the generated `.vsix` file.

## Usage

No extra commands or panels — just use VS Code's built-in Markdown preview:

1. Open any `.md` file that uses Material for MkDocs or Zensical syntax
2. Open the Markdown preview: `Ctrl+Shift+V` (Windows/Linux) or `Cmd+Shift+V` (Mac)
3. That's it — admonitions, content tabs, and enhanced code blocks render automatically

## Development

### Prerequisites

- VS Code 1.75 or later
- Node.js

### Getting Started

```bash
npm install
npm run compile
npm run watch
```

Press `F5` in VS Code to launch the Extension Development Host, then open any file from `samples/` to test.

## Regenerating the Icon

The extension icon source is `media/icon.svg`. To regenerate the PNG after editing the SVG:

```bash
npx sharp-cli --input media/icon.svg --output media/icon.png -- resize 128 128
```

The Marketplace requires a PNG of at least 128x128 pixels.

## License

[MIT](LICENSE)

The package includes icons from [Material Design Icons](https://github.com/Templarian/MaterialDesign) (Apache 2.0), [Octicons](https://github.com/primer/octicons) (MIT), [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0), [Font Awesome Free](https://fontawesome.com/license/free) (CC BY 4.0) and [Lucide](https://github.com/lucide-icons/lucide) (ISC), and emoji and key names from [PyMdown Extensions](https://github.com/facelessuser/pymdown-extensions) (MIT). Their licenses are in `dist/data/licenses`. Brand icons are trademarks of their owners.
