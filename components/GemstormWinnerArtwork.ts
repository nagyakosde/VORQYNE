import { gemstormWinnerArtworkA } from './GemstormWinnerArtworkA';
import { gemstormWinnerArtworkB } from './GemstormWinnerArtworkB';
// Átlátszó animált WebP (405x877, 40 képkocka, hurkolható), a LIVE
// ajándékok mintájára. Csak a háttér mozog; a profilkép+keret, név és
// pontszám helye szabad, élő adat kerül oda. A réteg a profilkép+keret
// mögé kerül, a keret saját animációját nem gátolja.
export const gemstormWinnerArtwork = { uri: 'data:image/webp;base64,' + gemstormWinnerArtworkA + gemstormWinnerArtworkB };
