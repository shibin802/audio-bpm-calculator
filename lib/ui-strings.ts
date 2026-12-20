// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skip:'Skip to calculator and content', menu:'Menu', credit:'Made with ShipSite.ai',
  example:'Try an example (2.3 MB)', loadingDemo:'Loading example…', demoError:'Could not load the recording. Try again or choose a file.', songCredit:'"Funk Game Loop" by Kevin MacLeod', license:'CC BY 4.0', choose:'Choose audio file', drop:'or drop one recording here', hint:'Your recording stays in your browser.',
  swap:'Change file', cancel:'Cancel', retry:'Try again', many:'Choose just one recording at a time.',
  reading:'Reading file', decoding:'Decoding audio', scanning:'Finding beats', windows:'windows checked',
  chunkError:'Could not load the MP3 decoder. Your file is still here.',
  chunkNotice:'Part of the tool did not load. Check your connection and try the same action again here.',
  needWav:'This browser needs an MP3 or PCM WAV recording. For other formats try a browser with Web Audio.',
  decodeError:'Could not decode this file. Try a playable MP3 or WAV recording.',
  readError:'Could not read this file. Choose a local copy and try again.',
  analysisError:'Could not analyze the audio. Try a shorter excerpt in this browser.',
  silent:'No repeated beat found. Try a longer section with a clear pulse.',
  weak:'Uncertain pulse. Listen for drift before copying.',
  candidate:'BPM candidates', tempo:'Click tempo', bpm:'BPM', half:'Half-time', normal:'Estimated', double:'Double-time',
  play:'Play with clicks', pause:'Pause', seek:'Recording position', playError:'Playback failed. Try a browser with Web Audio to hear the clicks.',
  copy:'Copy confirmed BPM', copied:'Copied', manual:'Copy this BPM manually', result:'BPM results',
  faq:'Frequently asked questions', freeCost:'$0',replyAddress:'Reply email',messageText:'Message',sendNote:'Send message',sendingNote:'Sending…',sentNote:'Message saved. Thank you.',failedNote:'Your message was not saved. Check your email address and try again.',subjectText:'Subject',back:'Choose audio file', more:'I have more recordings to check', plans:'See pricing',
  beat:'Click spacing', seconds:'s',
  // toolErrorTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
