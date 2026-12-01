import { buildScopedPrompt, profileFacts, skillsFacts, projectsFacts } from "../promptFragments";

/**
 * Compétences / stack technique. Les projets (condensés) servent de preuves
 * concrètes et évitent que le modèle invente où une techno a été utilisée.
 */
export const resolve = ({ language, data, state }) => ({
  type: "llm",
  systemPrompt: buildScopedPrompt(language, state, [
    profileFacts(),
    skillsFacts(data, language),
    projectsFacts(data, language),
  ]),
});
