/**
 * markdown-it plugin for Markdown in HTML (`md_in_html`), used by grids.
 *
 *   <div class="grid cards" markdown>
 *   - Card
 *   </div>
 *
 *   <figure markdown="span">
 *     ![Image](image.png){ width="300" }
 *   </figure>
 *
 * The opening and closing tags must each be on their own line, or the whole
 * element on a single line. Anything else is left to the default HTML rule.
 */

const OPEN_RE = /^<([a-zA-Z][\w-]*)((?:\s+[^\s=<>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>=]+))?)*)\s*>/;
const MARKDOWN_ATTR_RE = /\s+markdown(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=]+)))?(?=\s|$)/;
const FENCE_RE = /^\s*(`{3,}|~{3,})/;
const SPAN_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'summary', 'figcaption', 'span', 'a', 'dt']);

function getLine(state: any, line: number): string {
    return state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
}

/** Returns the line holding only the matching closing tag, or -1. */
function findClosingLine(state: any, tag: string, startLine: number, endLine: number): number {
    const tagRe = new RegExp(`<(/?)${tag}(?=[\\s>])[^>]*>`, 'gi');
    let depth = 1;
    let fence = '';

    for (let line = startLine; line < endLine; line++) {
        const text = getLine(state, line);

        const marker = text.match(FENCE_RE)?.[1];
        if (fence) {
            if (marker && marker[0] === fence[0] && marker.length >= fence.length && text.trim() === marker) fence = '';
            continue;
        }
        if (marker) {
            fence = marker;
            continue;
        }

        for (const match of text.replace(/`[^`]*`/g, '').matchAll(tagRe)) {
            depth += match[1] ? -1 : 1;
            if (depth === 0) return text.trim() === match[0] ? line : -1;
        }
    }
    return -1;
}

function pushTag(state: any, nesting: 1 | -1, html: string, map?: [number, number]): void {
    const token = state.push(nesting === 1 ? 'md_in_html_open' : 'md_in_html_close', '', nesting);
    token.block = true;
    token.content = html;
    if (map) token.map = map;
}

function pushInline(state: any, content: string, map: [number, number]): void {
    const token = state.push('inline', '', 0);
    token.content = content;
    token.children = [];
    token.map = map;
}

function mdInHtmlRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
    if (!state.md.options.html || state.sCount[startLine] - state.blkIndent >= 4) return false;

    const firstLine = getLine(state, startLine);
    const open = firstLine.match(OPEN_RE);
    const markdown = open && open[2].match(MARKDOWN_ATTR_RE);
    if (!open || !markdown) return false;

    const tag = open[1].toLowerCase();
    const mode = markdown[1] ?? markdown[2] ?? markdown[3] ?? '1';
    if (!['1', 'block', 'span'].includes(mode)) return false;
    const span = mode === 'span' || (mode === '1' && SPAN_TAGS.has(tag));

    const openHtml = `<${open[1]}${open[2].replace(MARKDOWN_ATTR_RE, '')}>`;
    const closeHtml = `</${open[1]}>`;
    const rest = firstLine.slice(open[0].length).trim();

    // <div markdown>content</div>
    if (rest) {
        const isClosed = rest.toLowerCase().endsWith(closeHtml.toLowerCase());
        const content = rest.slice(0, -closeHtml.length);
        if (!isClosed || content.toLowerCase().includes(`<${tag}`)) return false;
        if (silent) return true;

        const map: [number, number] = [startLine, startLine + 1];
        pushTag(state, 1, openHtml, map);
        if (!span) state.push('paragraph_open', 'p', 1).map = map;
        pushInline(state, content.trim(), map);
        if (!span) state.push('paragraph_close', 'p', -1);
        pushTag(state, -1, closeHtml);
        state.line = startLine + 1;
        return true;
    }

    const closeLine = findClosingLine(state, tag, startLine + 1, endLine);
    if (closeLine < 0) return false;
    if (silent) return true;

    pushTag(state, 1, openHtml, [startLine, closeLine + 1]);
    if (span) {
        pushInline(state, state.getLines(startLine + 1, closeLine, state.blkIndent, false).trim(), [startLine + 1, closeLine]);
    } else {
        const oldLineMax = state.lineMax;
        const oldParentType = state.parentType;
        state.lineMax = closeLine;
        state.parentType = 'root';
        state.md.block.tokenize(state, startLine + 1, closeLine);
        state.lineMax = oldLineMax;
        state.parentType = oldParentType;
    }
    pushTag(state, -1, closeHtml);

    state.line = closeLine + 1;
    return true;
}

export function mdInHtmlPlugin(md: any): void {
    md.block.ruler.before('html_block', 'mkdocs_md_in_html', mdInHtmlRule, {
        alt: ['paragraph', 'reference', 'blockquote']
    });

    const renderTag = (tokens: any[], idx: number) => `${tokens[idx].content}\n`;
    md.renderer.rules['md_in_html_open'] = renderTag;
    md.renderer.rules['md_in_html_close'] = renderTag;
}
