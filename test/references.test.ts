import { describe, it, expect } from 'vitest';
import { createMd } from './helpers';

const render = (input: string) => createMd().render(input);

describe('footnotes plugin', () => {
    it('numbers footnotes in order of reference and links back', () => {
        const html = render('a[^b] c[^a] d[^b]\n\n[^a]: First\n[^b]: Second');
        expect(html).toContain('<sup id="fnref:b"><a class="footnote-ref" href="#fn:b">1</a></sup>');
        expect(html).toContain('<sup id="fnref2:b">');
        expect(html.indexOf('id="fn:b"')).toBeLessThan(html.indexOf('id="fn:a"'));
        expect(html).toContain('href="#fnref2:b"');
    });

    it('supports several paragraphs', () => {
        const html = render('a[^1]\n\n[^1]:\n    One\n\n    Two\n\nafter');
        expect(html).toContain('<p>after</p>\n<div class="footnote">');
        expect(html).toMatch(/<p>One<\/p>\n<p>Two <a class="footnote-backref"/);
    });

    it('prints references without a definition', () => {
        expect(render('a[^1]')).toBe('<p>a[^1]</p>\n');
    });
});

describe('definitions plugin', () => {
    it('renders definition lists', () => {
        const html = render('`T`\n:   Tight\n\nU\n\n:   Loose\n\n    Second\n\nafter');
        expect(html).toContain('<dt><code>T</code></dt>\n<dd>Tight</dd>');
        expect(html).toContain('<p>Loose</p>\n<p>Second</p>');
        expect(html).toContain('</dl>\n<p>after</p>');
    });

    it('accepts a comment in place of the term', () => {
        const html = render('<!-- option -->\n\n:   !!! note\n\n        x\n\nafter');
        expect(html).toContain('<dl>\n<dd>\n<div class="admonition note">');
        expect(html).toContain('</dl>\n<p>after</p>');
        expect(render('<div>x</div>\n\n:   text')).not.toContain('<dl>');
    });

    it('renders abbreviations as whole words outside code', () => {
        expect(render('HTML, XHTML and `HTML`\n\n*[HTML]: Hyper "Text"')).toBe(
            '<p><abbr title="Hyper &quot;Text&quot;">HTML</abbr>, XHTML and <code>HTML</code></p>\n');
        expect(render('C++ and C\n\n*[C++]: Language')).toContain('<abbr title="Language">C++</abbr> and C');
    });
});

describe('critic plugin', () => {
    it('renders inline markup', () => {
        const html = render('{--a--} {++**b**++} {~~c~>d~~} {==e==} {>>f<<}');
        expect(html).toContain('<del class="critic">a</del>');
        expect(html).toContain('<ins class="critic"><strong>b</strong></ins>');
        expect(html).toContain('<del class="critic">c</del><ins class="critic">d</ins>');
        expect(html).toContain('<mark class="critic">e</mark>');
        expect(html).toContain('<span class="critic comment">f</span>');
    });

    it('renders blocks', () => {
        expect(render('{++\n\npara\n\n++}')).toContain('<ins class="critic block">\n<p>para</p>\n</ins>');
    });
});
