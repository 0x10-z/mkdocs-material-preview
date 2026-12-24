/**
 * markdown-it plugin for footnotes.
 *
 *   Text[^1]
 *
 *   [^1]: Footnote, which can have more
 *
 *       paragraphs indented by 4 spaces.
 */

import { ensureEnv, findClose, findItemEnd, getLine, tokenizeItem } from './block-utils';

const DEFINITION_RE = /^\[\^([^\]\s]+)\]:/;
const REFERENCE_RE = /\[\^([^\]\s]+)\]/y;

function definitionRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    const match = getLine(state, startLine).match(DEFINITION_RE);
    if (!match) return false;
    if (silent) return true;

    const indent = state.sCount[startLine] + 4;
    const end = findItemEnd(state, startLine, endLine, indent);

    (state.env.mkdocsFootnotes ??= new Set()).add(match[1]);
    const open = state.push('footnote_open', 'li', 1);
    open.block = true;
    open.meta = { label: match[1] };
    open.map = [startLine, end];
    tokenizeItem(state, startLine, end, match[0].length, indent);
    state.push('footnote_close', 'li', -1).block = true;

    state.line = end;
    return true;
}

function referenceRule(state: any, silent: boolean): boolean {
    REFERENCE_RE.lastIndex = state.pos;
    const match = REFERENCE_RE.exec(state.src);
    if (!match || !state.env?.mkdocsFootnotes?.has(match[1])) return false;
    if (!silent) state.push('footnote_ref', '', 0).meta = { label: match[1] };
    state.pos += match[0].length;
    return true;
}

/** Numbers the footnotes in order of reference and moves them to the end of the document. */
function footnotesCoreRule(state: any): void {
    if (!state.env.mkdocsFootnotes) return;

    const definitions = new Map<string, any[]>();
    const body: any[] = [];
    for (let i = 0; i < state.tokens.length; i++) {
        const token = state.tokens[i];
        if (token.type !== 'footnote_open') {
            body.push(token);
            continue;
        }
        const close = findClose(state.tokens, i);
        if (!definitions.has(token.meta.label)) {
            definitions.set(token.meta.label, state.tokens.slice(i, close + 1));
        }
        i = close;
    }

    const references = new Map<string, number>();
    const order: string[] = [];
    const visit = (tokens: any[]) => {
        for (const token of tokens) {
            if (token.type === 'footnote_ref') {
                const { label } = token.meta;
                if (!references.has(label)) order.push(label);
                const count = (references.get(label) ?? 0) + 1;
                references.set(label, count);
                token.meta = { label, number: order.indexOf(label) + 1, count };
            }
            if (token.children) visit(token.children);
        }
    };
    visit(body);
    // Footnotes can reference other footnotes, so the list grows while it is visited
    for (let i = 0; i < order.length; i++) visit(definitions.get(order[i]) ?? []);
    for (const label of definitions.keys()) {
        if (!references.has(label)) order.push(label);
    }

    const block = (type: string, nesting: number) => {
        const token = new state.Token(type, '', nesting);
        token.block = true;
        return token;
    };
    const list = order.flatMap(label => {
        const tokens = definitions.get(label);
        if (!tokens) return [];

        const backref = new state.Token('footnote_backref', '', 0);
        backref.meta = { label, count: references.get(label) ?? 0 };
        const last = tokens[tokens.length - 2];
        if (last?.type === 'paragraph_close') {
            tokens[tokens.length - 3].children.push(backref);
        } else {
            tokens.splice(tokens.length - 1, 0, backref);
        }
        return tokens;
    });
    state.tokens = [...body, block('footnotes_open', 1), ...list, block('footnotes_close', -1)];
}

export function footnotesPlugin(md: any): void {
    ensureEnv(md);
    md.block.ruler.before('reference', 'mkdocs_footnote', definitionRule, { alt: ['paragraph'] });
    md.inline.ruler.before('link', 'mkdocs_footnote_ref', referenceRule);
    md.core.ruler.push('mkdocs_footnotes', footnotesCoreRule);

    const { escapeHtml } = md.utils;
    const refId = (label: string, count: number) => `fnref${count > 1 ? count : ''}:${escapeHtml(label)}`;
    const { rules } = md.renderer;

    rules['footnote_ref'] = (tokens: any[], idx: number) => {
        const { label, number, count } = tokens[idx].meta;
        return `<sup id="${refId(label, count)}"><a class="footnote-ref" href="#fn:${escapeHtml(label)}">${number}</a></sup>`;
    };
    rules['footnote_backref'] = (tokens: any[], idx: number) => {
        const { label, count } = tokens[idx].meta;
        let html = '';
        for (let i = 1; i <= count; i++) {
            html += ` <a class="footnote-backref" href="#${refId(label, i)}" title="Jump back to the text">↩</a>`;
        }
        return html;
    };
    rules['footnotes_open'] = () => '<div class="footnote">\n<hr>\n<ol>\n';
    rules['footnotes_close'] = () => '</ol>\n</div>\n';
    rules['footnote_open'] = (tokens: any[], idx: number) => `<li id="fn:${escapeHtml(tokens[idx].meta.label)}">\n`;
    rules['footnote_close'] = () => '</li>\n';
}
