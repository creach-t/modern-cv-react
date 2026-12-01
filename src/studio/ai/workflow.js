/**
 * Workflow d'un tour de conversation, étape par étape, avec trace horodatée
 * envoyée dans les logs (visible dans /admin) :
 *
 *   config → classify → corrections → handler → generate → postcheck → log
 *
 * La trace permet de voir, pour une mauvaise réponse, OÙ ça a dérapé :
 * mauvaise intention ? correction pas déclenchée ? modèle de repli ? réponse
 * vide ou fuite du prompt rattrapée par le postcheck ?
 */

export const createTrace = () => {
  const t0 = performance.now();
  let last = t0;
  const steps = [];
  return {
    step(name, info = {}) {
      const nowTs = performance.now();
      steps.push({ step: name, ms: Math.round(nowTs - last), ...info });
      last = nowTs;
    },
    elapsed: () => Math.round(performance.now() - t0),
    toJSON: () => steps,
  };
};

// Morceaux du prompt système qui ne doivent JAMAIS apparaître dans une
// réponse : s'ils fuient, la réponse part à la poubelle (et c'est loggé).
const LEAK_RE =
  /===|\bFAITS \(source|\bSOURCE OF TRUTH\b|\bINSTRUCTION:|\bACTIONS ?—|\bSTYLE \((impératif|imperative)\)|\[\[(?!do:|plan:|tour)/i;

/**
 * Contrôle qualité de la réponse générée.
 * @param {string} visibleText - texte affiché (tags déjà retirés)
 * @param {number} stepCount - nombre d'actions extraites de la réponse
 * @returns {{ok: boolean, issue: string|null}}
 */
export const postCheckReply = (visibleText, stepCount = 0) => {
  const text = (visibleText || "").trim();
  if (!text && stepCount === 0) return { ok: false, issue: "empty" };
  if (LEAK_RE.test(text)) return { ok: false, issue: "prompt_leak" };
  return { ok: true, issue: null };
};

export const FALLBACK_REPLY = {
  fr: "Je préfère ne pas te répondre n'importe quoi sur ce point 🙂 Théo te répondra mieux que moi : creach.t@gmail.com.",
  en: "I'd rather not make something up on that one 🙂 Théo will answer better than me: creach.t@gmail.com.",
};

// Identifiant de session aléatoire (par onglet) : regroupe les tours d'une
// même conversation dans les logs, sans rien identifier de la personne.
export const sessionId = () => {
  try {
    let id = sessionStorage.getItem("studio_ai_session");
    if (!id) {
      id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      sessionStorage.setItem("studio_ai_session", id);
    }
    return id;
  } catch {
    return null;
  }
};
