// Opt-in real-provider comparison using fictional source stories. Consumes API usage.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { storyHookTactics } from '../shared/hook-tactics.mjs';
import { copyIssues } from '../shared/copy.mjs';
import { presentationIssues } from '../shared/creative.mjs';
const origin = process.env.STORYLAB_URL;
assert(origin, 'Set STORYLAB_URL to an explicitly selected deployment.');
const briefs = JSON.parse(await fs.readFile('src/prebuilt-creative-briefs.json', 'utf8')).briefs;
const cases = [
  { id: 'coffee-dilemma', client: 'copperline', length: 150, story: 'Maya has a quiz at noon. At 11:45 she is outside with her notes open, facing a slow cafe line. She wants coffee but worries about arriving late. She remembers the campus market cooler, chooses a cold can instead and heads to class. No purchase duration, queue count or arrival time is supplied.' },
  { id: 'quiet-break', client: 'copperline', length: 100, story: 'Nia closes her notebook after class but keeps staring at the notes. At the campus market cooler she hesitates, still mentally rehearsing the lecture instead of taking a break. She puts the notebook into her bag, chooses a Copperline can and lets the notebook stay there for her coffee pause.' },
  { id: 'volunteer-doubt', client: 'read-to-rise', length: 100, story: 'Maya nearly leaves volunteer training because she doubts her reading ability. She is paired with a child who loves dinosaur books. They laugh through the hour, and she signs up for the semester.' },
];
const results = [];
for (const example of cases) {
  const brief = briefs.find(b => b.id === example.client);
  const payload = { briefFields: brief, brief: JSON.stringify(brief), story: example.story, storyFramework: 'threeAct', requireChoices: true, deliverable: 'Instagram Image Post', platform: 'Instagram', length: example.length, hashtags: false, emojis: false, visualStyle: 'editorial', creativeEnergy: 'Lively and relatable' };
  const start = Date.now();
  const response = await fetch(origin + '/api/coach', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'content', payload }), signal: AbortSignal.timeout(35000) });
  const output = await response.json();
  assert(response.ok, `${example.id}: ${output.error}`);
  assert.equal(output.copyEngineVersion, '2.6.0');
  assert.equal(output.captionVariants.length, 3);
  assert.equal(new Set(output.captionVariants.map(v => v.hookTacticId)).size, 3);
  assert(output.captionVariants.every(v => storyHookTactics.some(t => t.id === v.hookTacticId) && v.hookReason));
  for (const variant of output.captionVariants) {
    const opening = variant.primaryText.trim().split('\n')[0];
    assert(opening && opening.length <= 80);
    assert(!/^hook:/i.test(opening));
    assert.deepEqual(copyIssues({ ...output, primaryText: variant.primaryText, cta: variant.primaryText.trim().split('\n').filter(Boolean).at(-1) }, payload), []);
    assert.deepEqual(presentationIssues({ ...output, primaryText: variant.primaryText }, payload), []);
  }
  if (example.id === 'volunteer-doubt') assert(!/flashcards|predators|reading (?:aloud|out loud)/i.test(output.captionVariants.map(v => v.primaryText).join(' ')), 'Do not import unsupplied training props or child conversation.');
  results.push({ id: example.id, seconds: (Date.now()-start)/1000, source: example.story, hookPlanning: output.hookPlanning, captions: output.captionVariants, images: output.imageConcepts, reviewIssues: output.copyReview?.issues || [] });
  console.log(JSON.stringify(results.at(-1)));
}
await fs.writeFile(process.env.STORYLAB_REVIEW_OUTPUT || '/private/tmp/storylab-hook-review.json', JSON.stringify(results, null, 2));
console.log('PASS: factual/format checks. Read the saved captions and image directions for hook quality and narrative pacing; these are editorial judgments.');
