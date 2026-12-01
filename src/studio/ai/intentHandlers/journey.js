import { buildScopedPrompt, profileFacts, journeyFacts, projectsFacts } from "../promptFragments";

/**
 * Parcours, formation, reconversion, expérience.
 * La liste condensée des projets est incluse : une réponse de parcours cite
 * souvent un projet, et sans leur vrai descriptif le modèle les inventait
 * (« VectoKid, un jeu », « PARADE, une app de planning », vu en prod le 2026-12-01).
 */
export const resolve = ({ language, data, state }) => ({
  type: "llm",
  systemPrompt: buildScopedPrompt(language, state, [
    profileFacts(),
    journeyFacts(data, language),
    projectsFacts(data, language),
  ]),
});
