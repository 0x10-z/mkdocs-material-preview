import { describe, it, expect } from 'vitest';
import { createMd } from './helpers';

const render = (input: string) => createMd().renderInline(input);

describe('icons plugin', () => {
    it.each([
        'material-check', 'octicons-tag-16', 'fontawesome-brands-github', 'fontawesome-regular-face-smile',
        'fontawesome-solid-paper-plane', 'simple-python', 'lucide-rocket',
    ])('renders %s', name => {
        expect(render(`:${name}:`)).toMatch(/^<span class="twemoji"><svg [^>]*viewBox=.*<\/svg><\/span>$/);
    });

    it('renders emojis', () => {
        expect(render(':smile: :+1:')).toBe('<span class="twemoji" title=":smile:">😄</span> <span class="twemoji" title=":+1:">👍</span>');
    });

    it('accepts attribute lists', () => {
        expect(render(':material-check:{ .lg title="x" }')).toContain('<span class="twemoji lg" title="x">');
    });

    it('leaves unknown names and code alone', () => {
        expect(render(':material-nope: :nope: :constructor: `:smile:`')).toBe(
            ':material-nope: :nope: :constructor: <code>:smile:</code>');
    });
});
