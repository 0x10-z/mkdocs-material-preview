/**
 * What the preview needs to know about the MkDocs or Zensical project.
 *
 * Some syntax is ambiguous, for example `(c)` or `\(x\)`, so it is only rendered
 * when the configuration file of the project enables it.
 */

import * as fs from 'fs';
import * as path from 'path';

const MAX_SNIPPET_SIZE = 1024 * 1024;

export class Project {
    smartSymbols = false;
    math = false;
    linkedTabs = false;
    /** Names of the admonition blocks added by the project, such as `/// version-added`. */
    readonly blockTypes = new Set<string>();
    /** Directories that snippets are read from. Nothing outside them is read. */
    snippetRoots: string[] = [];
    /** Snippets added to the end of every page, usually a glossary. */
    autoAppend: string[] = [];
    /** Files included so far, to refresh the preview when they change. */
    readonly included = new Set<string>();

    /** Adds the settings of a `mkdocs.yml` or `zensical.toml` file in `dir`. */
    addConfig(text: string, dir: string): void {
        const config = text.replace(/^\s*#.*$/gm, '');
        this.smartSymbols ||= config.includes('pymdownx.smartsymbols');
        this.math ||= config.includes('pymdownx.arithmatex');
        this.linkedTabs ||= config.includes('content.tabs.link');
        for (const extension of config.split(/(?=pymdownx\.)/)) {
            if (!/^pymdownx\.blocks\.(admonition|details)\b/.test(extension)) continue;
            readList(extension, 'types').forEach(type => this.blockTypes.add(type.toLowerCase()));
        }
        this.autoAppend.push(...readList(config, 'auto_append'));

        const basePaths = readList(config, 'base_path').map(base => base.replace(/^!relative\b.*|^\$config_dir$/, '.'));
        this.snippetRoots.push(dir, ...basePaths.map(base => path.resolve(dir, base)));
    }

    /** Reads `file.md`, `file.md:3:5` or `file.md:section`, or returns null if it can't be read. */
    readSnippet(spec: string): string | null {
        const match = spec.trim().match(/^(.+?)((?::-?\d*){1,2}(?:,-?\d*(?::-?\d*)?)*|:[A-Za-z][\w-]*)?$/);
        if (!match || /^https?:/i.test(spec)) return null;

        const content = this.readFile(match[1]);
        if (content === null) return null;

        const lines = content.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
        const selected = selectLines(lines, match[2]?.slice(1));
        return selected && selected.filter(line => !SECTION_RE.test(line)).join('\n');
    }

    private readFile(file: string): string | null {
        for (const root of this.snippetRoots) {
            try {
                const realRoot = fs.realpathSync(root);
                const realFile = fs.realpathSync(path.resolve(realRoot, file));
                const relative = path.relative(realRoot, realFile);
                if (relative.startsWith('..') || path.isAbsolute(relative)) continue;

                const stat = fs.statSync(realFile);
                if (!stat.isFile() || stat.size > MAX_SNIPPET_SIZE) continue;
                this.included.add(realFile);
                return fs.readFileSync(realFile, 'utf8');
            } catch {
                // Not in this root
            }
        }
        return null;
    }
}

const SECTION_RE = /-{1,}8<-{1,}\s*\[\s*(start|end)\s*:\s*([\w-]+)\s*\]/;

function selectLines(lines: string[], selection?: string): string[] | null {
    if (!selection) return lines;

    if (/^[A-Za-z]/.test(selection)) {
        const find = (kind: string) => lines.findIndex(line => {
            const match = line.match(SECTION_RE);
            return match?.[1] === kind && match[2] === selection;
        });
        const start = find('start');
        const end = find('end');
        return start < 0 ? null : lines.slice(start + 1, end < 0 ? undefined : end);
    }

    // Lines count from 1, and negative numbers from the end
    const index = (value: string, fallback: number) => {
        const number = parseInt(value, 10);
        if (isNaN(number)) return fallback;
        return number < 0 ? lines.length + number + 1 : number;
    };
    return selection.split(',').flatMap(range => {
        const [start, end] = range.split(':');
        return lines.slice(Math.max(index(start, 1), 1) - 1, index(end ?? '', lines.length));
    });
}

/** Reads a list or a single value from YAML or TOML, without a full parser. */
export function readList(config: string, key: string): string[] {
    const match = config.match(new RegExp(`^([ \\t]*(?:-[ ]+)?)["']?${key}["']?[ \\t]*[:=][ \\t]*(.*)$`, 'm'))
        ?? config.match(new RegExp(`()\\b${key}[ \\t]*[:=][ \\t]*(\\[[^\\]]*\\]|"[^"]*"|'[^']*')`));
    if (!match) return [];

    const unquote = (value: string) => value.trim().replace(/^(["'])(.*)\1$/, '$2');
    const rest = config.slice(match.index! + match[0].length - match[2].length);

    if (match[2].startsWith('[')) {
        const items = rest.slice(1, rest.indexOf(']'));
        return items.split(',').map(unquote).filter(Boolean);
    }
    if (match[2].trim()) return [unquote(match[2])];

    const items: string[] = [];
    for (const line of rest.split('\n').slice(1)) {
        if (!line.trim()) continue;
        const item = line.match(/^\s*-\s+([^:]+)$/);
        if (!item) break;
        items.push(unquote(item[1]));
    }
    return items;
}
