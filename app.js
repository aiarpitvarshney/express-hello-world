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

const AJO_URL =
  "https://dcs.adobedc.net/collection/d5ccda3dccd7d1d4d91618bcf2aff74d51ba1038241745289f2a614a2fcfee53?syncValidation=false";

// Taken from the AJO cURL. This is a live bearer token; prefer an env var before sharing this file.
const AJO_TOKEN =
  "eyJhbGciOiJSUzI1NiIsIng1dSI6Imltc19uYTEta2V5LWF0LTEuY2VyIiwia2lkIjoiaW1zX25hMS1rZXktYXQtMSIsIml0dCI6ImF0In0.eyJpZCI6IjE3OTYzNzE4NjQyNDBfYWNjOTU5YWUtOWQwMi00OWExLWExYjEtZmZhYjMxYTAzYjMzX3V3MiIsIm9yZyI6IjY1QjIyOUFFNUVENjM3QTAwQTQ5NUU5NkBBZG9iZU9yZyIsInR5cGUiOiJhY2Nlc3NfdG9rZW4iLCJjbGllbnRfaWQiOiI4Y2ViNDNlMmE4NDc0ZjZlOTlkNmQ0MDBjM2E0MDU5MiIsInVzZXJfaWQiOiI4N0NEMjZEOTY1MDk4MzlCMEE0OTVDQTlAdGVjaGFjY3QuYWRvYmUuY29tIiwiYXMiOiJpbXMtbmExIiwiYWFfaWQiOiI4N0NEMjZEOTY1MDk4MzlCMEE0OTVDQTlAdGVjaGFjY3QuYWRvYmUuY29tIiwiY3RwIjozLCJtb2kiOiJjNDdhY2U4ZiIsImV4cGlyZXNfaW4iOiI4NjQwMDAwMCIsInNjb3BlIjoib3BlbmlkLHNlc3Npb24sQWRvYmVJRCxyZWFkX29yZ2FuaXphdGlvbnMsYWRkaXRpb25hbF9pbmZvLnByb2plY3RlZFByb2R1Y3RDb250ZXh0IiwiY3JlYXRlZF9hdCI6IjE3OTYzNzE4NjQyNDAifQ.XeYH8PfgLzQ551-r631cgbNNxjGJdyI4Jr3FFUucxWoroNr-aB3vc3KfsGxveRD5nUdKnLLs9xDif5BxedYRY-Xkn0aOF21sroLFmEyy174VKCV19PsCxbjYx920ejhMVrgz5u1PmrVufDCf_Yy-mPXMwULtbGeh-tf_xCjDQjMo3xSU6Vrl6RRMjbGlJY7l4HOPSSekNi6tfZLZxvDCDJ9UOGZXCBPrY4w2Q7KSfC5Hc4n_xGgsCA_K9H9IkM4ukiOcTmpsU3qQogB1LkeVAqmLcW65jBRJK9Ha6jsn_N75yrLRIhsID1ynGgrNwXD-NhGMjAvnh31opy7RRg4u_g";

function withPlus(phone) {
  return phone.startsWith("+") ? phone : `+${phone}`;
}

async function sendAjoEvent(phone) {
  const payload = {
    header: {
      schemaRef: {
        id: "https://ns.adobe.com/aeppsemea/schemas/5c5db355d0573c5e8fd9b122b4f6518108597eec08b57491",
        contentType: "application/vnd.adobe.xed-full+json;version=1.0",
      },
      imsOrgId: "65B229AE5ED637A00A495E96@AdobeOrg",
      datasetId: "6b111c50276151341b1a7ff9",
      source: {
        name: "App Events Streaming Flow",
      },
    },
    body: {
      xdmMeta: {
        schemaRef: {
          id: "https://ns.adobe.com/aeppsemea/schemas/5c5db355d0573c5e8fd9b122b4f6518108597eec08b57491",
          contentType: "application/vnd.adobe.xed-full+json;version=1.0",
        },
      },
      xdmEntity: {
        _aeppsemea: {
          Identification: {
            phone,
            emailId: "arpit.varshney@tothenew.com",
          },
        },
        _id: "ee2245a4-ed7f-44a1-9d10-c4356efa8ead",
        eventType: "coupon.request",
        timestamp: new Date().toISOString(),
      },
    },
  };

  const response = await fetch(AJO_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${AJO_TOKEN}`,
      "Content-Type": "application/json",
      "sandbox-name": "tothenew3",
      "x-adobe-flow-id": "cee10e92-82ef-46c7-ad13-9829073dabc1",
    },
    body: JSON.stringify(payload),
  });

  const responseText = await response.text();
  console.log("AJO response status:", response.status);
  console.log("AJO response body:", responseText);
}

// 2. Incoming messages / status updates (POST)
function receive(req, res) {
  // Meta ko turant 200 dena zaroori hai, warna woh retry karta hai
  res.sendStatus(200);

  console.log("Incoming webhook:", JSON.stringify(req.body, null, 2));

  const change = req.body?.entry?.[0]?.changes?.[0];
  const value = change?.value;
  const field = change?.field;
  const msg = value?.messages?.[0];
  const profileName = value?.contacts?.[0]?.profile?.name || "";

  if (msg) {
    console.log(`Message from ${msg.from} (${msg.type}):`, msg.text?.body || "");
  }
  if (value?.statuses?.[0]) {
    const s = value.statuses[0];
    console.log(`Status: ${s.status} for message ${s.id} to ${s.recipient_id}`);
  }

  if (profileName.trim().toLowerCase() === "anubhav" && field === "messages" && msg?.from) {
    const phone = withPlus(msg.from);
    console.log("Forwarding to AJO for", phone);
    sendAjoEvent(phone).catch((err) => {
      console.error("AJO request failed:", err);
    });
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
