/**
 * markdown-it plugin for definition lists and abbreviations.
 *
 *   Term
 *   :   Definition
 *
 *   The HTML specification.
 *
 *   *[HTML]: Hyper Text Markup Language
 */

import { ensureEnv, findItemEnd, getLine, pushInline, tokenizeItem } from './block-utils';

const DEFINITION_RE = /^:(?:[ ]{1,3}(?=\S)|\t)/;
const ABBR_RE = /^\*\[([^\]]+)\]:[ \t]*(.*)$/;

// --- Definition lists ---

function isDefinition(state: any, line: number, endLine: number): boolean {
    return line < endLine && state.sCount[line] - state.blkIndent < 4 && state.sCount[line] >= state.blkIndent &&
        DEFINITION_RE.test(getLine(state, line));
}

function skipBlank(state: any, line: number, endLine: number): number {
    while (line < endLine && state.isEmpty(line)) line++;
    return line;
}

/** Returns the line of the first definition if there are terms at `line`, or -1. */
function findTerms(state: any, line: number, endLine: number): number {
    let end = line;
    while (end < endLine && !state.isEmpty(end) && !isDefinition(state, end, endLine)) {
        if (state.sCount[end] < state.blkIndent || state.sCount[end] - state.blkIndent >= 4) return -1;
        end++;
    }
    if (end === line) return -1;
    // Only one blank line can separate terms and definitions
    const definition = end < endLine && state.isEmpty(end) ? end + 1 : end;
    return isDefinition(state, definition, endLine) ? definition : -1;
}

function startsOtherBlock(state: any, line: number, endLine: number): boolean {
    return state.md.block.ruler.getRules('paragraph').some((rule: any) => rule(state, line, endLine, true));
}

function definitionListRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
    if (silent) return false;
    // A comment can take the place of the term, as in the documentation of Material for MkDocs
    const previous = state.tokens[state.tokens.length - 1];
    const followsComment = previous?.type === 'html_block' && previous.level === state.level && /-->\s*$/.test(previous.content);
    let definition = followsComment && isDefinition(state, startLine, endLine) ? startLine : findTerms(state, startLine, endLine);
    if (definition < 0) return false;

    const open = state.push('dl_open', 'dl', 1);
    open.block = true;
    let line = startLine;

    while (definition >= 0) {
        for (; line < definition; line++) {
            if (state.isEmpty(line)) continue;
            state.push('dt_open', 'dt', 1).map = [line, line + 1];
            pushInline(state, getLine(state, line).trim(), [line, line + 1]);
            state.push('dt_close', 'dt', -1);
        }

        while (isDefinition(state, definition, endLine)) {
            const end = findItemEnd(state, definition, endLine, state.blkIndent + 4);
            const tight = definition > 0 && !state.isEmpty(definition - 1);

            const itemOpen = state.push('dd_open', 'dd', 1);
            itemOpen.block = true;
            itemOpen.map = [definition, end];
            const firstToken = state.tokens.length;
            tokenizeItem(state, definition, end, 1, state.blkIndent + 4);
            const last = state.tokens.length - 1;
            // Like in tight lists, a single paragraph is not wrapped in <p>
            if (tight && last === firstToken + 2 && state.tokens[last].type === 'paragraph_close') {
                state.tokens[firstToken].hidden = true;
                state.tokens[last].hidden = true;
            }
            state.push('dd_close', 'dd', -1).block = true;

            line = end;
            definition = skipBlank(state, end, endLine);
        }

        const next = skipBlank(state, line, endLine);
        definition = next < endLine && !startsOtherBlock(state, next, endLine) ? findTerms(state, next, endLine) : -1;
        if (definition >= 0) line = next;
    }

    state.push('dl_close', 'dl', -1).block = true;
    open.map = [startLine, line];
    state.line = line;
    return true;
}

// --- Abbreviations ---

function abbreviationRule(state: any, startLine: number, _endLine: number, silent: boolean): boolean {
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    const match = getLine(state, startLine).match(ABBR_RE);
    if (!match) return false;
    if (silent) return true;

    const abbreviations: Map<string, string> = state.env.mkdocsAbbreviations ??= new Map();
    abbreviations.set(match[1].trim(), match[2].trim());
    state.line = startLine + 1;
    return true;
}

function abbreviationCoreRule(state: any): void {
    const abbreviations: Map<string, string> | undefined = state.env.mkdocsAbbreviations;
    if (!abbreviations) return;

    const names = [...abbreviations.keys()]
        .filter(name => name && abbreviations.get(name))
        .sort((a, b) => b.length - a.length)
        .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (names.length === 0) return;
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])(${names.join('|')})(?![\\p{L}\\p{N}_])`, 'u');

    for (const block of state.tokens) {
        if (block.type !== 'inline') continue;
        block.children = block.children.flatMap((token: any) => {
            if (token.type !== 'text' || !re.test(token.content)) return [token];
            // Splitting by a pattern with one group leaves the matches at odd positions
            return token.content.split(new RegExp(re, 'gu')).flatMap((part: string, i: number) => {
                if (!part) return [];
                const text = new state.Token('text', '', 0);
                text.content = part;
                if (i % 2 === 0) return [text];
                const open = new state.Token('abbr_open', 'abbr', 1);
                open.attrs = [['title', abbreviations.get(part)]];
                return [open, text, new state.Token('abbr_close', 'abbr', -1)];
            });
        });
    }
}

export function definitionsPlugin(md: any): void {
    ensureEnv(md);
    md.block.ruler.before('paragraph', 'mkdocs_definition_list', definitionListRule);
    md.block.ruler.before('reference', 'mkdocs_abbreviation', abbreviationRule, { alt: ['paragraph'] });
    md.core.ruler.push('mkdocs_abbreviations', abbreviationCoreRule);
}
