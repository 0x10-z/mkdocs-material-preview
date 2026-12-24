/**
 * markdown-it plugin for Critic Markup.
 *
 *   {--deleted--} {++added++} {~~old~>new~~} {==highlighted==} {>>comment<<}
 *
 * Markers on their own line apply to all blocks in between.
 */

import { getLine, tokenizeRange } from './block-utils';

const TAGS: Record<string, string> = { '--': 'del', '++': 'ins', '==': 'mark' };

function parseInline(state: any, tag: string, start: number, end: number): void {
    state.push('critic_open', tag, 1).attrSet('class', 'critic');
    const { posMax } = state;
    state.pos = start;
    state.posMax = end;
    state.md.inline.tokenize(state);
    state.posMax = posMax;
    state.push('critic_close', tag, -1);
}

function inlineRule(state: any, silent: boolean): boolean {
    const { src, pos, posMax } = state;
    if (src[pos] !== '{') return false;
    const marker = src.slice(pos + 1, pos + 3);
    const closing = marker === '>>' ? '<<}' : `${marker}}`;
    if (!['--', '++', '==', '~~', '>>'].includes(marker)) return false;

    const start = pos + 3;
    const end = src.indexOf(closing, start);
    if (end <= start || end + 3 > posMax) return false;

    const arrow = marker === '~~' ? src.indexOf('~>', start) : -1;
    if (marker === '~~' && (arrow < 0 || arrow >= end)) return false;

    if (!silent) {
        if (marker === '>>') {
            const comment = state.push('critic_comment', '', 0);
            comment.content = src.slice(start, end).trim();
        } else if (marker === '~~') {
            parseInline(state, 'del', start, arrow);
            parseInline(state, 'ins', arrow + 2, end);
        } else {
            parseInline(state, TAGS[marker], start, end);
        }
    }
    state.pos = end + 3;
    return true;
}

function blockRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
    const match = getLine(state, startLine).match(/^\{(--|\+\+|==)\s*$/);
    if (!match) return false;

    let end = startLine + 1;
    while (end < endLine && getLine(state, end).trim() !== `${match[1]}}`) end++;
    if (end >= endLine) return false;
    if (silent) return true;

    const open = state.push('critic_block_open', TAGS[match[1]], 1);
    open.block = true;
    open.attrSet('class', 'critic block');
    open.map = [startLine, end + 1];
    tokenizeRange(state, startLine + 1, end);
    state.push('critic_block_close', TAGS[match[1]], -1).block = true;

    state.line = end + 1;
    return true;
}

export function criticPlugin(md: any): void {
    md.inline.ruler.before('emphasis', 'mkdocs_critic', inlineRule);
    md.block.ruler.before('fence', 'mkdocs_critic_block', blockRule, { alt: ['paragraph'] });
    md.renderer.rules['critic_comment'] = (tokens: any[], idx: number) =>
        `<span class="critic comment">${md.utils.escapeHtml(tokens[idx].content)}</span>`;
}
