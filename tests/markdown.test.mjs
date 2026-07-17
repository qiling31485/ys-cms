import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import TurndownService from 'turndown';
import { marked } from 'marked';

// 与 src/lib/editor.js 中 htmlToMarkdown 保持一致的配置
const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  emDelimiter: '*',
  bulletListMarker: '-',
});

// ─── Turndown: HTML → Markdown ────────────────────────────

describe('Turndown — HTML → Markdown', () => {
  it('converts <strong> to **bold**', () => {
    assert.strictEqual(turndown.turndown('<strong>bold</strong>'), '**bold**');
  });

  it('converts <em> to *italic*', () => {
    assert.strictEqual(turndown.turndown('<em>italic</em>'), '*italic*');
  });

  it('converts <b> to **bold** (alias)', () => {
    assert.strictEqual(turndown.turndown('<b>bold</b>'), '**bold**');
  });

  it('converts <i> to *italic* (alias)', () => {
    assert.strictEqual(turndown.turndown('<i>italic</i>'), '*italic*');
  });

  it('handles bold + italic inline within paragraph', () => {
    const html = '<p><strong>bold</strong> and <em>italic</em></p>';
    const md = turndown.turndown(html);
    assert.ok(md.includes('**bold**'));
    assert.ok(md.includes('*italic*'));
  });

  it('converts h1–h6 to # headings', () => {
    assert.ok(turndown.turndown('<h1>H1</h1>').startsWith('# H1'));
    assert.ok(turndown.turndown('<h2>H2</h2>').startsWith('## H2'));
    assert.ok(turndown.turndown('<h3>H3</h3>').startsWith('### H3'));
    assert.ok(turndown.turndown('<h4>H4</h4>').startsWith('#### H4'));
    assert.ok(turndown.turndown('<h5>H5</h5>').startsWith('##### H5'));
    assert.ok(turndown.turndown('<h6>H6</h6>').startsWith('###### H6'));
  });

  it('converts <ul> to - list', () => {
    const md = turndown.turndown('<ul><li>Item A</li><li>Item B</li></ul>');
    assert.ok(md.includes('Item A'));
    assert.ok(md.includes('Item B'));
    assert.ok(md.includes('-'));
  });

  it('converts <ol> to numbered list', () => {
    const md = turndown.turndown('<ol><li>First</li><li>Second</li></ol>');
    assert.ok(md.includes('1.'));
    assert.ok(md.includes('2.'));
    assert.ok(md.includes('First'));
    assert.ok(md.includes('Second'));
  });

  it('converts <a> to [text](url)', () => {
    const html = '<a href="https://example.com">Example</a>';
    assert.strictEqual(turndown.turndown(html), '[Example](https://example.com)');
  });

  it('converts <img> to ![alt](src)', () => {
    const html = '<img src="/img/photo.png" alt="Photo">';
    assert.strictEqual(turndown.turndown(html), '![Photo](/img/photo.png)');
  });

  it('converts inline <code> to backticks', () => {
    assert.strictEqual(turndown.turndown('<code>const x = 1</code>'), '`const x = 1`');
  });

  it('converts <pre><code> to fenced code block', () => {
    const html = '<pre><code>const x = 1\nconsole.log(x)</code></pre>';
    const md = turndown.turndown(html);
    assert.ok(md.includes('```'));
    assert.ok(md.includes('const x = 1'));
    assert.ok(md.includes('console.log(x)'));
  });

  it('converts <blockquote> to > quote', () => {
    const html = '<blockquote><p>A wise quote</p></blockquote>';
    const md = turndown.turndown(html);
    assert.ok(md.includes('>'));
    assert.ok(md.includes('A wise quote'));
  });

  it('converts <hr> to horizontal rule', () => {
    assert.strictEqual(turndown.turndown('<hr>'), '* * *');
  });

  it('converts <p> to plain text', () => {
    assert.strictEqual(turndown.turndown('<p>Hello world</p>'), 'Hello world');
  });

  it('handles nested lists', () => {
    const html = '<ul><li>A<ul><li>A1</li></ul></li><li>B</li></ul>';
    const md = turndown.turndown(html);
    assert.ok(md.includes('A'));
    assert.ok(md.includes('A1'));
    assert.ok(md.includes('B'));
  });

  it('handles Chinese content in headings and paragraphs', () => {
    const html = '<h1>中文标题</h1><p>这是一段中文内容。</p>';
    const md = turndown.turndown(html);
    assert.ok(md.includes('# 中文标题'));
    assert.ok(md.includes('这是一段中文内容。'));
  });

  it('handles mixed Chinese and English', () => {
    const html = '<p>Hello <strong>世界</strong> and <em>world</em></p>';
    const md = turndown.turndown(html);
    assert.ok(md.includes('**世界**'));
    assert.ok(md.includes('*world*'));
  });

  it('converts full article with multiple elements', () => {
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
    assert.ok(md.includes('Noted.'));
    assert.ok(md.includes('[about](/about)'));
  });
});

