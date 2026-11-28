import assert from 'node:assert/strict';
import { applyChoice, choicesComplete, choiceIssues, reviewChoice, selectedReviewIssues, contentReadyForApproval } from '../shared/choices.mjs';
import { copyIssues } from '../shared/copy.mjs';
import { makeReport, reportHtml } from '../src/report.js';
import { freshProject, addEvent } from '../src/project.js';

const captions = ['The dragon needs a voice.', 'A tricky page. Then a roar.', 'His backpack bounced with the high-five.'].map((opening, index) => ({ label: ['In the moment', 'The small turn', 'The reaction'][index], primaryText: `${opening}\nWe sounded out the dragon lines together, then shared a high-five.\nSign up for training.` }));
const content = { choicesRequired: true, primaryText: captions[0].primaryText, headline: 'Read together', cta: 'Sign up for training.', frames: [{ title: 'Image', copy: 'Read together', visual: 'Hands over a book', altText: 'Hands and a book', onScreen: '' }], captionVariants: captions, imageConcepts: [{ label: 'The shared laugh', visual: 'Over the volunteer shoulder: a child points to the dragon while they laugh, face hidden.', altText: 'A shared laugh over a book.', onScreen: '' }, { label: 'The celebration', visual: 'Close crop of a high-five above a dragon book, no faces visible.', altText: 'Hands meeting above a book.', onScreen: '' }] };
const payload = { requireChoices: true, deliverable: 'Instagram Image Post', length: 100, story: 'They sound out the dragon lines together and share a high-five.', briefFields: { audience: 'Students', mandatory: 'Sign up for training.' } };
assert.deepEqual(choiceIssues(content, payload), []);
assert.equal(choicesComplete(content), false);
const caption = applyChoice(content, 'caption', 2);
assert.equal(caption.primaryText, captions[2].primaryText);
assert.equal(choicesComplete(caption), false);
const selected = applyChoice(caption, 'concept', 1);
assert.equal(choicesComplete(selected), true);
assert.equal(selected.frames[0].visual, content.imageConcepts[1].visual);
assert.equal(selected.altText, content.imageConcepts[1].altText);
assert.equal(content.selectedCaption, undefined, 'Selection must not mutate the retained AI alternatives.');
const badEdit = { ...selected, primaryText: '999 readers improved.\nSign up for training.' };
badEdit.copyReview = { issues: [...copyIssues(badEdit, payload), 'Check that the turning point is earned.'] };
const restored = reviewChoice(applyChoice(badEdit, 'caption', 0), badEdit, payload);
assert(!restored.copyReview.issues.some(issue => issue.includes('999')), 'A valid selection removes stale literal errors from replaced copy.');
assert(restored.copyReview.issues.includes('Check that the turning point is earned.'), 'Selection alone must not silently dismiss an editorial warning.');
assert.equal(choicesComplete({ primaryText: 'Older saved draft' }), true, 'Older projects stay usable.');
assert.equal(choicesComplete({ choicesRequired: true }), false);
assert.equal(choicesComplete(caption, true), true, 'Video needs a caption choice, not a post concept.');
assert(choiceIssues({ ...content, captionVariants: [captions[0], captions[0], captions[2]] }, payload).length);
assert(choiceIssues({ ...content, imageConcepts: [] }, payload).length);
assert(choiceIssues({ ...content, captionVariants: captions.map((item, index) => index === 1 ? { ...item, primaryText: '999 readers improved.\nSign up for training.' } : item) }, payload).some(issue => issue.includes('Caption option 2') && issue.includes('999')));
const overlay = { ...content, imageConcepts: content.imageConcepts.map(option => ({ ...option, onScreen: 'Sign up for training.' })) };
assert.equal(applyChoice(applyChoice(overlay, 'concept', 0), 'caption', 1).frames[0].onScreen, '');
let project = { ...freshProject(), content: { ...selected, choiceRationale: 'The shared high-five makes the connection visible without showing a face.' } };
project = addEvent(project, 'Caption treatment selected', '3: The reaction');
const report = makeReport(project);
const html = await reportHtml(report, null, 'https://example.test');
assert(html.includes('Storytelling comparisons and student choices'));
assert(html.includes(project.content.choiceRationale));
assert(html.includes('3: The reaction'));
assert(html.includes('not proof of authorship'));
console.log('PASS: distinct choices, all-option checks, explicit selections, video/legacy compatibility, overlay pairing and instructor export.');

const aggregateNotes = { ...selected, copyReview: { issues: [
  'Caption option 2: Remove crowding, queues or waiting not supplied in the brief or approved story.',
  'Image concept 1: Remove crowding, queues or waiting not supplied in the brief or approved story.',
  'Image concept 2: Remove crowding, queues or waiting not supplied in the brief or approved story.',
  'Check that the turning point is earned.',
] } };
const currentNotes = selectedReviewIssues(aggregateNotes, payload);
assert(!currentNotes.some(issue => /^(Caption option|Image concept)/.test(issue)), 'Aggregate pairing warnings must not follow the selected draft.');
assert(currentNotes.includes('Check that the turning point is earned.'), 'General editorial advice remains available.');
const completeDraft = { ...aggregateNotes, visualDirection: selected.frames[0].visual, ethicalCheck: 'Use supplied facts.' };
assert.equal(contentReadyForApproval(completeDraft, 'static', true), true, 'Review notes never require edits or verification before approval.');
assert.equal(contentReadyForApproval(completeDraft, 'static', false), false, 'A post still needs its image.');
assert.equal(contentReadyForApproval({ ...completeDraft, selectedCaption: null }, 'static', true), false, 'Students still select their caption.');
assert.equal(contentReadyForApproval({ ...completeDraft, primaryText: '' }, 'static', true), false, 'Required deliverable fields remain required.');
const changedSelection = reviewChoice(applyChoice(aggregateNotes, 'caption', 0), aggregateNotes, payload);
assert(!changedSelection.copyReview.issues.some(issue => issue.startsWith('Caption option 2:')));
