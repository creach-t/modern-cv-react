import { sseToken, responseText } from "../aiClient";

// Régression : le classifieur de zone grise tombait toujours en hors_scope
// parce que Workers AI renvoie `response` en objet pour une sortie JSON.
describe("responseText", () => {
  test("objet / tableau JSON re-sérialisés", () => {
    expect(JSON.parse(responseText({ intent: "journey", confidence: 0.9 }))).toEqual({
      intent: "journey",
      confidence: 0.9,
    });
    expect(JSON.parse(responseText(["a", "b"]))).toEqual(["a", "b"]);
  });
  test("texte et valeurs simples", () => {
    expect(responseText("ok")).toBe("ok");
    expect(responseText(0)).toBe("0");
    expect(responseText(null)).toBe("");
  });
});

// Régression : les « 0 » disparaissaient des réponses (« 2024 » → « 224 »)
// parce que Workers AI envoie parfois `response` en nombre ou vide.
describe("sseToken", () => {
  test("privilégie choices[0].delta.content", () => {
    expect(sseToken({ response: "", choices: [{ delta: { content: "0" } }] })).toBe("0");
    expect(sseToken({ response: 2, choices: [{ delta: { content: "2" } }] })).toBe("2");
  });

  test("response numérique 0 conservé (ancien format sans choices)", () => {
    expect(sseToken({ response: 0 })).toBe("0");
    expect(sseToken({ response: "Bonjour" })).toBe("Bonjour");
  });

  test("chunk sans texte → chaîne vide", () => {
    expect(sseToken({})).toBe("");
    expect(sseToken({ response: null })).toBe("");
  });

  test("reconstitue « En 2024 » à partir de chunks réels", () => {
    const chunks = [
      { response: "En", choices: [{ delta: { content: "En" } }] },
      { response: " ", choices: [{ delta: { content: " " } }] },
      { response: 2, choices: [{ delta: { content: "2" } }] },
      { response: "", choices: [{ delta: { content: "0" } }] },
      { response: 2, choices: [{ delta: { content: "2" } }] },
      { response: 4, choices: [{ delta: { content: "4" } }] },
    ];
    expect(chunks.map(sseToken).join("")).toBe("En 2024");
  });
});