// ─── Marked: Markdown → HTML ──────────────────────────────

describe('Marked — Markdown → HTML', () => {
  it('converts **bold** to <strong>', async () => {
    const html = await marked.parse('**bold**');
    assert.ok(html.includes('<strong>bold</strong>'));
  });

  it('converts *italic* to <em>', async () => {
    const html = await marked.parse('*italic*');
    assert.ok(html.includes('<em>italic</em>'));
  });

  it('converts # headings to <h1>–<h6>', async () => {
    assert.strictEqual(await marked.parse('# H1'), '<h1>H1</h1>\n');
    assert.strictEqual(await marked.parse('## H2'), '<h2>H2</h2>\n');
    assert.strictEqual(await marked.parse('### H3'), '<h3>H3</h3>\n');
    assert.strictEqual(await marked.parse('#### H4'), '<h4>H4</h4>\n');
    assert.strictEqual(await marked.parse('##### H5'), '<h5>H5</h5>\n');
    assert.strictEqual(await marked.parse('###### H6'), '<h6>H6</h6>\n');
  });

  it('converts - list to <ul><li>', async () => {
    const md = '- Item A\n- Item B';
    const html = await marked.parse(md);
    assert.ok(html.includes('<ul>'));
    assert.ok(html.includes('<li>Item A</li>'));
    assert.ok(html.includes('<li>Item B</li>'));
  });

  it('converts numbered list to <ol><li>', async () => {
    const md = '1. First\n2. Second';
    const html = await marked.parse(md);
    assert.ok(html.includes('<ol>'));
    assert.ok(html.includes('<li>First</li>'));
    assert.ok(html.includes('<li>Second</li>'));
  });

  it('converts [text](url) to <a>', async () => {
    const html = await marked.parse('[Example](https://example.com)');
    assert.ok(html.includes('<a href="https://example.com">Example</a>'));
  });

  it('converts ![alt](src) to <img>', async () => {
    const html = await marked.parse('![Alt](/img/p.png)');
    assert.ok(html.includes('<img src="/img/p.png" alt="Alt">'));
  });

  it('converts `inline code` to <code>', async () => {
    const html = await marked.parse('Use `console.log` to debug');
    assert.ok(html.includes('<code>console.log</code>'));
  });

  it('converts fenced code block to <pre><code>', async () => {
    const md = '```js\nconst x = 1\n```';
    const html = await marked.parse(md);
    assert.ok(html.includes('<pre>'));
    assert.ok(html.includes('<code'));
    assert.ok(html.includes('const x = 1'));
  });

  it('converts > blockquote to <blockquote>', async () => {
    const html = await marked.parse('> Quote');
    assert.ok(html.includes('<blockquote>'));
    assert.ok(html.includes('Quote'));
  });

  it('converts table to <table>', async () => {
    const md = '| H1 | H2 |\n| --- | --- |\n| A | B |';
    const html = await marked.parse(md);
    assert.ok(html.includes('<table>'));
    assert.ok(html.includes('<th>H1</th>'));
    assert.ok(html.includes('<td>A</td>'));
  });

  it('converts --- to <hr>', async () => {
    const html = await marked.parse('---');
    assert.ok(html.includes('<hr'));
  });

  it('handles Chinese content', async () => {
    const md = '# 中文标题\n\n这是**加粗**和*斜体*。';
    const html = await marked.parse(md);
    assert.ok(html.includes('<h1>中文标题</h1>'));
    assert.ok(html.includes('<strong>加粗</strong>'));
    assert.ok(html.includes('<em>斜体</em>'));
  });

  it('handles paragraph text', async () => {
    const html = await marked.parse('Hello world');
    assert.ok(html.includes('<p>Hello world</p>'));
  });

  it('handles multiple paragraphs', async () => {
    const md = 'First paragraph.\n\nSecond paragraph.';
    const html = await marked.parse(md);
    assert.ok(html.includes('First paragraph.'));
    assert.ok(html.includes('Second paragraph.'));
  });
});

