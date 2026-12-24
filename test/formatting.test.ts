import { describe, it, expect } from 'vitest';
import MarkdownIt from 'markdown-it';
import { formattingPlugin } from '../src/plugins/formatting';

const md = new MarkdownIt().use(formattingPlugin);
const render = (input: string) => md.renderInline(input);

describe('formatting plugin', () => {
    it('renders mark, ins, sup and sub', () => {
        expect(render('==a b==')).toBe('<mark>a b</mark>');
        expect(render('^^a b^^')).toBe('<ins>a b</ins>');
        expect(render('A^T^A')).toBe('A<sup>T</sup>A');
        expect(render('H~2~O')).toBe('H<sub>2</sub>O');
    });

    it('keeps strikethrough', () => {
        expect(render('~~a~~')).toBe('<s>a</s>');
    });

    it('renders nested markup', () => {
        expect(render('==a **b** `==` ^^c^^==')).toBe('<mark>a <strong>b</strong> <code>==</code> <ins>c</ins></mark>');
        expect(render('**==a==**')).toBe('<strong><mark>a</mark></strong>');
    });

    it('needs text next to the markers', () => {
        for (const text of ['a == b == c', '~a b~', 'x^a b^', '====', '==a', '[^1][^2]']) {
            expect(render(text)).toBe(text);
        }
    });

    it('renders keys with their labels', () => {
        expect(render('++ctrl+alt+del++')).toBe(
            '<span class="keys"><kbd class="key-control">Ctrl</kbd><span>+</span>' +
            '<kbd class="key-alt">Alt</kbd><span>+</span><kbd class="key-delete">Del</kbd></span>'
        );
        expect(render('++f12++')).toContain('<kbd class="key-f12">F12</kbd>');
        expect(render('++p++')).toContain('<kbd class="key-p">P</kbd>');
    });

    it('renders custom keys and escapes them', () => {
        expect(render('++"<My key>"++')).toBe('<span class="keys"><kbd>&lt;My key&gt;</kbd></span>');
    });

    it('prints unknown keys as text', () => {
        expect(render('++foo++ ++constructor++')).toBe('++foo++ ++constructor++');
    });
});
