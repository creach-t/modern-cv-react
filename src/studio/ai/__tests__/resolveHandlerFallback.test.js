import { resolveHandler } from "../intentHandlers";

const data = {
  projects: [{ id: "vectokid", fr: { label: "VectoKid", value: "app" }, technologies: ["React"] }],
};

describe("resolveHandler — repli quand un handler déterministe ne trouve pas son slot", () => {
  test("project_show with no resolvable project falls back to project_info (keeps project grounding)", () => {
    // Avant : retombait sur faq_general, qui n'a AUCUN fait projet — le LLM
    // pouvait inventer ou régurgiter des bouts de ses règles internes.
    const ctx = { message: "et ouvre le", language: "fr", data, state: {} };
    const result = resolveHandler("project_show", ctx);
    expect(result.type).toBe("llm");
    const factsSection = result.systemPrompt.split("=== FAITS")[1];
    expect(factsSection).toContain("VectoKid");
  });

  test("nav_section/action_ui misses still fall back to faq_general (no richer LLM handler fits)", () => {
    const ctx = { message: "bla bla bla", language: "fr", data, state: {} };
    const result = resolveHandler("nav_section", ctx);
    expect(result.type).toBe("llm");
    // faq_general (repli universel) porte profil + parcours + compétences +
    // projets condensés : c'est le contexte le plus large, pour ne rien
    // laisser à inventer (cf. faqGeneral.js). project_info, lui, n'a pas le parcours.
    const factsSection = result.systemPrompt.split("=== FAITS")[1];
    expect(factsSection).toContain("PARCOURS");
    expect(factsSection).toContain("COMPÉTENCES");
    expect(factsSection).toContain("VectoKid");
  });
});
