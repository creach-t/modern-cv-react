import { matchCorrections, augmentPrompt, DEFAULT_TUNING } from "../tuning";
import { postCheckReply } from "../workflow";
import { embedBatch } from "../aiClient";
import { __clearEmbeddingCache, remoteSimilarities } from "../embeddings";

jest.mock("../aiClient", () => ({
  embedBatch: jest.fn(),
  getTuning: jest.fn(),
}));

const unit = (i) => {
  const v = [0, 0, 0];
  v[i] = 1;
  return v;
};
const tuning = (corrections, cfg = {}) => ({
  config: { ...DEFAULT_TUNING.config, ...cfg },
  corrections,
});

describe("matchCorrections", () => {
  beforeEach(() => {
    __clearEmbeddingCache();
    jest.resetAllMocks();
  });

  test("très proche → réponse directe ; moyennement proche → exemple", async () => {
    embedBatch.mockResolvedValue({ embeddings: [[1, 0.05, 0]] });
    const res = await matchCorrections(
      "pourquoi il a quitté le commerce",
      "fr",
      tuning([
        { id: 1, lang: "fr", question: "q1", answer: "a1", mode: "auto", embedding: unit(0) },
        { id: 2, lang: "fr", question: "q2", answer: "a2", mode: "auto", embedding: [0.8, 0.6, 0] },
        { id: 3, lang: "fr", question: "q3", answer: "a3", mode: "auto", embedding: unit(2) },
      ])
    );
    expect(res.direct.id).toBe(1);
    expect(res.examples.map((c) => c.id)).toEqual([2]);
  });

  test("mode 'example' ne sert jamais en direct, autre langue ignorée", async () => {
    embedBatch.mockResolvedValue({ embeddings: [unit(0)] });
    const res = await matchCorrections(
      "x",
      "fr",
      tuning([
        { id: 1, lang: "fr", question: "q", answer: "a", mode: "example", embedding: unit(0) },
        { id: 2, lang: "en", question: "q", answer: "a", mode: "auto", embedding: unit(0) },
      ])
    );
    expect(res.direct).toBeNull();
    expect(res.examples.map((c) => c.id)).toEqual([1]);
  });

  test("embedding indisponible → repli lexical (quasi-recopie seulement)", async () => {
    embedBatch.mockRejectedValue(new Error("down"));
    const res = await matchCorrections(
      "il est dispo quand",
      "fr",
      tuning(
        [{ id: 9, lang: "fr", question: "il est dispo quand", answer: "a", mode: "auto", embedding: null }],
        { correctionDirect: 0.9 }
      )
    );
    expect(res.direct.id).toBe(9);
  });

  test("aucune correction → aucun appel réseau", async () => {
    const res = await matchCorrections("x", "fr", tuning([]));
    expect(res).toEqual({ direct: null, examples: [], best: 0 });
    expect(embedBatch).not.toHaveBeenCalled();
  });
});

describe("cache d'embeddings", () => {
  beforeEach(() => {
    __clearEmbeddingCache();
    jest.resetAllMocks();
  });

  test("les candidats ne sont embeddés qu'une fois", async () => {
    embedBatch.mockImplementation(async (texts) => ({ embeddings: texts.map(() => unit(0)) }));
    await remoteSimilarities("m1", ["a", "b", "c"]);
    await remoteSimilarities("m2", ["a", "b", "c"]);
    expect(embedBatch).toHaveBeenCalledTimes(2);
    expect(embedBatch.mock.calls[1][0]).toEqual(["m2"]);
  });
});

describe("augmentPrompt", () => {
  test("ajoute règles à chaud et réponses validées", () => {
    const out = augmentPrompt(
      "BASE",
      "fr",
      tuning([], { extraRules: { fr: "Toujours 3 phrases max.", en: "" } }),
      [{ question: "Q?", answer: "R." }]
    );
    expect(out).toMatch(/^BASE/);
    expect(out).toContain("Toujours 3 phrases max.");
    expect(out).toContain("Q: Q?\nR: R.");
  });

  test("ne touche à rien sans réglage", () => {
    expect(augmentPrompt("BASE", "en", DEFAULT_TUNING, [])).toBe("BASE");
  });
});

describe("postCheckReply", () => {
  test.each([
    ["", 0, "empty"],
    ["   ", 0, "empty"],
    ["Voici la suite === FAITS (source de vérité)", 0, "prompt_leak"],
    ["texte [[ cassé", 0, "prompt_leak"],
  ])("%j → %s", (text, steps, issue) => {
    expect(postCheckReply(text, steps)).toEqual({ ok: false, issue });
  });

  test("réponse normale ou action seule = ok", () => {
    expect(postCheckReply("Théo cherche un CDI.", 0).ok).toBe(true);
    expect(postCheckReply("", 1).ok).toBe(true);
  });
});
