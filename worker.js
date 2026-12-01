// Cloudflare Worker: прокси к расписанию АПЭК (добавляет CORS)
const GROUP_ID = "6e7fe7e7-79af-11f0-9fa9-c6fea011313f";
const RAS = "https://services.asiec.ru/ras/ras.php";

export default {
  async fetch(req) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "*"
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });

    const date = new URL(req.url).searchParams.get("date");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) {
      return new Response("bad date", { status: 400, headers: cors });
    }

    const r = await fetch(RAS, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        "Referer": "https://services.asiec.ru/ras/"
      },
      body: `dostup=true&gruppa=${GROUP_ID}&prepod=&auditoria=&calendar=${date}&calendar2=${date}&ras=GRUP`
    });
    return new Response(await r.text(), {
      status: r.status,
      headers: { ...cors, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "max-age=300" }
    });
  }
};
