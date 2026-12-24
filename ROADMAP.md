# Roadmap: Material for MkDocs / Zensical features

Reviewed on 2026-12-24 against Material for MkDocs 9.8.3, Zensical 0.1.7 and PyMdown Extensions 14.0.1.

Material for MkDocs is in maintenance mode: it gets no new features, and upstream maintenance ends on [May 5, 2027](https://squidfunk.github.io/mkdocs-material/changelog/). Its syntax is therefore a stable target, and new syntax will come from Zensical.

"Today" is what this extension outputs with a `markdown-it` instance (`html` and `linkify` on), outside VS Code. Priority is a judgement based on how common the syntax is, whether other features need it, and open issues. Size is a rough estimate: S, M or L.

**State:** items 1 to 7 are in 0.2.0, and items 8 to 24 in 0.3.0. Version 1.0.0 fixes what failed in the documentation of four large projects. "Today" describes 0.1.7, before that work.

## Priority 1: common syntax

| # | Feature | Syntax | Today | Size |
|---|---|---|---|---|
| 1 | Syntax highlighting in enhanced code blocks (**bug**) | ` ```py title="a.py" ` | Colors are lost as soon as `title`, `hl_lines` or `linenums` is used | S |
| 2 | Attribute-list fence headers (**bug**) | ` ``` { .py .annotate title="a.py" } ` | Language is read as `{`; single-quoted options are ignored | S |
| 3 | `annotate` modifier and empty titles (**bug**) | `!!! note annotate "T"`, `!!! note ""` | The first prints as raw text; the second shows an empty title bar | S |
| 4 | [Attribute lists](https://squidfunk.github.io/mkdocs-material/setup/extensions/python-markdown/), which enable [buttons](https://squidfunk.github.io/mkdocs-material/reference/buttons/) and [image alignment](https://squidfunk.github.io/mkdocs-material/reference/images/) | `[Go](x.md){ .md-button }`, `![](a.png){ align=left width="300" }` | The braces print as text | M |
| 5 | [Grids](https://squidfunk.github.io/mkdocs-material/reference/grids/) and Markdown in HTML ([#3](https://github.com/0x10-z/mkdocs-material-preview/issues/3)); `{ .card }` needs 4 | `<div class="grid cards" markdown>` | Content parses if surrounded by blank lines, but has no grid layout | M |
| 6 | [Formatting](https://squidfunk.github.io/mkdocs-material/reference/formatting/) | `==mark==`, `^^ins^^`, `A^T^A`, `H~2~O`, `++ctrl+c++` | Prints as text | S |
| 7 | [Task lists](https://squidfunk.github.io/mkdocs-material/reference/lists/) | `- [x] Done` | Prints `[x]` | S |
| 8 | [Icons and emojis](https://squidfunk.github.io/mkdocs-material/reference/icons-emojis/) | `:material-check:`, `:smile:` | Prints the shortcode | L |

Icons are common but costly: the full sets hold thousands of SVGs, which affects package size and needs license attribution.

## Priority 2: regular use, or needs priority 1 first

| # | Feature | Syntax | Today | Size |
|---|---|---|---|---|
| 9 | [Annotations](https://squidfunk.github.io/mkdocs-material/reference/annotations/) in text and code (needs 2, 3 and 4) | `Text (1)` + `{ .annotate }`, `# (1)!` | Prints `(1)` and a plain list | L |
| 10 | [Footnotes](https://squidfunk.github.io/mkdocs-material/reference/footnotes/) | `[^1]` | Can turn into a broken link | M |
| 11 | [PyMdown blocks](https://facelessuser.github.io/pymdown-extensions/extensions/blocks/) ([#2](https://github.com/0x10-z/mkdocs-material-preview/issues/2)) | `/// note \| Title`, `/// details`, `/// tab`, `/// html`, `/// define` | Only bare `/// caption` works | M |
| 12 | [Caption variants](https://facelessuser.github.io/pymdown-extensions/extensions/blocks/plugins/caption/) | `/// figure-caption`, `/// caption \| <` | Prints as text | S |
| 13 | [Definition lists](https://squidfunk.github.io/mkdocs-material/reference/lists/) | `:   Definition` | Prints the colon | S |
| 14 | [Abbreviations](https://squidfunk.github.io/mkdocs-material/reference/tooltips/) | `*[HTML]: ...` | Definition prints as text | S |
| 15 | Admonition icons | `!!! tip` | Color only, no type icon | S |
| 16 | Inline Markdown in tab titles, and more than 10 tabs | ``=== "`C`"`` | Backticks print; the CSS stops at 10 tabs | S |
| 17 | Light and dark images | `a.png#only-dark` | Both images show | S |

## Priority 3: occasional use

| # | Feature | Syntax | Size |
|---|---|---|---|
| 18 | [Snippets](https://squidfunk.github.io/mkdocs-material/reference/code-blocks/), which must read workspace files safely | `--8<-- "file.md"` | L |
| 19 | [Callouts](https://zensical.org/docs/authoring/admonitions/) (PyMdown Quotes) | `> [!NOTE]` | S |
| 20 | Critic markup | `{--old--}{++new++}` | S |
| 21 | Inline code highlighting | `` `#!python range()` `` | S |
| 22 | `\(...\)` and `\[...\]` math | `\(x^2\)` | M |
| 23 | Smart symbols | `(c)`, `-->`, `1/2` | S |
| 24 | Linked tabs, which need a preview script | Same label switches together | M |

## Already covered by VS Code

- **Mermaid** diagrams: [built in since VS Code 1.121](https://code.visualstudio.com/updates/v1_121). This extension supports 1.75 and later, so older versions still need a separate extension.
- **Math** with `$...$` and `$$...$$`: [built in](https://code.visualstudio.com/docs/languages/markdown).
- Tables and `~~strikethrough~~`: standard Markdown preview.

## Not planned

- [Zensical Directives](https://zensical.org/docs/authoring/directives/) (`@if`, `@var`, `@use`): early access. Revisit at general availability.
- Site features (navigation, search, blog, tags, social cards) and macros: they need a real site build.

## Known differences

- Snippets are not downloaded from URLs.
- Icons added with `custom_icons` are not read.
- Text that directly follows an HTML comment or tag on the same line is HTML, as in any CommonMark preview, so its Markdown is not rendered.
- Extensions made by a project, such as `{* file.py *}` in FastAPI, are not supported.
- Annotations open in a popover. Old versions of VS Code, such as 1.75, have no popovers, so the content shows below the text.
- The configuration is searched for option names, not fully parsed, and applies to the whole workspace.
