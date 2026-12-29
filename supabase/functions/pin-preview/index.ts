// Récupère l'image et le titre d'une épingle Pinterest pour le vision board.
// N'accepte que des liens Pinterest (et pin.it), et ne renvoie qu'une image
// hébergée par Pinterest : la fonction ne peut pas servir à visiter d'autres sites.
const PIN_HOST = /^(?:[a-z0-9-]+\.)?pinterest\.[a-z.]{2,8}$|^pin\.it$/i;
const IMG_HOST = /(^|\.)pinimg\.com$/i;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

function meta(html: string, key: string): string | null {
  const a = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']+)["']`, 'i');
  const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${key}["']`, 'i');
  const m = html.match(a) || html.match(b);
  return m ? m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'") : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST seulement' }, 405);
  try {
    const { url } = await req.json();
    let u = new URL(String(url || '').trim());
    if (u.protocol !== 'https:' || !PIN_HOST.test(u.hostname)) return json({ error: 'Ce n’est pas un lien Pinterest' }, 400);
    let res: Response | null = null;
    for (let i = 0; i < 5; i++) {
      res = await fetch(u, {
        redirect: 'manual',
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; MoiAimerToi/2.0)', 'accept-language': 'fr-FR,fr;q=0.9' },
      });
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        u = new URL(loc, u);
        if (u.protocol !== 'https:' || !PIN_HOST.test(u.hostname)) return json({ error: 'Lien Pinterest introuvable' }, 400);
        continue;
      }
      break;
    }
    if (!res || !res.ok) return json({ error: 'Pinterest ne répond pas' }, 502);
    const html = (await res.text()).slice(0, 800_000);
    const image = meta(html, 'og:image');
    const title = meta(html, 'og:title') || meta(html, 'og:description') || '';
    if (!image) return json({ error: 'Pas d’image sur cette épingle' }, 404);
    const iu = new URL(image);
    if (iu.protocol !== 'https:' || !IMG_HOST.test(iu.hostname)) return json({ error: 'Image non reconnue' }, 400);
    return json({ image: iu.href, title: title.slice(0, 140), url: u.href });
  } catch (_e) {
    return json({ error: 'Lien invalide' }, 400);
  }
});
