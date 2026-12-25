// Caminho extra para a sala achar os amigos: serviço público ntfy.sh pela porta 443 (a dos sites).
// Fica aqui no núcleo do app (e não na página) porque o ntfy.sh recusa pedidos que vêm de páginas da web.
// Tudo o que passa já vem criptografado pela página; aqui só se leva e traz texto.
const https = require("https");
const HOST = "ntfy.sh";
const subs = new Map(); // tópico -> { req, timer, since, dead }

function publish(topic, body, tries = 0){
  return new Promise(res => {
    const data = Buffer.from(String(body), "utf8");
    const req = https.request({ host: HOST, path: "/" + topic, method: "POST", headers: { "Content-Length": data.length, "Content-Type": "text/plain; charset=utf-8" }, timeout: 15000 }, r => {
      r.resume();
      if ((r.statusCode === 429 || r.statusCode >= 500) && tries < 3) return setTimeout(() => publish(topic, body, tries + 1).then(res), 4000 + tries * 3000);
      res(r.statusCode);
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", () => { if (tries < 3) setTimeout(() => publish(topic, body, tries + 1).then(res), 3000); else res(0); });
    req.end(data);
  });
}

function subscribe(topic, emit){
  let s = subs.get(topic);
  if (s) return;
  s = { req: null, timer: null, since: false, dead: false };
  subs.set(topic, s);
  const retry = () => { if (s.dead) return; emit({ open: false }); clearTimeout(s.timer); s.timer = setTimeout(connect, 4000); };
  function connect(){
    if (s.dead) return;
    const req = https.get({ host: HOST, path: "/" + topic + "/sse" + (s.since ? "?since=30s" : ""), headers: { Accept: "text/event-stream" } }, r => {
      if (r.statusCode !== 200) { r.resume(); return retry(); }
      s.since = true; emit({ open: true });
      r.setEncoding("utf8"); r.setTimeout(100000, () => req.destroy());
      let buf = "";
      r.on("data", c => {
        buf += c; let i;
        while ((i = buf.indexOf("\n\n")) >= 0) {
          const block = buf.slice(0, i); buf = buf.slice(i + 2);
          const line = block.split("\n").find(l => l.startsWith("data:")); if (!line) continue;
          try { const d = JSON.parse(line.slice(5)); if (d.event === "message" && typeof d.message === "string") emit({ message: d.message }); } catch (e) {}
        }
      });
      r.on("end", retry); r.on("error", () => {});
    });
    s.req = req;
    req.on("error", retry);
  }
  connect();
}

function unsubscribe(topic){
  const s = subs.get(topic); if (!s) return;
  s.dead = true; clearTimeout(s.timer); try { s.req && s.req.destroy(); } catch (e) {}
  subs.delete(topic);
}

module.exports = { publish, subscribe, unsubscribe };
