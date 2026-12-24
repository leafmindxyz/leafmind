// Errors have the shape of the Claude API, so its SDK understands them. `error.details.error_code` tells the site what happened.
const TYPES = { 400: 'invalid_request_error', 401: 'authentication_error', 403: 'permission_error', 404: 'not_found_error', 413: 'request_too_large', 429: 'rate_limit_error', 502: 'api_error', 503: 'api_error', 529: 'overloaded_error' };
const SAY = {
  off: [503, 'The free AI is turned off right now. Your own Claude key works as always.'],
  not_live: [503, 'The AI allowance for holders is not live yet. It starts after the token contract address is announced.'],
  setup: [503, 'The free AI is not available right now. Your own Claude key works as always.'],
  free_off: [503, 'The free AI without a wallet is turned off right now. Your own Claude key works as always.'],
  guest: [401, 'Your free AI pass is unknown or has expired. Get a new one.'],
  too_many_guests: [429, 'Too many new visitors came from this network today. It starts again at 00:00 UTC.'],
  origin: [403, 'This site may not use this server.'],
  session: [401, 'Sign in with your wallet again.'],
  signature: [401, 'The signature does not fit this wallet and message. Ask for a new message and sign again.'],
  used_signature: [401, 'This signature was used before. Ask for a new message and sign again.'],
  rate: [429, 'Too many requests. Wait a minute.', 30],
  not_enough: [403, 'This wallet does not hold enough tokens, or has not held them long enough.'],
  chain: [503, 'Base could not be reached to check this wallet. Try again in a minute.', 20],
  allowance_used: [429, 'What is left of your free AI for today does not cover this request. It starts again at 00:00 UTC.'],
  busy: [429, 'Other requests are still running. Try again in a few seconds.', 5],
  closed_today: [429, 'The free AI is used up for today. It starts again at 00:00 UTC.'],
  closed_month: [429, 'The free AI is used up for this month. It starts again on the 1st, 00:00 UTC.'],
  bad_request: [400, 'This request is not allowed here.'],
  too_long: [413, 'This is more than the free AI accepts in one request. Shorten it, or use your own Claude key.'],
  too_costly: [413, 'This request could cost more than a whole day of free AI. Ask for a shorter answer, or use your own Claude key.'],
  not_found: [404, 'There is nothing at this address.'],
  ai_busy: [529, 'The AI is busy right now. Try again in a minute.', 10],
  ai_down: [502, 'The AI service had a problem. Try again shortly.', 5],
};
export class Problem extends Error {
  constructor(code, message, more) { super(message ?? SAY[code][1]); this.code = code; this.more = more; }
}
export const stop = (code, message, more) => { throw new Problem(code, message, more); };
export function answer(e) {
  const code = e instanceof Problem ? e.code : 'setup', [status, text, wait] = SAY[code], message = e instanceof Problem ? e.message : text; // an unexpected error shows nothing of itself
  return Response.json({ type: 'error', error: { type: TYPES[status], message, details: { error_code: code, ...e.more } } }, { status, headers: { 'x-should-retry': wait ? 'true' : 'false', ...(wait && { 'retry-after': String(wait) }) } });
}
