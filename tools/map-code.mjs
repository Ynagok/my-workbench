/**
 * 工具侧解码 public/index.html 里压缩编码的四张映射表。
 * 页面里对应实现是 decodeMapCode()，两边必须保持同一套编码：
 *   id|名称 逐行 → UTF-8 → 与 MAP_CODE_KEY 循环异或 → Base64（页面里按 160 字符断行）。
 * 维护时不要手改页面里的密文，改完数据后用本文件读出来核对 / 对账。
 */
export const MAP_CODE_KEY = 'wb-portfolio-map-2026';

export function decodeMapCode(code) {
  const bin = Buffer.from(String(code).replace(/\s+/g, ''), 'base64');
  const bytes = Buffer.alloc(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin[i] ^ MAP_CODE_KEY.charCodeAt(i % MAP_CODE_KEY.length);
  const text = bytes.toString('utf8');
  const map = {};
  for (const line of text.split('\n')) {
    const cut = line.indexOf('|');
    if (cut > 0) map[line.slice(0, cut)] = line.slice(cut + 1);
  }
  return map;
}

// 标记形如 `const DEFAULT_ITEM_NAME_MAP = decodeMapCode(\`...\`)`
export function readEncodedMap(html, marker) {
  const at = html.indexOf(marker);
  if (at === -1) throw new Error('找不到映射标记：' + marker);
  const call = html.indexOf('decodeMapCode(`', at);
  if (call === -1 || call - at > marker.length + 40) throw new Error('映射标记后不是 decodeMapCode：' + marker);
  const start = call + 'decodeMapCode(`'.length;
  const end = html.indexOf('`', start);
  if (end === -1) throw new Error('映射编码缺少结束反引号：' + marker);
  return decodeMapCode(html.slice(start, end));
}
