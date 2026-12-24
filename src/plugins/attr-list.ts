/**
 * markdown-it plugin for Python-Markdown attribute lists.
 *
 * Supports:
 *   [Button](page.md){ .md-button }        — inline elements (links, images, code, emphasis)
 *   ## Heading { #id .class }              — headings and table cells
 *   Paragraph                              — paragraphs and tight list items
 *   { .class key="value" }
 *
 * A list needs at least one class, id or key=value pair, so that plain text
 * in braces such as `{name}` is left alone.
 */

type Attr = [name: string, value: string];

const ITEM_RE = /\s*(?:([A-Za-z_:][\w:.-]*)=(?:"([^"]*)"|'([^']*)'|([^\s"'=}]+))|([.#]?[A-Za-z_][\w:-]*))(?=\s|$)/y;
const INLINE_RE = /\{:?[ ]*([^}\n ][^}\n]*?)[ ]*\}/y;
const TRAILING_LINE_RE = /\n[ ]*\{:?[ ]*([^}\n ][^\n]*?)[ ]*\}[ ]*$/;
const TRAILING_RE = /[ ]+\{:?[ ]*([^}\n ][^\n]*?)[ ]*\}[ ]*$/;
const WHOLE_RE = /^\{:?[ ]*([^}\n ][^\n]*?)[ ]*\}[ ]*$/;

/** Parses the text between the braces, or returns null if it is not an attribute list. */
export function parseAttrs(source: string): Attr[] | null {
    const text = source.trim();
    const attrs: Attr[] = [];
    let explicit = false;

    ITEM_RE.lastIndex = 0;
    while (ITEM_RE.lastIndex < text.length) {
        const match = ITEM_RE.exec(text);
        if (!match) return null;

        const [, key, doubleQuoted, singleQuoted, bare, word] = match;
        if (key) {
            attrs.push([key, doubleQuoted ?? singleQuoted ?? bare]);
            explicit = true;
        } else if (word.startsWith('.')) {
            attrs.push(['class', word.slice(1)]);
            explicit = true;
        } else if (word.startsWith('#')) {
            attrs.push(['id', word.slice(1)]);
            explicit = true;
        } else {
            attrs.push([word, word]);
        }
    }

    return explicit ? attrs : null;
}

function applyAttrs(token: any, attrs: Attr[]): void {
    for (const [name, value] of attrs) {
        if (name === 'class') token.attrJoin(name, value);
        else token.attrSet(name, value);
    }
}

// --- Inline elements ---

function inlineRule(state: any, silent: boolean): boolean {
    if (state.src.charCodeAt(state.pos) !== 0x7B /* { */ || state.pos === 0) return false;
    if (/\s/.test(state.src[state.pos - 1])) return false;

    INLINE_RE.lastIndex = state.pos;
    const match = INLINE_RE.exec(state.src);
    if (!match || state.pos + match[0].length > state.posMax) return false;

    const attrs = parseAttrs(match[1]);
    if (!attrs) return false;

    if (!silent) {
        const token = state.push('attr_list', '', 0);
        token.content = match[0];
        token.meta = { attrs };
    }
    state.pos += match[0].length;
    return true;
}

/** Finds the element that ends right before `idx`, skipping the empty text tokens left by emphasis. */
function findInlineTarget(tokens: any[], idx: number): any | null {
    let i = idx - 1;
    while (i >= 0 && tokens[i].type === 'text' && tokens[i].content === '') i--;
    if (i < 0) return null;

    const token = tokens[i];
    if (token.type === 'image' || token.type === 'code_inline') return token;
    if (token.nesting !== -1) return null;

    let depth = 0;
    for (; i >= 0; i--) {
        depth -= tokens[i].nesting;
        if (depth === 0) return tokens[i];
    }
    return null;
}

function applyInlineAttrs(Token: any, tokens: any[]): any[] {
    const result: any[] = [];
    for (const token of tokens) {
        if (token.children && token.children.length > 0) {
            token.children = applyInlineAttrs(Token, token.children);
        }
        if (token.type === 'attr_list') {
            const target = findInlineTarget(result, result.length);
            if (target) {
                applyAttrs(target, token.meta.attrs);
                continue;
            }
            const text = new Token('text', '', 0);
            text.content = token.content;
            text.level = token.level;
            result.push(text);
            continue;
        }
        result.push(token);
    }
    return result;
}

function inlineCoreRule(state: any): void {
    for (const token of state.tokens) {
        if (token.type === 'inline' && token.children) {
            token.children = applyInlineAttrs(state.Token, token.children);
        }
    }
}

// --- Block elements ---

function takeTrailing(inline: any, re: RegExp): Attr[] | null {
    const match = inline.content.match(re);
    const attrs = match && parseAttrs(match[1]);
    if (!attrs) return null;
    inline.content = inline.content.slice(0, match.index);
    return attrs;
}

/** A list directly below a fence can't be part of it, so the fence is wrapped in a div. */
function wrapFence(state: any, paragraphIdx: number): boolean {
    const tokens = state.tokens;
    const fence = tokens[paragraphIdx - 1];
    const paragraph = tokens[paragraphIdx];
    if (fence?.type !== 'fence' || fence.map?.[1] !== paragraph.map?.[0]) return false;

    const match = tokens[paragraphIdx + 1].content.match(WHOLE_RE);
    const attrs = match && parseAttrs(match[1]);
    if (!attrs) return false;

    const open = new state.Token('attr_wrapper_open', 'div', 1);
    open.block = true;
    applyAttrs(open, attrs);
    const close = new state.Token('attr_wrapper_close', 'div', -1);
    close.block = true;
    tokens.splice(paragraphIdx - 1, 4, open, fence, close);
    return true;
}

function blockCoreRule(state: any): void {
    const tokens = state.tokens;
    for (let i = 1; i < tokens.length; i++) {
        if (tokens[i].type !== 'inline') continue;
        const open = tokens[i - 1];

        if (open.type === 'heading_open' || open.type === 'th_open' || open.type === 'td_open') {
            const attrs = takeTrailing(tokens[i], TRAILING_RE);
            if (attrs) applyAttrs(open, attrs);
        } else if (open.type === 'paragraph_open') {
            if (wrapFence(state, i - 1)) continue;
            const attrs = takeTrailing(tokens[i], TRAILING_LINE_RE);
            if (!attrs) continue;
            // Paragraphs in tight lists are not rendered, so the list item gets the attributes
            const target = open.hidden && tokens[i - 2]?.type === 'list_item_open' ? tokens[i - 2] : open;
            applyAttrs(target, attrs);
        }
    }
}

export function attrListPlugin(md: any): void {
    md.inline.ruler.push('mkdocs_attr_list', inlineRule);
    md.core.ruler.before('inline', 'mkdocs_attr_list_block', blockCoreRule);
    md.core.ruler.after('inline', 'mkdocs_attr_list_inline', inlineCoreRule);
}