// ─── Round-trip: HTML → MD → HTML ────────────────────────

describe('Round-trip — HTML → MD → HTML', () => {
  it('preserves bold semantics', async () => {
    const original = '<p><strong>bold</strong></p>';
    const md = turndown.turndown(original);
    const html = await marked.parse(md);
    assert.ok(html.includes('<strong>bold</strong>'));
  });

  it('preserves italic semantics', async () => {
    const original = '<p><em>italic</em></p>';
    const md = turndown.turndown(original);
    const html = await marked.parse(md);
    assert.ok(html.includes('<em>italic</em>'));
  });

  it('preserves heading hierarchy (h1–h3)', async () => {
    const original = '<h1>A</h1><h2>B</h2><h3>C</h3>';
    const md = turndown.turndown(original);
    const html = await marked.parse(md);
    assert.ok(html.includes('<h1>A</h1>'));
    assert.ok(html.includes('<h2>B</h2>'));
    assert.ok(html.includes('<h3>C</h3>'));
  });

  it('preserves unordered list structure', async () => {
    const html = '<ul><li>A</li><li>B</li></ul>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('<li>A</li>'));
    assert.ok(back.includes('<li>B</li>'));
  });

  it('preserves ordered list structure', async () => {
    const html = '<ol><li>X</li><li>Y</li></ol>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('<li>X</li>'));
    assert.ok(back.includes('<li>Y</li>'));
  });

  it('preserves link href and text', async () => {
    const html = '<a href="https://x.com">X</a>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('href="https://x.com"'));
    assert.ok(back.includes('>X<'));
  });

  it('preserves image src and alt', async () => {
    const html = '<img src="/photo.png" alt="Photo">';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('src="/photo.png"'));
    assert.ok(back.includes('alt="Photo"'));
  });

  it('preserves code block content', async () => {
    const html = '<pre><code>const x = 1;\nconsole.log(x);</code></pre>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('const x = 1'));
    assert.ok(back.includes('console.log(x)'));
  });

  it('preserves blockquote content', async () => {
    const html = '<blockquote><p>Wise words</p></blockquote>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('Wise words'));
  });

  it('preserves Chinese content', async () => {
    const html = '<h1>标题</h1><p>内容<strong>重点</strong></p>';
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('<h1>标题</h1>'));
    assert.ok(back.includes('<strong>重点</strong>'));
  });

  it('full article round-trip preserves all semantics', async () => {
    const html = [
      '<h1>Title</h1>',
      '<p>Text with <strong>bold</strong> and <em>italic</em>.</p>',
      '<ul><li>Item 1</li><li>Item 2</li></ul>',
      '<blockquote><p>Quote</p></blockquote>',
      '<p><a href="https://example.com">Link</a></p>',
    ].join('');
    const md = turndown.turndown(html);
    const back = await marked.parse(md);
    assert.ok(back.includes('<h1>Title</h1>'));
    assert.ok(back.includes('<strong>bold</strong>'));
    assert.ok(back.includes('<em>italic</em>'));
    assert.ok(back.includes('<li>Item 1</li>'));
    assert.ok(back.includes('Quote'));
    assert.ok(back.includes('href="https://example.com"'));
  });
});
