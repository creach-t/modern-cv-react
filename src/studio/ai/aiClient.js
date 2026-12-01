/**
 * Client de l'assistant IA (api-llm.creachtheo.fr).
 *
 * SÉCURITÉ : la clé n'est JAMAIS en dur. Elle est lue depuis
 * process.env.REACT_APP_LLM_API_KEY (fichier .env, non commité).
 * ⚠️ En CRA, cette variable est injectée dans le bundle public au build :
 * elle est donc extractible côté client. Le rate-limit client (AssistantWidget)
 * est donc contournable : ce n'est qu'un garde-fou UX, pas une sécurité.
 *
 * TODO (infra, hors de ce fichier) : ajouter un proxy nginx qui injecte le
 * header Authorization côté serveur, puis pointer REACT_APP_LLM_API_URL vers
 * "/api" et laisser REACT_APP_LLM_API_KEY vide. La clé ne quitte alors plus le
 * VPS et le quota devient réellement protégé (rate-limit à faire côté proxy).
 */
const BASE_URL = (
  process.env.REACT_APP_LLM_API_URL || "https://api-llm.creachtheo.fr"
).replace(/\/$/, "");
const API_KEY = process.env.REACT_APP_LLM_API_KEY || "";

// Alias DYNAMIQUES résolus par le Worker depuis la config éditable à chaud
// (page /admin) : "assistant" = modèle des réponses (+ chaîne de repli si le
// modèle tombe — cf. le retrait de Llama 3.1 8B par Cloudflare le 2026-11-20),
// "assistant-aux" = petit modèle des tâches courtes (classifieur, relances).
// Changer de modèle ne demande donc plus ni build ni redéploiement du site.
export const DEFAULT_MODEL = process.env.REACT_APP_LLM_MODEL || "assistant";
export const AUX_MODEL = "assistant-aux";

// Plafond de tokens en sortie. Workers AI applique un cap par défaut bas
// (~256) qui TRONQUE la réponse : or le tag d'action ([[do:…]] / [[plan:…]])
// est en FIN de message, donc coupé → action annoncée mais jamais exécutée.
// On force donc une valeur plus haute (configurable via .env).
// Pour l'alias "assistant", on n'envoie RIEN : le Worker applique la valeur
// réglée à chaud dans /admin (maxTokens, temperature).
export const MAX_TOKENS =
  parseInt(process.env.REACT_APP_LLM_MAX_TOKENS, 10) > 0
    ? parseInt(process.env.REACT_APP_LLM_MAX_TOKENS, 10)
    : null;

// Libellé affiché du modèle (« Propulsé par … »). L'alias technique (ex. "fast")
// n'étant pas parlant, on privilégie REACT_APP_LLM_MODEL_LABEL ; sinon on
// retombe sur un libellé lisible connu, puis sur l'alias brut.
const MODEL_LABELS = {
  fast: "Llama 3.2 3B · Cloudflare",
  "llama-8b": "Llama 3.2 3B · Cloudflare",
  "llama-3b": "Llama 3.2 3B · Cloudflare",
  "llama-70b": "Llama 3.3 70B · Cloudflare",
  "llama-4": "Llama 4 Scout 17B · Cloudflare",
  mistral: "Mistral Small 24B · Cloudflare",
  "qwen-coder": "Qwen 2.5 Coder 32B · Cloudflare",
};
// Libellé à partir d'un alias OU d'un identifiant "@cf/…" (en-tête X-Model).
export const modelLabel = (model) => {
  if (!model) return "Cloudflare Workers AI";
  if (MODEL_LABELS[model]) return MODEL_LABELS[model];
  const RAW = {
    "mistral-small": MODEL_LABELS.mistral,
    "llama-4-scout": MODEL_LABELS["llama-4"],
    "llama-3.3-70b": MODEL_LABELS["llama-70b"],
    "llama-3.2-3b": MODEL_LABELS["llama-3b"],
  };
  const hit = Object.keys(RAW).find((k) => model.includes(k));
  return hit ? RAW[hit] : model.replace(/^@cf\/[^/]+\//, "");
};
export const MODEL_LABEL =
  process.env.REACT_APP_LLM_MODEL_LABEL ||
  (MODEL_LABELS[DEFAULT_MODEL] ? MODEL_LABELS[DEFAULT_MODEL] : "Cloudflare Workers AI");

export const isAIConfigured = () => Boolean(API_KEY);

const authHeaders = () => {
  const h = { "Content-Type": "application/json" };
  // Si un proxy gère l'auth (REACT_APP_LLM_API_URL = "/api"), pas de clé côté client.
  if (API_KEY) h.Authorization = `Bearer ${API_KEY}`;
  return h;
};

const errorMessage = (status) => {
  switch (status) {
    case 401:
      return "auth";
    case 429:
      return "quota";
    case 502:
    case 503:
      return "unavailable";
    default:
      return "error";
  }
};

/**
 * Texte d'une réponse non-streamée. ⚠️ Workers AI parse lui-même une sortie
 * qui ressemble à du JSON et renvoie alors `response` en OBJET (ou tableau) :
 * `String(obj)` donnait "[object Object]", si bien que le classifieur de zone
 * grise et les suggestions de relance échouaient systématiquement.
 */
export const responseText = (r) => {
  if (r == null) return "";
  return typeof r === "string" ? r : typeof r === "object" ? JSON.stringify(r) : String(r);
};

/**
 * Extrait le texte d'un chunk SSE de Workers AI.
 *
 * ⚠️ Bug réel (2026-12) : sur certains modèles (Mistral Small, Llama 3.2…),
 * le champ historique `response` arrive parfois en NOMBRE (`0`, `1`…) voire
 * vide alors que le token est un chiffre. L'ancien `json.response || ""`
 * jetait donc tous les « 0 » : « 2024 » s'affichait « 224 », « 10 ans »
 * devenait « 1 ans ». Le champ OpenAI `choices[0].delta.content` est fiable :
 * on le privilégie, et on convertit `response` en chaîne sans test de vérité.
 */
export const sseToken = (json) => {
  const delta = json?.choices?.[0]?.delta;
  if (delta && typeof delta.content === "string") return delta.content;
  const r = json?.response;
  return r == null ? "" : String(r);
};

/**
 * Envoie une conversation et streame la réponse token par token.
 * @param {{messages: Array, model?: string, signal?: AbortSignal, onToken?: (t:string)=>void}} opts
 * @returns {Promise<string>} le texte complet
 */
export const streamChat = async ({
  messages,
  model = DEFAULT_MODEL,
  signal,
  onToken,
  onMeta,
}) => {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      messages,
      model,
      stream: true,
      ...(MAX_TOKENS ? { max_tokens: MAX_TOKENS } : {}),
    }),
    signal,
  });

  if (!res.ok) {
    const err = new Error(`chat failed: ${res.status}`);
    err.kind = errorMessage(res.status);
    err.status = res.status;
    throw err;
  }
  // Modèle réellement utilisé (peut différer si le Worker a basculé sur un repli).
  onMeta?.({ model: res.headers.get("X-Model") || null });

  // Pas de flux lisible → fallback non-stream
  if (!res.body || !res.body.getReader) {
    const data = await res.json();
    const text = responseText(data.response);
    onToken?.(text);
    return text;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") return full;
      try {
        const token = sseToken(JSON.parse(payload));
        if (token) {
          full += token;
          onToken?.(token);
        }
      } catch {
        /* ligne SSE partielle : ignorée */
      }
    }
  }
  return full;
};

