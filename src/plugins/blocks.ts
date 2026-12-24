/**
 * markdown-it plugin for PyMdown blocks, the generic syntax of PyMdown Extensions.
 *
 *   /// note | Title
 *   Content
 *   ///
 *
 *   /// details | Title
 *       type: warning
 *       open: true
 *
 *   Content
 *   ///
 *
 * Supports admonitions, `details`, `tab`, `html` and `define`; `caption` has its own plugin.
 * Blocks nest if the outer one uses more slashes.
 */

import { applyAttrs, ensureEnv, getLine, parseSelector, pushInline, tokenizeRange } from './block-utils';
import { pushAdmonition } from './admonition';
import { pushTabs, TabInfo } from './content-tabs';
import { Project } from '../project';

const HEADER_RE = /^(\/{3,})[ ]*([\w-]+)[ ]*(?:\|[ ]*(.*?)[ ]*)?$/;
const OPTION_RE = /^([\w-]+):[ ]*(.*)$/;
const INLINE_TAGS = new Set(['span', 'a', 'b', 'i', 'em', 'strong', 'small', 'mark', 'kbd', 'code', 'p']);
const ADMONITIONS = new Set([
    'note', 'abstract', 'summary', 'tldr', 'info', 'todo', 'tip', 'hint', 'important', 'success', 'check', 'done',
    'question', 'help', 'faq', 'warning', 'caution', 'attention', 'failure', 'fail', 'missing', 'danger', 'error',
    'bug', 'example', 'quote', 'cite',
]);

export interface Block {
    name: string;
    argument: string;
    options: Map<string, string>;
    contentStart: number;
    contentEnd: number;
    nextLine: number;
}

export function parseBlock(state: any, startLine: number, endLine: number): Block | null {
    if (state.sCount[startLine] - state.blkIndent >= 4) return null;
    const header = getLine(state, startLine).match(HEADER_RE);
    if (!header) return null;

    const options = new Map<string, string>();
    let contentStart = startLine + 1;
    while (contentStart < endLine && !state.isEmpty(contentStart) && state.sCount[contentStart] - state.blkIndent >= 4) {
        const option = getLine(state, contentStart).match(OPTION_RE);
        if (!option) break;
        options.set(option[1], option[2].trim().replace(/^(["'])(.*)\1$/, '$2'));
        contentStart++;
    }

    let contentEnd = contentStart;
    while (contentEnd < endLine && getLine(state, contentEnd).trim() !== header[1]) contentEnd++;
    return {
        name: header[2].toLowerCase(),
        argument: header[3] ?? '',
        options,
        contentStart,
        contentEnd,
        nextLine: Math.min(contentEnd + 1, endLine),
    };
}

/** Reads the `attrs: {id: x, class: 'y z'}` option. */
export function blockAttrs(block: Block): [string, string][] {
    const attrs = block.options.get('attrs') ?? '';
    return [...attrs.matchAll(/([\w:-]+):[ ]*(?:"([^"]*)"|'([^']*)'|([^,}]+))/g)]
        .map(([, key, doubleQuoted, singleQuoted, bare]) => [key, doubleQuoted ?? singleQuoted ?? bare.trim()]);
}

const isTrue = (value?: string) => value?.toLowerCase() === 'true';

function pushTabBlocks(state: any, first: Block, startLine: number, endLine: number): number {
    const tabs: TabInfo[] = [];
    let block: Block | null = first;
    let nextLine = startLine;
    while (block?.name === 'tab' && (tabs.length === 0 || !isTrue(block.options.get('new')))) {
        tabs.push({
            title: block.argument,
            selected: isTrue(block.options.get('select')),
            contentStart: block.contentStart,
            contentEnd: block.contentEnd,
        });
        nextLine = block.nextLine;
        let line = nextLine;
        while (line < endLine && state.isEmpty(line)) line++;
        block = line < endLine ? parseBlock(state, line, endLine) : null;
    }
    pushTabs(state, tabs, state.blkIndent, [startLine, nextLine]);
    return nextLine;
}

/** Paragraphs become terms, and list items become definitions. */
function pushDefinitions(state: any, block: Block): void {
    const first = state.tokens.length;
    const { level } = state;
    tokenizeRange(state, block.contentStart, block.contentEnd);
    const content = state.tokens.splice(first).filter((token: any) => {
        if (token.level === level && token.type.startsWith('bullet_list_')) return false;
        const isTerm = token.level === level && token.type.startsWith('paragraph_');
        const isDefinition = token.level === level + 1 && token.type.startsWith('list_item_');
        if (isTerm || isDefinition) {
            token.tag = isTerm ? 'dt' : 'dd';
            token.type = `${token.tag}_${token.nesting === 1 ? 'open' : 'close'}`;
        }
        return true;
    });
    state.tokens.push(...content);
}

function blockRule(project: Project, state: any, startLine: number, endLine: number, silent: boolean): boolean {
    const block = parseBlock(state, startLine, endLine);
    if (!block) return false;

    const { name, argument, options, contentStart, contentEnd } = block;
    const map: [number, number] = [startLine, block.nextLine];
    const pushContent = () => tokenizeRange(state, contentStart, contentEnd);
    const isType = ADMONITIONS.has(name) || project.blockTypes.has(name);

    if (name === 'admonition' || name === 'details' || isType) {
        if (silent) return true;
        const type = options.get('type') || (isType ? name : '');
        const defaultTitle = type || (name === 'details' ? 'Details' : '');
        const open = pushAdmonition(state, {
            classes: (type || 'note').split(/\s+/),
            title: argument || defaultTitle.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
            collapsible: name === 'details',
            expanded: isTrue(options.get('open')),
            map,
        }, pushContent);
        applyAttrs(open, blockAttrs(block));
    } else if (name === 'tab' && argument) {
        if (silent) return true;
        state.line = pushTabBlocks(state, block, startLine, endLine);
        return true;
    } else if (name === 'html' && state.md.options.html) {
        const selector = argument.match(/^([A-Za-z][\w-]*)(.*)$/);
        const attrs = selector && parseSelector(selector[2]);
        if (!attrs) return false;
        if (silent) return true;

        const tag = selector[1].toLowerCase();
        const open = state.push('block_html_open', tag, 1);
        open.block = true;
        open.map = map;
        applyAttrs(open, [...attrs, ...blockAttrs(block)]);
        if (INLINE_TAGS.has(tag)) {
            pushInline(state, state.getLines(contentStart, contentEnd, state.blkIndent, false).trim(), map);
        } else {
            pushContent();
        }
        state.push('block_html_close', tag, -1).block = true;
    } else if (name === 'define') {
        if (silent) return true;
        const open = state.push('dl_open', 'dl', 1);
        open.block = true;
        open.map = map;
        applyAttrs(open, blockAttrs(block));
        pushDefinitions(state, block);
        state.push('dl_close', 'dl', -1).block = true;
    } else {
        return false;
    }

    state.line = block.nextLine;
    return true;
}

export function blocksPlugin(md: any, project: Project): void {
    ensureEnv(md);
    md.block.ruler.before('fence', 'mkdocs_block', blockRule.bind(null, project), {
        alt: ['paragraph', 'reference', 'blockquote', 'list']
    });
}
