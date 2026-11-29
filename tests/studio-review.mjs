import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { freshProject } from '../src/project.js';
import fs from 'node:fs/promises';
import { normalizeHookTactics } from '../shared/hook-tactics.mjs';
await build({ entryPoints: ['src/InstagramStudio.jsx'], outfile: '.test-studio.mjs', bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic' });
try {
  const { InstagramStudio } = await import('../.test-studio.mjs');
  const content = { primaryText: 'A small moment.\nTry a can.', headline: 'A small moment', cta: 'Try a can.', visualDirection: 'Notebook and can.', altText: 'A notebook and can.', ethicalCheck: 'Use supplied facts.', frames: [{ title: 'Post', copy: 'A small moment', visual: 'Notebook and can.', altText: 'A notebook and can.', onScreen: '' }], copyReview: { issues: ['Check the selected image against your story.'] } };
  const project = { ...freshProject(), stage: 3, lockedBrief: { client: 'Fictional Client' }, content, assets: [{ id: 'fixture', source: 'Student-uploaded' }] };
  const html = renderToStaticMarkup(createElement(InstagramStudio, { project, media: { fixture: 'data:image/png;base64,fixture' }, loading: false }));
  assert(html.includes('Optional review notes (1)'));
  assert(!html.includes('>Headline<'), 'Image post has no headline field.');
  assert(html.includes('Editing and human verification are optional.'));
  assert(!html.includes('Needs a human edit before approval'));
  assert.match(html, /<button class="primary-button full">Approve and review submission/);
  assert(!/<details class="copy-review" open/.test(html), 'Notes start collapsed.');
  const withTactics = normalizeHookTactics({ ...content, selectedCaption: 0, selectedConcept: 0, choicesRequired: true, captionVariants: ['curiosity', 'contrast', 'question'].map((hookTacticId, i) => ({ label: `Treatment ${i+1}`, primaryText: content.primaryText, hookTacticId, hookReason: 'The opening makes the approved dilemma relevant.' })), imageConcepts: [0,1].map(i => ({ label: `Concept ${i+1}`, visual: content.visualDirection, altText: content.altText, onScreen: '' })) });
  const explained = renderToStaticMarkup(createElement(InstagramStudio, { project: { ...project, content: withTactics }, media: { fixture: 'data:image/png;base64,fixture' }, loading: false }));
  assert(explained.includes('Hook tactic: Curiosity'));
  assert(explained.includes('The caption must close the loop; a weak payoff degrades trust.'));
  assert.match(explained, /<button class="primary-button full">Approve and review submission/);
  console.log('PASS: rendered studio keeps notes optional and approval enabled without human edits.');
} finally { await fs.rm('.test-studio.mjs', { force: true }); }
