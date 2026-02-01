export function encodeJson(obj: unknown): string {
  const json = JSON.stringify(obj);
  // URI-safe base64
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function decodeJson<T>(data: string): T {
  const pad = data.length % 4 === 0 ? '' : '='.repeat(4 - (data.length % 4));
  const b64 = data.replaceAll('-', '+').replaceAll('_', '/') + pad;
  const json = decodeURIComponent(escape(atob(b64)));
  return JSON.parse(json) as T;
}
