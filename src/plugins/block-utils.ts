/** Helpers shared by the block-level plugins. */

/** Where a text line would start a new block, so it can't continue the previous paragraph. */
const BLOCK_START_RE = /^(?:\[\^|\*\[|:\s|#|>|[-*+]\s|\d+[.)]\s|`{3}|~{3}|!{3}|\?{3}|={3}|\/{3}|<)/;

/** Makes `state.env` an object even if the caller of `md.parse` gave none. */
export function ensureEnv(md: any): void {
    md.core.ruler.before('normalize', 'mkdocs_env', (state: any) => {
        state.env = state.env ?? {};
    });
}

export function getLine(state: any, line: number): string {
    return state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
}

/** Tokenizes the lines in [start, end) as nested content. */
export function tokenizeRange(state: any, start: number, end: number, indent: number = state.blkIndent): void {
    const { lineMax, blkIndent, parentType } = state;
    // Paragraphs read up to lineMax, so it must match the end of the content
    state.lineMax = end;
    state.blkIndent = indent;
    state.parentType = 'root';
    state.md.block.tokenize(state, start, end);
    state.lineMax = lineMax;
    state.blkIndent = blkIndent;
    state.parentType = parentType;
}

/** Like tokenizeRange, for content that starts after a marker of `markerLength` characters in the first line. */
export function tokenizeItem(state: any, start: number, end: number, markerLength: number, indent: number): void {
    const { [start]: bMark } = state.bMarks;
    const { [start]: tShift } = state.tShift;
    const { [start]: sCount } = state.sCount;
    state.bMarks[start] = state.skipSpaces(bMark + tShift + markerLength);
    state.tShift[start] = 0;
    state.sCount[start] = indent;
    tokenizeRange(state, start, end, indent);
    state.bMarks[start] = bMark;
    state.tShift[start] = tShift;
    state.sCount[start] = sCount;
}

/** Returns the line after an item whose content is indented, allowing lazy paragraph lines. */
export function findItemEnd(state: any, start: number, endLine: number, indent: number): number {
    let end = start + 1;
    for (let line = start + 1; line < endLine; line++) {
        if (state.isEmpty(line)) continue;
        const lazy = line === end && !BLOCK_START_RE.test(getLine(state, line));
        if (state.sCount[line] < indent && !lazy) break;
        end = line + 1;
    }
    return end;
}

export function pushInline(state: any, content: string, map?: [number, number]): any {
    const token = state.push('inline', '', 0);
    token.content = content;
    token.children = [];
    if (map) token.map = map;
    return token;
}

/** Finds the token that closes the one at `openIdx`. */
export function findClose(tokens: any[], openIdx: number): number {
    for (let i = openIdx + 1; i < tokens.length; i++) {
        if (tokens[i].nesting === -1 && tokens[i].level === tokens[openIdx].level) return i;
    }
    return -1;
}

/** Parses a CSS-like selector such as `.class#id[key="value"]` into attributes. */
export function parseSelector(source: string): [string, string][] | null {
    const attrs: [string, string][] = [];
    const re = /\.([\w-]+)|#([\w:-]+)|\[([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/y;
    while (re.lastIndex < source.length) {
        const match = re.exec(source);
        if (!match) return null;
        const [, className, id, key, doubleQuoted, singleQuoted, bare] = match;
        if (className) attrs.push(['class', className]);
        else if (id) attrs.push(['id', id]);
        else attrs.push([key, doubleQuoted ?? singleQuoted ?? bare ?? key]);
    }
    return attrs;
}

export function applyAttrs(token: any, attrs: [string, string][]): void {
    for (const [name, value] of attrs) {
        if (name === 'class') token.attrJoin(name, value);
        else token.attrSet(name, value);
    }
}
