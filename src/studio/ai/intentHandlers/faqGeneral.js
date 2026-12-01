import { buildScopedPrompt, profileFacts, skillsFacts, journeyFacts } from "../promptFragments";

/**
 * Questions générales (dispo, contact, localisation, « pourquoi l'embaucher »…)
 * ET repli universel quand un handler "deterministic" (nav_section/action_ui/
 * project_show) n'a pas réussi à résoudre son slot : le socle commun (toujours
 * inclus par buildScopedPrompt) porte déjà les règles d'action [[do:goto/project/...]],
 * donc le LLM peut encore agir correctement à partir de ce contexte général.
 *
 * Le parcours est inclus : sans lui, une question générale qui touche à
 * l'expérience (« il a déjà managé ? ») laissait le modèle combler le vide en
 * inventant (stagiaires, lead dev open-source… vu en prod le 2026-12-01).
 */
export const resolve = ({ language, data, state }) => ({
  type: "llm",
  systemPrompt: buildScopedPrompt(language, state, [
    profileFacts(),
    journeyFacts(data, language),
    skillsFacts(data, language),
  ]),
});
