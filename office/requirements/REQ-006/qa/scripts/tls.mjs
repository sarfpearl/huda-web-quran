// https front for www.hudaguidance.com -> http://127.0.0.1:<target>   usage: node tls.mjs <listenPort> <targetPort>
import https from "node:https";
import http from "node:http";
import fs from "node:fs";
const S = "/private/tmp/claude-502/s/013597207402/scratchpad";
const [lp, tp] = process.argv.slice(2);
https.createServer({ key: fs.readFileSync(S + "/key.pem"), cert: fs.readFileSync(S + "/cert.pem") }, (req, res) => {
  const up = http.request({ host: "127.0.0.1", port: +tp, path: req.url, method: req.method, headers: { ...req.headers, host: "localhost:" + tp } }, (r) => {
    res.writeHead(r.statusCode, r.headers); r.pipe(res);
  });
  up.on("error", () => res.end());
  req.pipe(up);
}).listen(+lp, "127.0.0.1", () => console.log("tls up", lp));
