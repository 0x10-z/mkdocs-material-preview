/**
 * markdown-it plugin for Material for MkDocs caption blocks.
 *
 * Syntax:
 *   ![image](path.png)
 *   /// caption
 *   Caption text
 *   ///
 *
 *   /// figure-caption          — numbered: "Figure 1."
 *   /// table-caption | 7       — numbered by hand: "Table 7."
 *   /// caption | <             — above the block
 *   /// figure-caption | ^1     — one level deeper: "Figure 1.1."
 *   /// caption | #id.class
 *
 * Wraps the preceding block element in <figure> and adds a <figcaption>.
 */

import { applyAttrs, parseSelector, pushInline } from './block-utils';
import { blockAttrs, parseBlock } from './blocks';

const PREFIXES: Record<string, string> = { 'figure-caption': 'Figure', 'table-caption': 'Table' };

interface CaptionMeta {
    type: string;
    above: boolean;
    number?: string;
    depth: number;
    attrs: [string, string][];
}

function parseArgument(type: string, argument: string): CaptionMeta | null {
    const meta: CaptionMeta = { type, above: false, depth: 0, attrs: [] };
    for (const part of argument.split(/\s+(?![^[]*\])/).filter(Boolean)) {
        if (part === '<' || part === '>') {
            meta.above = part === '<';
        } else if (/^\^\d+$/.test(part)) {
            meta.depth = parseInt(part.slice(1), 10);
        } else if (/^\d+(\.\d+)*$/.test(part)) {
            meta.number = part;
        } else {
            const attrs = parseSelector(part);
            if (!attrs) return null;
            meta.attrs.push(...attrs);
        }
    }
    return meta;
}

function captionRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
    const block = parseBlock(state, startLine, endLine);
    if (!block || (block.name !== 'caption' && !(block.name in PREFIXES))) return false;
    const meta = parseArgument(block.name, block.argument);
    if (!meta) return false;

    if (silent) return true;

    meta.attrs.push(...blockAttrs(block));
    const text = state.getLines(block.contentStart, block.contentEnd, state.blkIndent, false).trim();

    const tokenOpen = state.push('caption_open', 'figcaption', 1);
    tokenOpen.block = true;
    tokenOpen.meta = meta;
    if (text) pushInline(state, text);
    state.push('caption_close', 'figcaption', -1).block = true;

    state.line = block.nextLine;
    return true;
}

/** Finds the opening token of the block right before `idx`, or -1. */
function findPrecedingBlockStart(tokens: any[], idx: number): number {
    const last = tokens[idx - 1];
    if (!last || last.nesting === 1) return -1;
    if (last.nesting === 0) return idx - 1;

    let i = idx - 2;
    while (i >= 0 && !(tokens[i].nesting === 1 && tokens[i].level === last.level)) i--;
    return i;
}

/** Returns the next number for a caption type, such as "2" or "2.1". */
function nextNumber(counters: Map<string, number[]>, { type, depth }: CaptionMeta): string {
    const counter = counters.get(type) ?? [];
    counters.set(type, counter);
    while (counter.length <= depth) counter.push(counter.length < depth ? 1 : 0);
    counter.length = depth + 1;
    counter[depth]++;
    return counter.join('.');
}

function captionCoreRule(state: any): void {
    const { tokens } = state;
    const counters = new Map<string, number[]>();

    for (let i = 0; i < tokens.length; i++) {
        if (tokens[i].type !== 'caption_open') continue;
        const meta: CaptionMeta = tokens[i].meta;
        const close = tokens.findIndex((token: any, idx: number) => idx > i && token.type === 'caption_close');

        const figureOpen = new state.Token('figure_open', 'figure', 1);
        figureOpen.block = true;
        const figureClose = new state.Token('figure_close', 'figure', -1);
        figureClose.block = true;

        const prefix = PREFIXES[meta.type];
        if (prefix) {
            const number = meta.number ?? nextNumber(counters, meta);
            tokens[i].meta = { ...meta, prefix: `${prefix} ${number}.` };
            figureOpen.attrSet('id', `__${meta.type}_${number.replace(/\./g, '_')}`);
        }
        applyAttrs(figureOpen, meta.attrs);

        const start = findPrecedingBlockStart(tokens, i);
        const content = start < 0 ? [] : tokens.slice(start, i);
        const caption = tokens.slice(i, close + 1);
        const figure = [figureOpen, ...(meta.above ? [...caption, ...content] : [...content, ...caption]), figureClose];
        tokens.splice(i - content.length, content.length + caption.length, ...figure);
        i += 1 + caption.length;
    }
}

export function captionPlugin(md: any): void {
    md.block.ruler.before('fence', 'mkdocs_caption', captionRule, {
        alt: ['paragraph', 'reference', 'blockquote', 'list']
    });

    md.core.ruler.push('mkdocs_caption_figure', captionCoreRule);

    md.renderer.rules['figure_open'] = (tokens: any[], idx: number, _options: any, _env: any, self: any) =>
        `<figure${self.renderAttrs(tokens[idx])}>\n`;
    md.renderer.rules['figure_close'] = () => '</figure>\n';
    md.renderer.rules['caption_open'] = (tokens: any[], idx: number) => {
        const { prefix, above } = tokens[idx].meta;
        return `<figcaption${above ? ' class="above"' : ''}>` +
            (prefix ? `<span class="caption-prefix">${prefix}</span> ` : '');
    };
    md.renderer.rules['caption_close'] = () => '</figcaption>\n';
}
