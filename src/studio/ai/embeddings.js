/**
 * Similarité texte pour le routeur d'intentions : embeddings distants
 * (Worker Cloudflare, /embed) avec repli automatique sur une similarité
 * lexicale si l'endpoint est indisponible (pas encore déployé, en panne,
 * quota). Le routeur n'a pas à savoir lequel des deux est actif.
 *
 * Cache : les exemples d'intentions (~100 phrases) ne changent pas pendant
 * la visite. Avant, CHAQUE message les ré-embeddait tous (gros appel lent,
 * qui comptait dans le rate-limit 20 req/min du Worker). Désormais seuls les
 * textes jamais vus partent au réseau : dès le 2e message, on n'embedde plus
 * que le message lui-même — dont le vecteur est réutilisé par tuning.js pour
 * comparer aux corrections validées, sans second appel.
 */
import { embedBatch } from "./aiClient";
import { tokenize, jaccard } from "./textUtils";

const VEC_CACHE_MAX = 400;
const vecCache = new Map(); // texte -> number[]

const remember = (text, vec) => {
  if (vecCache.has(text)) vecCache.delete(text);
  vecCache.set(text, vec);
  if (vecCache.size > VEC_CACHE_MAX) vecCache.delete(vecCache.keys().next().value);
};

export const cosine = (a, b) => {
  if (!a || !b) return 0;
  const n = Math.min(a.length, b.length);
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
};

/**
 * Vecteurs de `texts` (même ordre), en n'envoyant au Worker que ceux absents
 * du cache. Lève une erreur si le réseau échoue (l'appelant retombe sur le
 * lexical).
 */
export const embedTexts = async (texts, { signal } = {}) => {
  const missing = [...new Set(texts.filter((t) => !vecCache.has(t)))];
  if (missing.length) {
    const { embeddings } = await embedBatch(missing, { signal });
    if (!Array.isArray(embeddings) || embeddings.length !== missing.length) {
      throw new Error("embed: réponse inattendue");
    }
    missing.forEach((t, i) => remember(t, embeddings[i]));
  }
  return texts.map((t) => vecCache.get(t));
};

/** Vecteur déjà calculé pour ce texte (ou null) — aucune requête réseau. */
export const cachedVector = (text) => vecCache.get(text) || null;

/**
 * Similarité entre `message` et chaque texte de `candidates`.
 * @returns {Promise<number[]>} un score par candidat, même ordre que `candidates`.
 */
export const remoteSimilarities = async (message, candidates, { signal } = {}) => {
  const [msgVec, ...candidateVecs] = await embedTexts([message, ...candidates], { signal });
  return candidateVecs.map((v) => cosine(msgVec, v));
};

/** Repli sans réseau : Jaccard sur tokens. Toujours disponible. */
export const lexicalSimilarities = (message, candidates) => {
  const msgTokens = tokenize(message);
  return candidates.map((c) => jaccard(msgTokens, tokenize(c)));
};

/** Réservé aux tests. */
export const __clearEmbeddingCache = () => vecCache.clear();
