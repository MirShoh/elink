// Markdown'dan chiqqan bitta yuqori darajadagi HTML blok (<p>, <ul>, <ol>, <table> ...) → shu tegning o'zi (ortiqcha o'ram yo'q)
import { createElement } from 'react';

const RE = /^<(p|ul|ol|table|blockquote|h[1-6]|pre|dl)((?:\s+[a-z-]+="[^"]*")*)>([\s\S]*)<\/\1>\n?$/;
const unesc = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export default function Block({ html }: { html: string }) {
  const m = RE.exec(html);
  if (!m) {
    if (/^<hr>\n?$/.test(html)) return <hr />;
    return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  const props: Record<string, unknown> = { dangerouslySetInnerHTML: { __html: m[3] } };
  for (const [, k, v] of m[2].matchAll(/([a-z-]+)="([^"]*)"/g)) props[k === 'class' ? 'className' : k] = unesc(v);
  return createElement(m[1], props);
}

export const Blocks = ({ list }: { list: string[] }) => <>{list.map((h, i) => <Block key={i} html={h} />)}</>;
