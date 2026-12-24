/**
 * markdown-it plugin for Material for MkDocs code block enhancements.
 *
 * Supports:
 *   ```py title="example.py"
 *   ```py hl_lines="2 4-6"
 *   ```py linenums="1"
 *   ``` { .py title="example.py" }
 *
 * Wraps the default fence renderer to add title bars and line highlighting.
 * Syntax highlighting comes from the `highlight` option of markdown-it, which VS Code sets.
 */

function parseHighlightLines(spec: string): Set<number> {
    const lines = new Set<number>();
    for (const part of spec.split(/\s+/)) {
        const range = part.match(/^(\d+)-(\d+)$/);
        if (range) {
            const start = parseInt(range[1], 10);
            const end = parseInt(range[2], 10);
            for (let i = start; i <= end; i++) {
                lines.add(i);
            }
        } else {
            const num = parseInt(part, 10);
            if (!isNaN(num)) {
                lines.add(num);
            }
        }
    }
    return lines;
}

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

interface FenceInfo {
    lang: string;
    options: Map<string, string>;
}

/** Parses `py title="a.py"` and `{ .py title="a.py" }`. */
function parseInfo(info: string): FenceInfo {
    const options = new Map<string, string>();
    const braces = info.match(/^\{(.*)\}$/);
    const rest = (braces ? braces[1] : info).replace(
        /(^|\s)([\w-]+)=(?:"([^"]*)"|'([^']*)')/g,
        (_match, space, key, doubleQuoted, singleQuoted) => {
            options.set(key, doubleQuoted ?? singleQuoted);
            return space;
        }
    ).trim();

    if (!braces) return { lang: rest, options };
    const lang = rest.split(/\s+/).find(word => word.startsWith('.'));
    return { lang: lang ? lang.slice(1) : '', options };
}

/** Splits highlighted HTML into lines, closing and reopening the tags that span several lines. */
function splitHtmlLines(html: string): string[] {
    const open: string[] = [];
    return html.replace(/\n$/, '').split('\n').map(line => {
        const prefix = open.join('');
        for (const [tag] of line.matchAll(/<\/?[a-z][^>]*>/gi)) {
            if (tag.startsWith('</')) open.pop();
            else open.push(tag);
        }
        return prefix + line + '</span>'.repeat(open.length);
    });
}

export function codeEnhancementsPlugin(md: any): void {
    const defaultFence = md.renderer.rules.fence ||
        function (tokens: any[], idx: number, options: any, _env: any, self: any) {
            return self.renderToken(tokens, idx, options);
        };

    md.renderer.rules.fence = function (tokens: any[], idx: number, options: any, env: any, self: any) {
        const token = tokens[idx];
        const info = token.info ? md.utils.unescapeAll(token.info).trim() : '';
        const fence = parseInfo(info);

        const title = fence.options.get('title');
        const hlLines = parseHighlightLines(fence.options.get('hl_lines') ?? '');
        const linenums = parseInt(fence.options.get('linenums') ?? '', 10);
        const lineNumStart = isNaN(linenums) ? null : linenums;

        const renderDefault = () => {
            if (info.startsWith('{') && info.endsWith('}')) token.info = fence.lang;
            return defaultFence(tokens, idx, options, env, self);
        };
        if (!title && hlLines.size === 0 && lineNumStart === null) {
            return renderDefault();
        }

        const langName = fence.lang.split(/\s+/)[0];
        const highlighted = options.highlight?.(token.content, langName, '') || escapeHtml(token.content);
        // Some highlighters replace the whole block, for example to draw a diagram
        if (highlighted.startsWith('<pre')) return renderDefault();

        // Build code lines with optional highlighting and line numbers
        let codeContent = '';
        splitHtmlLines(highlighted).forEach((line, i) => {
            const lineNumber = lineNumStart !== null
                ? `<span class="line-number">${lineNumStart + i}</span>`
                : '';
            const lineHtml = `${lineNumber}${line}\n`;
            codeContent += hlLines.has(i + 1) ? `<span class="hll">${lineHtml}</span>` : lineHtml;
        });

        // VS Code sets attributes on the token for its theme colors and scroll sync
        const attrs = (token.attrs || []).map(([name, value]: [string, string]) => [name, value]);
        if (langName) {
            const classAttr = attrs.find(([name]: string[]) => name === 'class');
            if (classAttr) classAttr[1] += ` language-${langName}`;
            else attrs.push(['class', `language-${langName}`]);
        }

        const pre = `<pre><code${self.renderAttrs({ attrs })}>${codeContent}</code></pre>\n`;
        if (!title) return pre;

        return '<div class="code-block-wrapper">\n' +
            `<div class="code-block-title">${escapeHtml(title)}</div>\n` +
            `${pre}</div>\n`;
    };
}
