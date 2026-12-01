/**
 * Réglage "à chaud" de l'assistant, piloté depuis creachtheo.fr/admin sans
 * rebuild ni redéploiement :
 *  - config : interrupteur, règles de prompt supplémentaires, seuils…
 *    (le modèle / la température s'appliquent directement côté Worker) ;
 *  - corrections : paires question → réponse validées par Théo. Un message
 *    très proche d'une question corrigée reçoit la réponse telle quelle (zéro
 *    appel LLM, zéro risque d'invention) ; un message moyennement proche voit
 *    les paires injectées en exemples prioritaires dans le prompt.
 *
 * Tout échec réseau retombe sur la config par défaut : jamais bloquant.
 */
import { getTuning } from "./aiClient";
import { cachedVector, cosine, embedTexts } from "./embeddings";
import { tokenize, jaccard } from "./textUtils";

const TTL_MS = 60_000;

export const DEFAULT_TUNING = {
  config: {
    enabled: true,
    correctionDirect: 0.9,
    correctionExample: 0.5,
    extraRules: { fr: "", en: "" },
    maintenanceMessage: { fr: "", en: "" },
  },
  corrections: [],
};

let cache = { at: 0, value: null, inflight: null };

/** Config + corrections, mises en cache 60 s (une modif dans /admin est visible en ≤ 1 min). */
export const loadTuning = async ({ signal } = {}) => {
  if (cache.value && Date.now() - cache.at < TTL_MS) return cache.value;
  if (cache.inflight) return cache.inflight;
  cache.inflight = getTuning({ signal })
    .then((data) => {
      const value = {
        config: { ...DEFAULT_TUNING.config, ...(data?.config || {}) },
        corrections: Array.isArray(data?.corrections) ? data.corrections : [],
      };
      cache = { at: Date.now(), value, inflight: null };
      return value;
    })
    .catch(() => {
      cache.inflight = null;
      return cache.value || DEFAULT_TUNING;
    });
  return cache.inflight;
};

export const __resetTuningCache = () => {
  cache = { at: 0, value: null, inflight: null };
};

/**
 * Compare le message aux corrections de la langue courante.
 * @returns {{direct: object|null, examples: object[], best: number}}
 *  - direct : correction à servir telle quelle (score >= correctionDirect, mode ≠ "example")
 *  - examples : jusqu'à 3 corrections à injecter dans le prompt (score >= correctionExample, mode ≠ "direct")
 */
export const matchCorrections = async (message, language, tuning, { signal } = {}) => {
  const lang = language === "en" ? "en" : "fr";
  const { config, corrections } = tuning || DEFAULT_TUNING;
  const pool = (corrections || []).filter((c) => (c.lang || "fr") === lang);
  if (!pool.length) return { direct: null, examples: [], best: 0 };

  let msgVec = cachedVector(message);
  if (!msgVec) {
    try {
      [msgVec] = await embedTexts([message], { signal });
    } catch {
      msgVec = null;
    }
  }
  const msgTokens = tokenize(message);
  const scored = pool
    .map((c) => {
      // Lexical en secours (embedding indisponible) : plus strict, il ne
      // capte que les quasi-recopies.
      const score =
        msgVec && Array.isArray(c.embedding)
          ? cosine(msgVec, c.embedding)
          : jaccard(msgTokens, tokenize(c.question)) * 0.95;
      return { ...c, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0]?.score || 0;
  const direct =
    scored.find((c) => c.mode !== "example" && c.score >= config.correctionDirect) || null;
  const examples = scored
    .filter((c) => c !== direct && c.mode !== "direct" && c.score >= config.correctionExample)
    .slice(0, 3);
  return { direct, examples, best };
};

/**
 * Ajoute au prompt système (déjà composé par le handler de l'intention) les
 * règles supplémentaires et les réponses validées proches de la question.
 */
export const augmentPrompt = (systemPrompt, language, tuning, examples = []) => {
  const lang = language === "en" ? "en" : "fr";
  const extra = (tuning?.config?.extraRules?.[lang] || "").trim();
  const parts = [systemPrompt];
  if (extra) {
    parts.push(
      lang === "en"
        ? `=== EXTRA RULES FROM THÉO (take precedence over the above) ===\n${extra}`
        : `=== CONSIGNES SUPPLÉMENTAIRES DE THÉO (prioritaires sur ce qui précède) ===\n${extra}`
    );
  }
  if (examples.length) {
    const pairs = examples.map((c) => `Q: ${c.question}\nR: ${c.answer}`).join("\n\n");
    parts.push(
      lang === "en"
        ? `=== ANSWERS VALIDATED BY THÉO (source of truth: reuse their facts, rephrase freely) ===\n${pairs}`
        : `=== RÉPONSES VALIDÉES PAR THÉO (source de vérité : reprends leurs faits, reformule librement) ===\n${pairs}`
    );
  }
  return parts.join("\n\n");
};
