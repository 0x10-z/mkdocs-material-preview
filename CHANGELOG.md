# Changelog

## 1.0.0

First stable version. It was tested with the documentation of Material for MkDocs, FastAPI, Pydantic and uv, and with VS Code 1.75, the oldest supported version.

### Added

- Admonition blocks with the types that the project adds in `pymdownx.blocks.admonition` and `pymdownx.blocks.details`, such as `/// version-added`.

### Fixed

- Annotations in code showed `1` between two boxes instead of a button if the line had only the marker as a comment, in languages such as Python.
- Block names with capital letters, such as `/// Note`, printed as text.
- Ids that start with a digit, such as `{ #2-setup }`, printed as text.
- Definitions below an HTML comment, without a term, printed as text.

## 0.3.0 (2026-12-24)

### Added

- Icons and emojis, annotations, footnotes, definition lists and abbreviations.
- PyMdown blocks, caption variants and callouts.
- Snippets, critic markup and highlighted inline code.
- Smart symbols, `\(math\)` and linked tabs, if the project enables them.
- Admonition icons, Markdown in tab titles, and light and dark images.

## 0.2.0 (2026-12-24)

### Added

- Grids, and Markdown inside HTML blocks.
- Attribute lists, which enable buttons and aligned images.
- Formatting, keys and task lists.

### Fixed

- Code blocks with a title, highlighted lines or line numbers lost their colors.
- `{ .py title="a.py" }` headers of code blocks, `annotate` in admonitions, and empty admonition titles.

## 0.1.7 (2026-03-26)

- Added `/// caption` blocks.

## 0.1.6 (2026-03-17)

- Added admonitions without a type.

## 0.1.5 (2026-03-15)

- Declared compatibility with Zensical.

## 0.1.2 to 0.1.4 (2026-03-13)

- First versions, with admonitions, content tabs and code blocks with a title, highlighted lines and line numbers.
