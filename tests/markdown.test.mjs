import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import TurndownService from 'turndown';
import { marked } from 'marked';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  emDelimiter: '*',
  bulletListMarker: '-',
});

describe('Turndown — HTML → Markdown', () => {
  it('bold', () => {
    assert.strictEqual(turndown.turndown('<strong>bold</strong>'), '**bold**');
  });

  it('italic', () => {
    assert.strictEqual(turndown.turndown('<em>italic</em>'), '*italic*');
  });

  it('bold + italic inline within paragraph', () => {
    const html = '<p><strong>bold</strong> and <em>italic</em></p>';
    const md = turndown.turndown(html);
    assert.ok(md.startsWith('**bold**'));
    assert.ok(md.includes('*italic*'));
  });

  it('headings', () => {
    assert.ok(turndown.turndown('<h1>H1</h1>').startsWith('# H1'));
    assert.ok(turndown.turndown('<h2>H2</h2>').startsWith('## H2'));
    assert.ok(turndown.turndown('<h3>H3</h3>').startsWith('### H3'));
  });

  it('unordered list', () => {
    const md = turndown.turndown('<ul><li>Item A</li><li>Item B</li></ul>');
    assert.ok(md.includes('-   Item A'));
    assert.ok(md.includes('-   Item B'));
  });

  it('ordered list', () => {
    const md = turndown.turndown('<ol><li>First</li><li>Second</li></ol>');
    assert.ok(md.includes('1.  First'));
    assert.ok(md.includes('2.  Second'));
  });

  it('link', () => {
    const html = '<a href="https://example.com">Example</a>';
    assert.strictEqual(turndown.turndown(html), '[Example](https://example.com)');
  });

  it('image', () => {
    const html = '<img src="/img/photo.png" alt="Photo">';
    assert.strictEqual(turndown.turndown(html), '![Photo](/img/photo.png)');
  });

  it('inline code', () => {
    const html = '<code>const x = 1</code>';
    assert.strictEqual(turndown.turndown(html), '`const x = 1`');
  });

  it('fenced code block', () => {
    const html = '<pre><code>const x = 1\nconsole.log(x)</code></pre>';
    const md = turndown.turndown(html);
    assert.ok(md.includes('```\nconst x = 1\nconsole.log(x)\n```'));
  });

  it('blockquote', () => {
    const html = '<blockquote><p>A wise quote</p></blockquote>';
    const md = turndown.turndown(html);
    assert.ok(md.startsWith('> A wise quote'));
  });

  it('horizontal rule', () => {
    assert.strictEqual(turndown.turndown('<hr>'), '* * *');
  });

  it('full article', () => {
    const html = [
      '<h1>Article Title</h1>',
      '<p>Hello <strong>world</strong>.</p>',
      '<h2>Details</h2>',
      '<ul><li>Point one</li><li>Point two</li></ul>',
      '<blockquote><p>Noted.</p></blockquote>',
      '<p>See <a href="/about">about</a>.</p>',
    ].join('\n');
    const md = turndown.turndown(html);
    assert.ok(md.includes('# Article Title'));
    assert.ok(md.includes('**world**'));
    assert.ok(md.includes('## Details'));
    assert.ok(md.includes('Point one'));
    assert.ok(md.includes('Point two'));
    assert.ok(md.includes('> Noted.'));
    assert.ok(md.includes('[about](/about)'));
  });
});

describe('Marked — Markdown → HTML', () => {
  it('bold', async () => {
    const html = await marked.parse('**bold**');
    assert.strictEqual(html, '<p><strong>bold</strong></p>\n');
  });

  it('italic', async () => {
    const html = await marked.parse('*italic*');
    assert.strictEqual(html, '<p><em>italic</em></p>\n');
  });

  it('headings', async () => {
    assert.strictEqual(await marked.parse('# H1'), '<h1>H1</h1>\n');
    assert.strictEqual(await marked.parse('## H2'), '<h2>H2</h2>\n');
    assert.strictEqual(await marked.parse('### H3'), '<h3>H3</h3>\n');
  });

  it('unordered list', async () => {
    const md = '- Item A\n- Item B';
    const html = await marked.parse(md);
    assert.ok(html.includes('<li>Item A</li>'));
    assert.ok(html.includes('<li>Item B</li>'));
  });

  it('ordered list', async () => {
    const md = '1. First\n2. Second';
    const html = await marked.parse(md);
    assert.ok(html.includes('<li>First</li>'));
    assert.ok(html.includes('<li>Second</li>'));
  });

  it('link', async () => {
    const html = await marked.parse('[Example](https://example.com)');
    assert.ok(html.includes('<a href="https://example.com">Example</a>'));
  });

  it('image', async () => {
    const html = await marked.parse('![Alt](/img/p.png)');
    assert.ok(html.includes('<img src="/img/p.png" alt="Alt">'));
  });

  it('fenced code block', async () => {
    const md = '```\nconst x = 1\n```';
    const html = await marked.parse(md);
    assert.ok(html.includes('<pre><code>const x = 1'));
  });

  it('blockquote', async () => {
    const html = await marked.parse('> Quote');
    assert.strictEqual(html, '<blockquote>\n<p>Quote</p>\n</blockquote>\n');
  });

  it('table', async () => {
    const md = '| H1 | H2 |\n| --- | --- |\n| A | B |';
    const html = await marked.parse(md);
    assert.ok(html.includes('<table>'));
    assert.ok(html.includes('<th>H1</th>'));
    assert.ok(html.includes('<td>A</td>'));
  });
});

describe('Round-trip — HTML → MD → HTML', () => {
  it('preserves bold and italic semantics', async () => {
    const original = '<p><strong>bold</strong> and <em>italic</em></p>';
    const md = turndown.turndown(original);
    const html = await marked.parse(md);
    assert.ok(html.includes('<strong>bold</strong>'));
    assert.ok(html.includes('<em>italic</em>'));
  });

  it('preserves heading hierarchy', async () => {
    const original = '<h1>A</h1><h2>B</h2><h3>C</h3>';
    const md = turndown.turndown(original);
    const html = await marked.parse(md);
    assert.ok(html.includes('<h1>A</h1>'));
    assert.ok(html.includes('<h2>B</h2>'));
    assert.ok(html.includes('<h3>C</h3>'));
  });

  it('preserves list structure', async () => {
    const html = '<ul><li>A</li><li>B</li></ul>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('<li>A</li>'));
    assert.ok(back.includes('<li>B</li>'));
  });

  it('preserves link href', async () => {
    const html = '<a href="https://x.com">X</a>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('href="https://x.com"'));
  });
});
