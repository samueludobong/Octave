/** Words that describe the upload, not the song, wherever they are inside brackets. */
const UPLOAD_WORDS =
  /\b(official|oficial|officiel(le)?|offizielles|video ?clip|music video|lyrics?|letra|paroles|visuali[sz]er|audio|video|vídeo|clip|m\/?v|hd|hq|uhd|4k|8k|\d{3,4}p|\d{2}fps|explicit|vevo|premiere|out now|full song|high quality)\b/i;

const KIND = '(?:video ?clip|videos?|vídeo|clip|audio|visuali[sz]er|m\\/?v)';
const DETAIL =
  '(?:official|oficial|officiel(?:le)?|music|musical|lyrics?|letra|full|hd|hq|uhd|4k|8k|\\d{3,4}p|animated|vertical|explicit|original)';
/**
 * The same without brackets, at the end of the name. A lone "Video" or "Audio" stays, since it can
 * be part of the title, unless a dash sets it apart.
 */
const ENDINGS = [
  new RegExp(`\\s+(?:[-–—:]\\s*)?(?:${DETAIL}\\s+)+${KIND}(?:\\s+${DETAIL})*$`, 'i'),
  new RegExp(`\\s+(?:[-–—:]\\s*)?${KIND}\\s+(?:oficial|officiel(?:le)?|official)(?:\\s+${DETAIL})*$`, 'i'),
  new RegExp(`\\s+[-–—:]\\s*(?:${KIND}|${DETAIL})$`, 'i'),
  /\s+(?:with|w\/)\s+(?:on[- ]?screen\s+)?lyrics$/i,
  /\s+(?:hd|hq|uhd|4k|8k|\d{3,4}p|m\/v|mv|visuali[sz]er)$/i,
];

/** What download tools add: "[dQw4w9WgXcQ]". Eleven plain letters are more likely a word. */
const VIDEO_ID = /\s*[([](?=[\w-]*(?:[\d_-]|[a-z][A-Z]))[\w-]{11}[)\]]\s*$/;

const tidy = (name: string) =>
  name
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–—|:]+|[\s\-–—|:]+$/g, '')
    .trim();

/**
 * Takes out what video sites add to a song's name, such as "(Official Music Video)", "[4K]",
 * "- Lyric Video" or "| Official Audio".
 */
export function stripVideoWords(name: string) {
  let result = name.replace(VIDEO_ID, '');
  result = result.replace(/\s*[([【]([^)\]】]*)[)\]】]/g, (group, inside: string) =>
    UPLOAD_WORDS.test(inside) ? '' : group
  );
  const [first, ...rest] = result.split(/\s*(?:\||\/\/)\s*/);
  result = [first, ...rest.filter((part) => !UPLOAD_WORDS.test(part))].join(' ');
  // One ending can hide another, as in "Song Official Video HD".
  for (let before = ''; before !== result; ) {
    before = result;
    for (const ending of ENDINGS) result = tidy(result).replace(ending, '');
  }
  return tidy(result) || name;
}

/** Also takes out guests and remasters, which lyrics are often listed without. */
export function stripExtras(name: string) {
  const stripped = stripVideoWords(name)
    .replace(/\s*[([]\s*(feat|ft|featuring|with)\b[^)\]]*[)\]]/gi, '')
    .replace(/\s*[([][^)\]]*\bremaster(ed)?\b[^)\]]*[)\]]/gi, '')
    .replace(/\s+[-–]\s+[^-–]*\bremaster(ed)?\b.*$/i, '')
    .replace(/\s+(feat|ft|featuring)\b.*$/i, '');
  return tidy(stripped) || name;
}

/** Turns a channel's name into the artist's: "RickAstleyVEVO" and "Rick Astley - Topic". */
export function cleanArtist(artist: string) {
  const channel = artist.match(/^(.+?)\s*VEVO$/i)?.[1];
  const name = channel ? channel.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2') : artist;
  return name.replace(/\s+[-–]\s+Topic$/i, '').trim() || artist;
}

/** Takes the artist off the front of a title that has both: "Rick Astley - Never Gonna…". */
export function withoutArtist(title: string, artist: string) {
  const match = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return match && plain(match[1]) === plain(artist) ? match[2] : title;
}
