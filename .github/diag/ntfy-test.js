// Duas "pontas" do app trocando mensagens pelo ntfy.sh de verdade, usando app/ntfy.js
const n = require("../../app/ntfy.js");
(async () => {
  const topic = "sds" + require("crypto").randomBytes(20).toString("hex");
  const got = [];
  let opened = false;
  n.subscribe(topic, ev => { if (ev.open === true) opened = true; if (ev.message) got.push(ev.message); });
  const t0 = Date.now();
  while (!opened && Date.now() - t0 < 15000) await new Promise(r => setTimeout(r, 200));
  console.log("NTFYTEST escuta aberta:", opened, (Date.now() - t0) + "ms");
  const big = "x".repeat(3000);
  const codes = [await n.publish(topic, "abc.0.1.QUJD"), await n.publish(topic, "def.0.2." + big), await n.publish(topic, "def.1.2.fim")];
  console.log("NTFYTEST envios:", codes.join(","));
  const t1 = Date.now();
  while (got.length < 3 && Date.now() - t1 < 15000) await new Promise(r => setTimeout(r, 200));
  console.log("NTFYTEST recebidas:", got.length, "de 3 | tamanhos:", got.map(g => g.length).join(","), "| em", (Date.now() - t1) + "ms");
  n.unsubscribe(topic);
  console.log("NTFYTEST " + (got.length === 3 ? "OK" : "FALHOU"));
  process.exit(0);
})();
