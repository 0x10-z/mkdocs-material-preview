/**
 * markdown-it plugin for syntax that is only rendered if the project enables it,
 * because it changes the meaning of plain text: smart symbols and math delimiters.
 * Also highlights inline code such as `#!python range()`.
 */

import { getLine } from './block-utils';
import { Project } from '../project';

// --- Smart symbols ---

const FRACTIONS: Record<string, string> = {
    '1/4': '¼', '1/2': '½', '3/4': '¾', '1/3': '⅓', '2/3': '⅔', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗',
    '4/5': '⅘', '1/6': '⅙', '5/6': '⅚', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞',
};
const SYMBOLS: Record<string, string> = {
    '(tm)': '™', '(c)': '©', '(r)': '®', '+/-': '±', '=/=': '≠', 'c/o': '℅', '<-->': '↔', '-->': '→', '<--': '←',
};
const SYMBOLS_RE = /\((?:tm|c|r)\)|\+\/-|=\/=|\bc\/o\b|<-->|(?<!-)-->|<--(?!-)|(?<![\d/])[1-57]\/[2-68](?![\d/])/g;
const ORDINAL_RE = /\b((?:[1-9]\d*)?(?:1[123](?=th)|1(?=st)|2(?=nd)|3(?=rd)|[04-9](?=th)))(st|nd|rd|th)\b/;

function smartSymbolsRule(state: any): void {
    for (const block of state.tokens) {
        if (block.type !== 'inline') continue;
        block.children = block.children.flatMap((token: any) => {
            if (token.type !== 'text') return [token];
            token.content = token.content.replace(SYMBOLS_RE, (match: string) => SYMBOLS[match] ?? FRACTIONS[match] ?? match);

            const parts = token.content.split(new RegExp(ORDINAL_RE, 'g'));
            if (parts.length === 1) return [token];
            // Each match adds two groups: the number and its suffix
            return parts.flatMap((part: string, i: number) => {
                const text = new state.Token('text', '', 0);
                text.content = part;
                if (i % 3 !== 2) return part ? [text] : [];
                return [new state.Token('sup_open', 'sup', 1), text, new state.Token('sup_close', 'sup', -1)];
            });
        });
    }
}

// --- Math ---

function mathInlineRule(state: any, silent: boolean): boolean {
    if (!state.src.startsWith('\\(', state.pos)) return false;
    const end = state.src.indexOf('\\)', state.pos + 2);
    if (end < 0 || end + 2 > state.posMax || !state.src.slice(state.pos + 2, end).trim()) return false;
    if (!silent) {
        const token = state.push('mkdocs_math_inline', 'math', 0);
        token.content = state.src.slice(state.pos + 2, end).trim();
    }
    state.pos = end + 2;
    return true;
}

function mathBlockRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    const match = getLine(state, startLine).match(/^\\(?:\[|begin\{([a-z]+\*?)\})/);
    if (!match) return false;

    const closing = match[1] ? `\\end{${match[1]}}` : '\\]';
    let line = startLine;
    while (line < endLine && !state.isEmpty(line) && !getLine(state, line).trimEnd().endsWith(closing)) line++;
    if (line >= endLine || state.isEmpty(line)) return false;
    if (silent) return true;

    const source = state.getLines(startLine, line + 1, state.blkIndent, false).trim();
    const token = state.push('mkdocs_math_block', 'math', 0);
    token.block = true;
    token.content = match[1] ? source : source.slice(2, -2).trim();
    token.map = [startLine, line + 1];
    state.line = line + 1;
    return true;
}

// --- Inline code highlighting ---

const INLINE_CODE_RE = /^(?:#!|:::)([\w+#.-]+)[ ]+(\S[\s\S]*)$/;

function inlineCodeRule(state: any): void {
    for (const block of state.tokens) {
        for (const token of block.type === 'inline' ? block.children : []) {
            const match = token.type === 'code_inline' && token.content.match(INLINE_CODE_RE);
            if (!match) continue;
            token.content = match[2];
            token.meta = { ...token.meta, lang: match[1] };
            token.attrJoin('class', `language-${match[1]}`);
        }
    }
}

export function smartTextPlugin(md: any, project: Project): void {
    const { rules } = md.renderer;

    md.core.ruler.push('mkdocs_smart_symbols', (state: any) => {
        if (project.smartSymbols) smartSymbolsRule(state);
    });

    md.inline.ruler.before('escape', 'mkdocs_math_inline', (state: any, silent: boolean) =>
        project.math && mathInlineRule(state, silent));
    md.block.ruler.before('fence', 'mkdocs_math_block', (state: any, start: number, end: number, silent: boolean) =>
        project.math && mathBlockRule(state, start, end, silent), { alt: ['paragraph'] });
    // VS Code renders math with these rules; without them, the source is shown
    rules['mkdocs_math_inline'] = (...args: any[]) =>
        rules['math_inline'] ? rules['math_inline'](...args) : md.utils.escapeHtml(`\\(${args[0][args[1]].content}\\)`);
    rules['mkdocs_math_block'] = (...args: any[]) =>
        rules['math_block'] ? rules['math_block'](...args) : `<p>${md.utils.escapeHtml(`\\[${args[0][args[1]].content}\\]`)}</p>\n`;

    md.core.ruler.push('mkdocs_inline_code', inlineCodeRule);
    const defaultCode = rules.code_inline;
    rules.code_inline = (tokens: any[], idx: number, options: any, env: any, self: any) => {
        const token = tokens[idx];
        const html = token.meta?.lang && options.highlight?.(token.content, token.meta.lang, '');
        if (!html || html.startsWith('<pre')) return defaultCode(tokens, idx, options, env, self);
        return `<code${self.renderAttrs(token)}>${html}</code>`;
    };
}
