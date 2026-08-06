// Keyless Urdu/English text-to-speech proxy.
//
// The browser's Web Speech API only produces genuine Urdu audio when the OS has
// an Urdu voice pack installed. To guarantee the "Listen" button speaks Urdu on
// any machine, we proxy the free Google Translate TTS endpoint (no API key) and
// stream the resulting MP3 back to the client. Falls back to a second endpoint
// if the first is throttled.

// The reliable keyless endpoint first (translate.googleapis.com, client=gtx);
// the classic translate.google.com endpoint is a secondary fallback.
const ENDPOINTS = (text, lang) => [
  `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=${lang}&client=gtx&q=${encodeURIComponent(text)}`,
  `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&ttsspeed=1&total=1&idx=0&textlen=${text.length}&q=${encodeURIComponent(text)}`
];

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

const MAX_TEXT_LENGTH = 300;

/**
 * Fetch TTS audio bytes for `text` in `lang` ('ur' | 'en').
 * @returns {Promise<Buffer>} MP3 audio
 */
export async function getTtsAudio(text, lang = 'ur') {
  const clean = String(text).replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, MAX_TEXT_LENGTH);
  if (!clean) throw new Error('Empty text');

  let lastErr = null;
  for (const url of ENDPOINTS(clean, lang)) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(8000),
        headers: { 'User-Agent': BROWSER_UA, Referer: 'https://translate.google.com/' }
      });
      if (!res.ok) {
        lastErr = new Error(`TTS endpoint HTTP ${res.status}`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 200) return buf; // mp3 header + a few bytes of audio
      lastErr = new Error('TTS endpoint returned empty audio');
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error('TTS unavailable');
}
