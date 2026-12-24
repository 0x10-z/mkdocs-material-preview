import { afterAll, beforeAll, describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { Project, readList } from '../src/project';
import { createMd } from './helpers';

let root: string;
let project: Project;

beforeAll(() => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'mkdocs-preview-'));
    root = path.join(parent, 'site');
    fs.mkdirSync(root);
    fs.writeFileSync(path.join(parent, 'secret.md'), 'secret');
    fs.symlinkSync(path.join(parent, 'secret.md'), path.join(root, 'link.md'));
    fs.writeFileSync(path.join(root, 'a.md'), 'one\n\n*[ABC]: Alphabet\n\nnote[^s]\n\n[^s]: From snippet\n');
    fs.writeFileSync(path.join(root, 'loop.md'), 'x\n\n--8<-- "loop.md"\n');
    fs.writeFileSync(path.join(root, 'code.py'), 'l1\n# --8<-- [start:s]\nl3\n# --8<-- [end:s]\nl5\n');
    project = new Project();
    project.addConfig('', root);
});

afterAll(() => fs.rmSync(path.dirname(root), { recursive: true }));

describe('project configuration', () => {
    it('detects options and ignores comments', () => {
        const config = new Project();
        config.addConfig('features:\n  - content.tabs.link\n# pymdownx.smartsymbols\n  - pymdownx.arithmatex:', '/x');
        expect([config.linkedTabs, config.smartSymbols, config.math]).toEqual([true, false, true]);
    });

    it('reads lists from YAML and TOML', () => {
        expect(readList('  - pymdownx.snippets:\n      auto_append:\n        - a.md\n        - "b.md"\n      other: 1', 'auto_append')).toEqual(['a.md', 'b.md']);
        expect(readList('base_path: [docs, "inc"]', 'base_path')).toEqual(['docs', 'inc']);
        expect(readList('base_path: docs', 'base_path')).toEqual(['docs']);
        expect(readList('pymdownx.snippets = { auto_append = ["a.md"] }', 'auto_append')).toEqual(['a.md']);
        expect(readList('x: 1', 'base_path')).toEqual([]);
    });
});

describe('snippets', () => {
    it('reads lines and sections', () => {
        expect(project.readSnippet('code.py:s')).toBe('l3');
        expect(project.readSnippet('code.py:1:1')).toBe('l1');
        expect(project.readSnippet('code.py:5')).toBe('l5');
        expect(project.readSnippet('code.py:-1')).toBe('l5');
        expect(project.readSnippet('code.py')).toBe('l1\nl3\nl5');
        expect(project.readSnippet('code.py:nope')).toBeNull();
    });

    it('does not read files outside the project', () => {
        for (const file of ['../secret.md', 'link.md', path.join(root, '..', 'secret.md'), 'https://example.com/a.md', 'nope.md']) {
            expect(project.readSnippet(file)).toBeNull();
        }
    });

    it('includes Markdown that shares footnotes and abbreviations with the page', () => {
        const html = createMd({}, project).render('--8<-- "a.md"\n\nABC\n\n--8<--\na.md\n--8<--');
        expect(html).toContain('<p>one</p>');
        expect(html).toContain('<abbr title="Alphabet">ABC</abbr>');
        expect(html).toContain('id="fn:s"');
    });

    it('includes code, keeping the indentation', () => {
        const html = createMd({}, project).render('```\n  --8<-- "code.py:s"\n;--8<-- "a.md"\n```');
        expect(html).toContain('<code>  l3\n--8&lt;-- &quot;a.md&quot;');
    });

    it('stops at recursive snippets and prints missing ones', () => {
        expect(createMd({}, project).render('--8<-- "loop.md"')).toContain('<p>x</p>');
        expect(createMd({}, project).render('--8<-- "nope.md"')).toContain('8&lt;');
    });

    it('appends files to every page', () => {
        const glossary = new Project();
        glossary.addConfig('auto_append:\n  - a.md', root);
        expect(createMd({}, glossary).render('ABC')).toContain('<abbr title="Alphabet">ABC</abbr>');
    });
});

describe('syntax that depends on the project', () => {
    const enabled = Object.assign(new Project(), { smartSymbols: true, math: true, linkedTabs: true });

    it('renders smart symbols', () => {
        expect(createMd({}, enabled).renderInline('(c) --> 1/2 1st 11th 1/7 `-->`'))
            .toBe('© → ½ 1<sup>st</sup> 11<sup>th</sup> 1/7 <code>--&gt;</code>');
    });

    it('passes math to the renderer of VS Code', () => {
        const md = createMd({}, enabled);
        md.renderer.rules.math_inline = (tokens, idx) => `<i>${tokens[idx].content}</i>`;
        md.renderer.rules.math_block = (tokens, idx) => `<b>${tokens[idx].content}</b>`;
        expect(md.render('\\(x^2\\)\n\n\\[\ny\n\\]')).toBe('<p><i>x^2</i></p>\n<b>y</b>');
    });

    it('renders the block types added by the project', () => {
        const config = new Project();
        config.addConfig('  - pymdownx.blocks.admonition:\n      types:\n        - note\n        - version-added\n  - pymdownx.keys', '/x');
        const source = '/// version-added\nText\n///';
        expect(createMd({}, config).render(source)).toContain('<p class="admonition-title">Version Added</p>');
        expect(createMd().render(source)).not.toContain('admonition');
    });

    it('marks linked tabs', () => {
        expect(createMd({}, enabled).render('=== "A"\n    x')).toContain('<div class="tabbed-set" data-linked>');
        expect(createMd().render('=== "A"\n    x')).toContain('<div class="tabbed-set">');
    });
});

describe('tabs and inline code', () => {
    it('renders Markdown in titles and separates sets', () => {
        const html = createMd().render('=== "`a`"\n    x\n\n===! "b"\n    y\n\n===+ "c"\n    z');
        expect(html).toContain('<label for="tab-0-0"><code>a</code></label>');
        expect(html).toContain('id="tab-1-1" checked');
    });

    it('highlights inline code', () => {
        const md = createMd({ highlight: (code: string, lang: string) => `<i class="${lang}">${code}</i>` });
        expect(md.renderInline('`#!py f()`')).toBe('<code class="language-py"><i class="py">f()</i></code>');
        expect(md.renderInline('`#!/bin/sh x`')).toBe('<code>#!/bin/sh x</code>');
    });
});
