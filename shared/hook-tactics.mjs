import library from '../copy-engine/hook-mill-tactics.json' with { type: 'json' };

// Step 3 develops a narrative, rather than a listicle or a stand-alone sales offer.
// Evidence-dependent tactics stay unavailable until the brief has an explicit evidence-approval workflow.
const storyFirst = new Set(['aspirational', 'belief', 'challenge', 'contrast', 'contrarian', 'curiosity', 'demographic_callout', 'direct_address', 'directive', 'if_then', 'question', 'relatability', 'reverse_psychology', 'storytelling', 'warning']);
export const storyHookTactics = library.tactics.filter(t => storyFirst.has(t.id) && t.requiresEvidence.length === 0);
const byId = new Map(storyHookTactics.map(t => [t.id, t]));

export function hookTacticPrompt() {
  const candidates = storyHookTactics.map(t => ({ id: t.id, name: t.name, job: t.function, build: t.constructionPrinciple, risk: t.riskNote }));
  const barriers = library.barriers.map(b => ({ id: b.id, job: b.strategicJob, candidates: b.candidates.filter(id => byId.has(id)) }));
  return `HOOK MILL TACTIC SELECTION. This is a practitioner planning library, not a validated psychological model or a promise of engagement.
Infer the primary communication barrier from the locked audience, objective and approved story. Do not assume an awareness stage as fact or invent student rationale. Choose THREE DIFFERENT eligible tactic IDs that address that barrier, using a complementary barrier only when needed for genuinely different treatments. Do not default to question/contrast/action in every campaign. Fit the tactic to the story; do not distort the story to fit a tactic. If the brief lacks proof for a trust barrier, do not manufacture it: earn attention through the approved experience instead.
Barriers: ${JSON.stringify(barriers)}
Eligible story-first tactics: ${JSON.stringify(candidates)}
Evidence-dependent statistics, authority, social proof, admissions, bold claims, guarantees, price offers, scarcity and deadline tactics are NOT eligible in this studio because no supporting evidence has been explicitly approved. A character's supplied quiz deadline may remain in a story, but does not authorize a fabricated offer deadline or an Urgency/FOMO campaign. Likewise, a normal question about the supplied dilemma needs no statistic.
For each captionVariants item return hookTacticId and a short hookReason explaining how its FIRST LINE actually applies the tactic to this audience and story. This is an AI explanation of its creative choice, not a claim about the student's reasoning. Use the tactic's name as part of the option label, but never print a tactic label inside primaryText.
Do a PAYOFF CHECK: curiosity closes its loop; a question is answered through the story; a contrast uses a fair common dimension; a challenge delivers a safe achievable action; a warning supplies a proportionate protective action. Do not use reverse psychology, stereotypes, threats or fabricated confessions merely to seem dramatic. Re-read the complete caption: the hook must earn the next beat and the body must deliver its promise. Three IDs attached to equivalent openings do not count as three tactics. Preserve the hook-first narrative, factual constraints, word limit and one final CTA.`;
}

export function normalizeHookTactics(result) {
  if (!Array.isArray(result.captionVariants)) return result;
  return { ...result, captionVariants: result.captionVariants.map(option => {
    const tactic = byId.get(option.hookTacticId);
    // Names and cautions always come from the supplied library, not generated metadata.
    const { hookTacticName: _name, hookRiskNote: _risk, ...rest } = option;
    return { ...rest, ...(tactic ? { hookTacticName: tactic.name, ...(tactic.flagAlways ? { hookRiskNote: tactic.riskNote } : {}) } : {}) };
  }) };
}

export function hookTacticIssues(result) {
  const options = result.captionVariants;
  // Existing saved drafts and older responses remain usable without tactic metadata.
  if (!Array.isArray(options) || !options.some(option => option.hookTacticId != null)) return [];
  const issues = [];
  const seen = new Set();
  for (const [index, option] of options.entries()) {
    if (!byId.has(option.hookTacticId)) issues.push(`Caption option ${index + 1}: Choose an eligible story-first hook tactic without unapproved evidence claims.`);
    else if (seen.has(option.hookTacticId)) issues.push(`Caption option ${index + 1}: Use a different hook tactic, not another version of ${byId.get(option.hookTacticId).name}.`);
    seen.add(option.hookTacticId);
  }
  return issues;
}
