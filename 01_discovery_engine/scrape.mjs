import gplay from "google-play-scraper";
import fs from "fs";
import path from "path";

const OUT_DIR = path.resolve(
  "D:/z Milestone Project/Settled by Splitwise/01_discovery_engine/data"
);
fs.mkdirSync(OUT_DIR, { recursive: true });

function isHighSignal(item) {
  const t = `${item.title || ""} ${item.text || ""}`.toLowerCase();
  const keywords = [
    "settle",
    "upi",
    "gpay",
    "phonepe",
    "paytm",
    "trip",
    "flatmate",
    "roommate",
    "owe",
    "owes",
    "math",
    "calculate",
    "awkward",
    "remind",
    "delay",
    "pending",
    "open",
    "month",
    "week",
    "group",
    "split",
    "friend",
    "trust",
    "verify",
    "pro",
    "limit",
  ];
  const wordCount = t.split(/\s+/).length;
  if (wordCount < 8) return false;
  return keywords.some((k) => t.includes(k));
}

async function main() {
  console.log("Fetching Google Play Store reviews for Splitwise (India)...");
  const res = await gplay.reviews({
    appId: "com.Splitwise.SplitwiseMobile",
    lang: "en",
    country: "in",
    sort: gplay.sort.NEWEST,
    num: 2500,
  });

  const raw = (res.data || []).map((r, idx) => ({
    id: `play_${r.id || idx}`,
    source: "Google Play Store (India)",
    rating: r.score,
    title: "",
    text: r.text || "",
    date: r.date || "",
  }));

  const highSignal = raw.filter(isHighSignal);

  fs.writeFileSync(
    path.join(OUT_DIR, "raw_corpus.json"),
    JSON.stringify(raw, null, 2)
  );
  fs.writeFileSync(
    path.join(OUT_DIR, "high_signal_corpus.json"),
    JSON.stringify(highSignal, null, 2)
  );

  const stats = {
    totalRaw: raw.length,
    playStoreRaw: raw.length,
    noiseFilteredOut: raw.length - highSignal.length,
    highSignalCount: highSignal.length,
    scrapedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(OUT_DIR, "scrape_stats.json"),
    JSON.stringify(stats, null, 2)
  );

  console.log("Done:", stats);
}

main();
