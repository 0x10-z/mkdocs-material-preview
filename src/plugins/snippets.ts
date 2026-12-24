/**
 * markdown-it plugin for PyMdown Snippets, which include other files.
 *
 *   --8<-- "file.md"
 *   --8<-- "file.py:3:5"
 *   --8<-- "file.py:section"
 *
 *   --8<--
 *   one.md
 *   two.md
 *   --8<--
 *
 * Files are only read from the project directories (see `Project.readSnippet`).
 * A snippet that can't be read is left as text.
 */

import { ensureEnv, getLine } from './block-utils';
import { Project } from '../project';

const LINE_RE = /^([ \t]*)-+8<-+[ \t]+(?:"([^"]+)"|'([^']+)')[ \t]*$/;
const MARKER_RE = /^-+8<-+[ \t]*$/;
const MAX_DEPTH = 8;

export function snippetsPlugin(md: any, project: Project): void {
    /** Parses Markdown into tokens that share the footnotes and abbreviations of the page. */
    function parseInto(state: any, content: string, line: number): void {
        const tokens: any[] = [];
        state.env.mkdocsSnippetDepth = (state.env.mkdocsSnippetDepth ?? 0) + 1;
        if (state.env.mkdocsSnippetDepth <= MAX_DEPTH) md.block.parse(content, md, state.env, tokens);
        state.env.mkdocsSnippetDepth--;
        for (const token of tokens) {
            // All lines of the snippet correspond to the line that includes it
            if (token.map) token.map = [line, line + 1];
            token.level += state.level ?? 0;
            state.tokens.push(token);
        }
    }

    function snippetRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
        if (state.sCount[startLine] - state.blkIndent >= 4) return false;
        const text = getLine(state, startLine);

        let end = startLine + 1;
        const files: string[] = [];
        const match = text.match(LINE_RE);
        if (match) {
            files.push(match[2] ?? match[3]);
        } else if (MARKER_RE.test(text)) {
            while (end < endLine && !MARKER_RE.test(getLine(state, end))) {
                const file = getLine(state, end).trim();
                if (file && !file.startsWith(';')) files.push(file);
                end++;
            }
            if (end >= endLine) return false;
            end++;
        }
        if (files.length === 0) return false;

        const contents = files.map(file => project.readSnippet(file));
        if (contents.some(content => content === null)) return false;
        if (silent) return true;

        parseInto(state, contents.join('\n\n'), startLine);
        state.line = end;
        return true;
    }

    function expandCode(content: string, depth = 0): string {
        if (depth > MAX_DEPTH || !content.includes('8<')) return content;
        return content.split('\n').map(line => {
            const match = line.match(LINE_RE);
            const snippet = match && project.readSnippet(match[2] ?? match[3]);
            if (match && typeof snippet === 'string') {
                return expandCode(snippet, depth + 1).split('\n').map(part => part && match[1] + part).join('\n');
            }
            // A semicolon escapes the marker
            return line.replace(/^(\s*);(-+8<-+)/, '$1$2');
        }).join('\n');
    }

    ensureEnv(md);
    md.block.ruler.before('fence', 'mkdocs_snippet', snippetRule, { alt: ['paragraph'] });
    md.core.ruler.after('block', 'mkdocs_snippet_code', (state: any) => {
        for (const token of state.tokens) {
            if (token.type === 'fence') token.content = expandCode(token.content);
        }
        for (const file of project.autoAppend) {
            const content = project.readSnippet(file);
            if (content) parseInto(state, content, state.src.split('\n').length - 1);
        }
    });
}
