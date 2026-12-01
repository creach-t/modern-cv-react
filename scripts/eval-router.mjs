#!/usr/bin/env node
/**
 * Évalue le routeur d'intentions sur scripts/router-eval.json avec les VRAIS
 * embeddings de prod (même calcul que src/studio/ai/intentRouter.js →
 * decideFromScores), sans navigateur ni LLM.
 *
 *   npm run eval:router            # résumé + erreurs
 *   npm run eval:router -- --all   # détail de chaque cas
 *
 * Trois issues possibles par cas :
 *  ✅ décidé juste (rapide, gratuit)
 *  🟡 zone grise → le classifieur LLM tranche (≈ +700 ms, quelques neurons)
 *  ❌ décidé FAUX sans LLM (le plus grave : aucune seconde chance)
 *
 * Boucle d'affinage : ajouter les messages mal routés (depuis /admin ou
 * server-llm/exports/analysis-*.md) au JSON → lancer → enrichir
 * intents.config.js → relancer, jusqu'à 0 ❌ et le moins de 🟡 possible.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")])
);
const BASE = (env.REACT_APP_LLM_API_URL || "https://api-llm.creachtheo.fr").replace(/\/$/, "");
const KEY = env.REACT_APP_LLM_API_KEY;
if (!KEY) throw new Error("REACT_APP_LLM_API_KEY manquante dans .env");

const cfg = await import(pathToFileURL(join(root, "src/studio/ai/intents.config.js")).href);
const { INTENTS, INTENT_IDS, GREY_ZONE_MARGIN, MIN_CONFIDENCE, HORS_SCOPE_DOMINANCE_MARGIN } = cfg;
const { cases } = JSON.parse(readFileSync(join(root, "scripts/router-eval.json"), "utf8"));
const showAll = process.argv.includes("--all");

// Copie fidèle de decideFromScores (intentRouter.js) : garder synchro.
const decide = (byIntent) => {
  const ranked = INTENT_IDS.filter((id) => id !== "hors_scope")
    .map((id) => ({ id, score: byIntent[id] ?? 0 }))
    .sort((a, b) => b.score - a.score);
  const [top1, top2] = ranked;
  const ambiguous = !top1 || top1.score < MIN_CONFIDENCE || (top2 && top1.score - top2.score < GREY_ZONE_MARGIN);
  if (!ambiguous && top1.score >= (INTENTS[top1.id]?.threshold ?? MIN_CONFIDENCE)) return { intent: top1.id, top: ranked };
  const hs = byIntent.hors_scope ?? 0;
  if (hs >= INTENTS.hors_scope.threshold && hs - (top1?.score ?? 0) >= HORS_SCOPE_DOMINANCE_MARGIN)
    return { intent: "hors_scope", top: ranked };
  return { intent: null, top: ranked };
};

const embed = async (texts) => {
  const out = [];
  for (let i = 0; i < texts.length; i += 90) {
    const res = await fetch(`${BASE}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({ text: texts.slice(i, i + 90) }),
    });
    if (!res.ok) throw new Error(`embed ${res.status} ${await res.text()}`);
    out.push(...(await res.json()).embeddings);
  }
  return out;
};
const cosine = (a, b) => {
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return d / (Math.sqrt(na) * Math.sqrt(nb));
};

const candidates = { fr: [], en: [] };
for (const lang of ["fr", "en"])
  for (const id of INTENT_IDS)
    for (const text of INTENTS[id].examples[lang] || INTENTS[id].examples.fr) candidates[lang].push({ intent: id, text });

const [frVecs, enVecs, msgVecs] = await Promise.all([
  embed(candidates.fr.map((c) => c.text)),
  embed(candidates.en.map((c) => c.text)),
  embed(cases.map((c) => c.message)),
]);
const vecs = { fr: frVecs, en: enVecs };

const res = { ok: 0, grey: 0, wrong: 0 };
const rows = [];
cases.forEach((c, i) => {
  const lang = c.lang === "en" ? "en" : "fr";
  const by = {};
  const nearest = {};
  candidates[lang].forEach((cand, j) => {
    const s = cosine(msgVecs[i], vecs[lang][j]);
    if (by[cand.intent] === undefined || s > by[cand.intent]) {
      by[cand.intent] = s;
      nearest[cand.intent] = cand.text;
    }
  });
  const d = decide(by);
  const kind = d.intent === null ? "grey" : d.intent === c.intent ? "ok" : "wrong";
  res[kind]++;
  const top = d.top.slice(0, 2).map((t) => `${t.id} ${t.score.toFixed(2)}`).join(" > ");
  const icon = { ok: "✅", grey: "🟡", wrong: "❌" }[kind];
  rows.push({ kind, line: `${icon} [${c.intent}] ${c.message}\n     → ${d.intent ?? "zone grise"} · ${top} · hors_scope ${(by.hors_scope ?? 0).toFixed(2)} · attendu ${(by[c.intent] ?? 0).toFixed(2)} (« ${nearest[c.intent]} »)` });
});

for (const r of rows) if (showAll || r.kind !== "ok") console.log(r.line);
const n = cases.length;
console.log(`\n${n} cas · ✅ ${res.ok} (${Math.round((res.ok / n) * 100)} %) · 🟡 zone grise ${res.grey} (${Math.round((res.grey / n) * 100)} %) · ❌ faux ${res.wrong}`);
process.exitCode = res.wrong ? 1 : 0;
