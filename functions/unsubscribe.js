/* Cloudflare Pages Function: /unsubscribe?t=<codigo>
   Enlace de baja de los avisos de favoritos (email de los lunes, ver
   kitfinder-automation/fav_alerts.py). Sin iniciar sesion.
   - GET: pagina con un boton. No da de baja sola, porque algunos correos
     abren los enlaces para revisarlos.
   - POST: da de baja (o de alta otra vez con undo=1). Es tambien lo que llama
     el boton "Cancelar suscripcion" de Gmail (List-Unsubscribe-Post).
   La lista de codigos se guarda en D1 a traves del Worker de busqueda. */

const WORKER = "https://kitfinder-search.wearekitfinder.workers.dev/email-optout";
const TOKEN = /^[a-f0-9]{32}$/;

function page(title, text, extra, status) {
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title} | Kit Finder</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0d1117;color:#e6edf3;font-family:Outfit,Arial,sans-serif}
main{width:min(440px,90vw);padding:32px 24px;text-align:center;box-sizing:border-box}
h1{font-size:24px;margin:0 0 10px;color:#fff}p{font-size:15px;line-height:1.6;color:#a9b4c0;margin:0 0 22px}
button,a.b{display:inline-block;min-height:46px;line-height:46px;padding:0 24px;border:0;border-radius:10px;background:#2ecc71;color:#06250f;font:700 15px/46px Outfit,Arial,sans-serif;cursor:pointer;text-decoration:none}
button.s{background:none;color:#a9b4c0;border:1px solid #30363d;margin-top:12px}
a{color:#2ecc71}
</style></head><body><main><h1>${title}</h1><p>${text}</p>${extra || ""}</main></body></html>`;
  return new Response(html, { status: status || 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

const form = (t, label, undo) =>
  `<form method="post" action="/unsubscribe?t=${t}${undo ? "&undo=1" : ""}"><button${undo ? ' class="s"' : ""} type="submit">${label}</button></form>`;
const HOME = '<a class="b" href="/">Go to Kit Finder</a>';

function badLink() {
  return page("This link is not complete", "Please open the unsubscribe link again from the email. If it still fails, write to us from the contact page and we will do it for you.", '<a class="b" href="/contact">Contact us</a>', 400);
}

export async function onRequestGet({ request }) {
  const t = new URL(request.url).searchParams.get("t") || "";
  if (!TOKEN.test(t)) return badLink();
  return page("Stop favourite alerts?", "You will no longer get emails when a shirt you saved drops in price or comes back in stock. Your account and your favourites stay as they are.", form(t, "Unsubscribe", false));
}

export async function onRequestPost({ request }) {
  const params = new URL(request.url).searchParams;
  const t = params.get("t") || "", undo = params.get("undo") === "1";
  if (!TOKEN.test(t)) return badLink();
  let ok = false;
  try {
    const r = await fetch(`${WORKER}?t=${t}${undo ? "&undo=1" : ""}`, { method: "POST" });
    ok = r.ok && (await r.json()).ok === true;
  } catch (e) { /* se avisa abajo */ }
  if (!ok) return page("Something went wrong", "We could not save your choice. Please try again in a minute.", form(t, "Try again", undo), 502);
  return undo
    ? page("Alerts are back on", "We will email you again when a shirt you saved changes.", HOME)
    : page("You are unsubscribed", "You will not get any more favourite alerts from Kit Finder.", HOME + form(t, "I changed my mind", true));
}
