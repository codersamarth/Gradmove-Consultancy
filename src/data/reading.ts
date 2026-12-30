/** Reading time at 220 words a minute. */
export const minutes = (body = '') => Math.max(1, Math.round(body.replace(/\]\([^)]*\)/g, ']').split(/\s+/).length / 220));
