const express = require("express");
const app = express();
const port = process.env.PORT || 3001;

// Meta Console ke "Verify token" field mein yahi value daalein.
// Render dashboard -> Environment mein VERIFY_TOKEN set karein, warna default use hoga.
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "123456";

app.use(express.json());

// 1. Meta verification (GET)
// Meta bhejta hai: ?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...
function verify(req, res) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verified");
    return res.status(200).type("text/plain").send(challenge);
  }
  if (mode) {
    console.log("Verification failed: token mismatch");
    return res.sendStatus(403);
  }
  // Browser se kholne par simple health check
  return res.status(200).send("WhatsApp webhook is running");
}

// 2. Incoming messages / status updates (POST)
function receive(req, res) {
  // Meta ko turant 200 dena zaroori hai, warna woh retry karta hai
  res.sendStatus(200);

  console.log("Incoming webhook:", JSON.stringify(req.body, null, 2));

  const value = req.body?.entry?.[0]?.changes?.[0]?.value;
  const msg = value?.messages?.[0];
  if (msg) {
    console.log(`Message from ${msg.from} (${msg.type}):`, msg.text?.body || "");
    // TODO: yahan AJO webhook ko forward karein aur AEP ko XDM event bhejein
  }
  if (value?.statuses?.[0]) {
    const s = value.statuses[0];
    console.log(`Status: ${s.status} for message ${s.id} to ${s.recipient_id}`);
  }
}

// Root aur /webhook dono par chalega
app.get("/", verify);
app.get("/webhook", verify);
app.post("/", receive);
app.post("/webhook", receive);

const server = app.listen(port, () => console.log(`Webhook listening on port ${port}`));
server.keepAliveTimeout = 120 * 1000;
server.headersTimeout = 120 * 1000;
