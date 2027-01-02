const ARRAY_INDEX_RE = /\{(\d+)\}/g;
export function formatWithArray(text, values) {
  return text.replace(ARRAY_INDEX_RE, (original, matched) => {
    const index = parseInt(matched);
    if (index < values.length) {
      return values[index];
    }
    // not match index, return original text
    return original;
  });
}

const Object_INDEX_RE = /\{(.+?)\}/g;
export function formatWithObject(text, values) {
  return text.replace(Object_INDEX_RE, (original, matched) => {
    const value = values[matched];
    if (value !== undefined && value !== null) {
      return value;
    }
    // not match index, return original text
    return original;
  });
}

export function formatLocale(locale: string) {
  if (!locale) return locale;
  // support zh_CN, en_US => zh-cn, en-us
  return locale.replace('_', '-').toLowerCase();
}