/**
 * Envoie une conversation SANS streaming et renvoie le texte complet.
 * Utilisé par le classifieur d'intentions (zone grise) : réponse courte,
 * pas besoin de token-par-token.
 */
export const chatOnce = async ({ messages, model = AUX_MODEL, signal, maxTokens }) => {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      messages,
      model,
      stream: false,
      ...(maxTokens || MAX_TOKENS ? { max_tokens: maxTokens || MAX_TOKENS } : {}),
    }),
    signal,
  });
  if (!res.ok) {
    const err = new Error(`chat failed: ${res.status}`);
    err.kind = errorMessage(res.status);
    throw err;
  }
  const data = await res.json();
  return responseText(data.response);
};

/**
 * Embeddings distants pour le routeur d'intentions (voir embeddings.js).
 * Endpoint /embed du Worker (@cf/baai/bge-m3, multilingue, 1024 dim — le
 * modèle peut changer côté serveur sans casser le client : on ne suppose
 * JAMAIS de dimension fixe, cosine() dans embeddings.js s'adapte à la
 * longueur des vecteurs reçus).
 * Rate limit Worker : 20 req/min/IP (compteur séparé de /chat). Sur 429/erreur,
 * on laisse l'appelant (embeddings.js) retomber sur la similarité lexicale —
 * aucune logique de retry ici, le repli est le filet de sécurité voulu.
 * @param {string[]} texts
 * @returns {Promise<{embeddings: number[][]}>} même ordre que `texts`.
 */
export const embedBatch = async (texts, { signal } = {}) => {
  const res = await fetch(`${BASE_URL}/embed`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ text: texts }),
    signal,
  });
  if (!res.ok) {
    const err = new Error(`embed failed: ${res.status}`);
    err.kind = errorMessage(res.status);
    throw err;
  }
  return res.json();
};

// ---------------------------------------------------------------------------
// Réglage à chaud, logs et feedback (routes /assistant/* du Worker, voir
// server-llm/src/assistant.js). Tout est "best effort" : une panne de ces
// routes ne doit JAMAIS casser la conversation.
// ---------------------------------------------------------------------------

export const getTuning = async ({ signal } = {}) => {
  const res = await fetch(`${BASE_URL}/assistant/config`, { headers: authHeaders(), signal });
  if (!res.ok) throw new Error(`config failed: ${res.status}`);
  return res.json();
};

export const postLog = async (entry) => {
  try {
    const res = await fetch(`${BASE_URL}/assistant/log`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(entry),
      keepalive: true,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.id ?? null;
  } catch {
    return null;
  }
};

export const postFeedback = async (id, rating) => {
  try {
    await fetch(`${BASE_URL}/assistant/feedback`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ id, rating }),
    });
  } catch {
    /* ignore */
  }
};

export const API_BASE_URL = BASE_URL;
