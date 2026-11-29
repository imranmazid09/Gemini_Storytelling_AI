import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { engagementCounts, countValue, formatCount, commenterUsername, MAX_ENGAGEMENT_COUNT } from '../shared/engagement.mjs';
import { freshProject, readProject, STORAGE_KEY } from '../src/project.js';
import { makeReport, reportHtml } from '../src/report.js';
assert.equal(countValue('-5'), 0); assert.equal(countValue('3.9'), 3); assert.equal(countValue('bad'), 0); assert.equal(countValue(Infinity), 0); assert.equal(countValue(MAX_ENGAGEMENT_COUNT + 10), MAX_ENGAGEMENT_COUNT);
assert.equal(formatCount(20), '20'); assert.equal(formatCount(1200), '1.2K');
const legacy = { ...freshProject(), showEngagement: true, likes: '20', exampleComment: 'I love it' };
for (const key of ['showLikeCount','showCommentCount','commentCount','showShareCount','shareCount','commentUsername']) delete legacy[key];
const previousStorage = globalThis.localStorage;
globalThis.localStorage = { getItem: key => key === STORAGE_KEY ? JSON.stringify(legacy) : null };
try { const { project, error } = readProject(); assert.equal(error, ''); assert.equal(project.likes, '20'); assert.equal(project.exampleComment, 'I love it'); assert.equal(project.showLikeCount, true); assert.equal(project.showCommentCount, false); assert.equal(project.commentUsername, 'sam.rivera'); } finally { globalThis.localStorage = previousStorage; }
assert.deepEqual(engagementCounts(legacy).filter(c => c.visible).map(c => c.value), [20]);
const project = { ...freshProject(), lockedBrief: { client: 'Demo Coffee' }, content: { primaryText: 'Coffee or class on time?', frames: [{ title: 'Post', copy: 'Coffee break', visual: 'A coffee can', altText: 'Coffee can' }] }, showEngagement: true, showLikeCount: true, likes: '20', showCommentCount: true, commentCount: '5', showShareCount: true, shareCount: '3', exampleComment: 'I love it', commentUsername: 'jordan.campus' };
assert.deepEqual(engagementCounts({ ...project, showEngagement: false }).map(c => c.visible), [false,false,false]);
assert.equal(commenterUsername({ commentUsername: '@jordan.campus' }), 'jordan.campus');
await build({ entryPoints: ['src/InstagramStudio.jsx'], outfile: '.test-engagement.mjs', bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic' });
try {
  const { InstagramPost, InstagramStudio } = await import('../.test-engagement.mjs');
  const html = renderToStaticMarkup(createElement(InstagramPost, { project, media: {} }));
  assert(html.includes('aria-label="20 likes"')); assert(html.includes('aria-label="5 comments"')); assert(html.includes('aria-label="3 shares"'));
  assert(html.includes('/demo-commenter.webp')); assert(html.includes('jordan.campus')); assert(html.includes('I love it'));
  const article = html.slice(html.indexOf('<article'));
  assert(!article.includes('simulated')); assert(!article.includes('example_viewer'));
  assert(html.includes('Student concept')); assert(html.includes('Instagram mockup'));
  const partial = renderToStaticMarkup(createElement(InstagramPost, { project: { ...project, showLikeCount: false, showShareCount: false }, media: {} }));
  assert(!partial.includes('aria-label="20 likes"')); assert(partial.includes('aria-label="5 comments"')); assert(!partial.includes('aria-label="3 shares"'));
  const studio = renderToStaticMarkup(createElement(InstagramStudio, { project, media: {}, loading: false }));
  for (const label of ['Like Counts','Comment Counts','Share Counts','Commenter username']) assert(studio.includes(label));
  const report = await reportHtml(makeReport(project), null, 'https://example.test'); assert(report.includes('Mockup engagement settings')); assert(report.includes('AI-generated fictional adult')); assert(report.includes('Preview Only: true'));
  const image = await fs.readFile('public/demo-commenter.webp'); assert.equal(image.toString('ascii',8,12),'WEBP');
  console.log('PASS: independent counts, numeric bounds, legacy saves, commenter portrait/username, natural preview labels and disclosure in exports.');
} finally { await fs.rm('.test-engagement.mjs', { force: true }); }
