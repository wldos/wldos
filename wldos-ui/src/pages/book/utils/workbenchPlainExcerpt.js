import React from 'react';

const COLLAPSE_WS = /\s+/g;

function collapseWhitespace(text) {
  return (text || '').replace(COLLAPSE_WS, ' ').trim();
}

/** HTML 正文经 DOM 解析后取纯文本，去掉标签与实体解码后的可见字符。 */
export function htmlContentToPlainText(html) {
  if (!html || !String(html).trim()) {
    return '';
  }
  if (typeof document === 'undefined') {
    return collapseWhitespace(String(html).replace(/<[^>]+>/g, ' '));
  }
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  return collapseWhitespace(doc.body.textContent || '');
}

let markdownRenderCache = null;

async function loadMarkdownRender() {
  if (markdownRenderCache) {
    return markdownRenderCache;
  }
  const [
    ReactMarkdownMod,
    { default: remarkGfm },
    { default: rehypeRaw },
    { renderToString },
  ] = await Promise.all([
    import('react-markdown'),
    import('remark-gfm'),
    import('rehype-raw'),
    import('react-dom/server'),
  ]);
  const ReactMarkdown = ReactMarkdownMod.default || ReactMarkdownMod;
  markdownRenderCache = { ReactMarkdown, remarkGfm, rehypeRaw, renderToString };
  return markdownRenderCache;
}

/** Markdown 先按阅读态渲染为 HTML，再提取纯文本，避免直接截 raw 语法残片。 */
export async function markdownContentToPlainText(md) {
  if (!md || !String(md).trim()) {
    return '';
  }
  const { ReactMarkdown, remarkGfm, rehypeRaw, renderToString } = await loadMarkdownRender();
  const html = renderToString(
    React.createElement(ReactMarkdown, {
      remarkPlugins: [remarkGfm],
      rehypePlugins: [rehypeRaw],
    }, String(md)),
  );
  return htmlContentToPlainText(html);
}

/**
 * @param {string} content
 * @param {string} [mimeType] text/html | text/markdown
 * @param {number} [maxLen] 默认 150，与章节摘要表单上限一致
 */
export async function buildWorkbenchPlainExcerpt(content, mimeType, maxLen = 150) {
  if (!content || !String(content).trim()) {
    return '';
  }
  const isMarkdown = mimeType === 'text/markdown';
  const plain = isMarkdown
    ? await markdownContentToPlainText(content)
    : htmlContentToPlainText(content);
  if (!plain) {
    return '';
  }
  if (plain.length <= maxLen) {
    return plain;
  }
  return plain.slice(0, maxLen);
}