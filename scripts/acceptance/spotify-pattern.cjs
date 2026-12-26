'use strict';
// Mirror of electron/media/mediaProtocol.ts SPOTIFY_APP_PATTERN. A unit test asserts the two stay identical.
const SPOTIFY_APP_PATTERN = /(^|[\\!._-])spotify(\.exe)?([!._-]|$)|spotifyab/i;
module.exports = { SPOTIFY_APP_PATTERN, isSpotifyApp: (a) => typeof a === 'string' && SPOTIFY_APP_PATTERN.test(a) };
