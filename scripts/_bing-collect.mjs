/**
 * Collect Bing image murls for a list of queries → JSON.
 * Usage: node scripts/_bing-collect.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(root, 'scripts/_creator-bing-candidates.json');

const queries = [
  ['illojuan', 'Illojuan Juan Francisco Álvarez streamer foto cara'],
  ['elxokas', 'ElXokas Joaquín Domínguez streamer foto'],
  ['vegetta777', 'Vegetta777 Samuel de Luque foto cara'],
  ['spreen', 'Spreen Ivan Buhajeruk streamer foto cara'],
  ['erene', 'Erena streamer española Twitch foto'],
  ['nissaxy', 'Nissaxy streamer Twitch foto'],
  ['ngc1991', 'NGC1991 streamer Twitch foto cara'],
  ['reventason', 'Revenant streamer Twitch español foto'],
  ['roier', 'Roier streamer mexicano Twitch foto cara'],
  ['rivero', 'Rivero tiktoker español influencer foto'],
  ['michael-le', 'Michael Le JustMaiko dancer tiktok photo'],
  ['kimberley-ann', 'Kimberley Ann tiktoker influencer photo face'],
  ['sarios', 'Sarios streamer Twitch foto'],
  ['outconsumer', 'Outconsumer streamer Twitch foto'],
  ['karmaland-null', 'Mangel Tortilla streamer Willyrex foto'],
  ['luzugames', 'Luzu Games streamer foto cara'],
  ['biyin', 'Biyín streamer Twitch foto'],
  ['mayichi', 'Mayichi streamer Twitch foto'],
  ['werlyb', 'Werlyb streamer Twitch foto'],
  ['karchez', 'Karchez streamer Twitch foto'],
  ['folagor', 'Folagor YouTuber foto cara'],
  ['alexelcapo', 'Alexelcapo YouTuber foto'],
  ['juansguarnizo', 'JuanSGuarnizo streamer foto cara'],
  ['ari_gameplays', 'Ari Gameplays streamer foto'],
  ['rivers_gg', 'Rivers Twitch streamer mexicana foto'],
  ['perxitaa', 'Perxitaa streamer foto cara'],
  ['knekro', 'Knekro streamer Twitch foto'],
  ['miare', 'Miare tiktoker española foto'],
  ['kidi', 'Kidi streamer tiktok foto'],
  ['lola-lolita', 'Lola Lolita influencer foto cara'],
  ['dame-un-like', 'Domelipa tiktoker foto cara'],
  ['yolo-aventura', 'Yolo Aventuras Mariana Marlene foto'],
  ['fidel-perez', 'Fede Vigevani youtuber foto cara'],
  ['berth-oh', 'Berth Oh youtuber mexicano foto'],
  ['dross', 'DrossRotzank Angel David Revilla foto'],
  ['djmarriio', 'DjMaRiiO youtuber FIFA foto cara'],
  ['veronica-sanchez', 'Verdeliss youtuber foto cara'],
  ['aida-domenech', 'Dulceida Aida Domènech foto cara'],
];

function parseMurls(html) {
  const normalized = html.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const out = [];
  const re = /"murl"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(normalized))) out.push(m[1].replace(/\\u0026/g, '&'));
  return [...new Set(out)];
}

const BLOCK =
  /wikimedia|beatapraska|imagenmia|seaart|firefly|alamy|shutterstock|pinimg|redd\.it|ytimg\.com\/vi|maxresdefault|hqdefault/i;

const result = {};
for (const [slug, q] of queries) {
  const url = `https://www.bing.com/images/async?q=${encodeURIComponent(q)}&first=0&count=40&qft=+filterui:photo-photo&adlt=moderate`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
    });
    const murls = parseMurls(await res.text()).filter((u) => !BLOCK.test(u));
    result[slug] = murls.slice(0, 15);
    console.log(slug, murls.length);
  } catch (e) {
    console.warn(slug, e.message);
    result[slug] = [];
  }
  await new Promise((r) => setTimeout(r, 500));
}

fs.writeFileSync(outPath, JSON.stringify(result, null, 2));
console.log('wrote', outPath);
