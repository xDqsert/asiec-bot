// Cloudflare Worker: прокси к расписанию АПЭК (добавляет CORS)
// ?date=YYYY-MM-DD[&to=YYYY-MM-DD][&group=<uuid>]  -> HTML расписания (диапазон дат за один запрос)
// ?groups=1                                         -> JSON [[uuid, "название группы"], ...]
const DEFAULT_GROUP = "6e7fe7e7-79af-11f0-9fa9-c6fea011313f";
const RAS = "https://services.asiec.ru/ras/ras.php";
const PAGE = "https://services.asiec.ru/ras/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default {
  async fetch(req) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "*"
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const q = new URL(req.url).searchParams;

    if (q.get("groups")) {
      // Список групп сайт отдаёт отдельным запросом (так делает script.js на странице)
      const r = await fetch(PAGE + "filter_grup.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          "Referer": PAGE
        },
        body: "dostup=true&ras=grup"
      });
      const html = await r.text();
      const out = [], seen = new Set();
      const re = /<option[^>]*value=["']?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})["']?[^>]*>([^<]+)<\/option>/gi;
      for (const m of html.matchAll(re)) {
        const name = m[2].trim();
        if (name && !seen.has(m[1])) { seen.add(m[1]); out.push([m[1], name]); }
      }
      return new Response(JSON.stringify(out), {
        headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "max-age=3600" }
      });
    }

    const date = q.get("date"), to = q.get("to") || date, group = q.get("group") || DEFAULT_GROUP;
    if (!DATE.test(date || "") || !DATE.test(to) || !UUID.test(group)) {
      return new Response("bad request", { status: 400, headers: cors });
    }
    const r = await fetch(RAS, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        "Referer": PAGE
      },
      body: `dostup=true&gruppa=${group}&prepod=&auditoria=&calendar=${date}&calendar2=${to}&ras=GRUP`
    });
    return new Response(await r.text(), {
      status: r.status,
      headers: { ...cors, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "max-age=300" }
    });
  }
};
