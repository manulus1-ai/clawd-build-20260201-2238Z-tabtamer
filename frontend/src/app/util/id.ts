export function uid(prefix = ''): string {
  // Not crypto-grade; good enough for local IDs.
  return (
    prefix +
    Math.random().toString(16).slice(2) +
    '-' +
    Date.now().toString(16) +
    '-' +
    Math.random().toString(16).slice(2)
  );
}
