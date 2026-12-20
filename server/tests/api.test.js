const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('node:path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { app } = require('../server');
const { connectDB } = require('../config/db');
const { Note } = require('../models/Note');

let server;
let baseUrl;
const createdIds = [];
const runTag = `test-${Date.now()}`;

async function api(method, endpoint, body) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

describe('NoteNest API integration tests (MongoDB Atlas)', () => {
  before(async () => {
    const connected = await connectDB();
    assert.equal(connected, true, 'MongoDB Atlas must be connected to run API tests');
    await Note.syncIndexes();

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdIds.length > 0) {
      await Note.deleteMany({ _id: { $in: createdIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  });

  it('sets baseline security headers and hides x-powered-by', async () => {
    const r = await api('GET', '/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.database, 'connected');
    assert.equal(r.headers.get('x-powered-by'), null);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('x-frame-options'), 'DENY');
  });

  it('has expected performance indexes on the notes collection', async () => {
    const indexes = await Note.collection.indexes();
    const keys = indexes.map((idx) => Object.keys(idx.key).join(','));
    assert.ok(keys.includes('isTrashed,isArchived,isPinned,updatedAt'), 'missing compound listing index');
    assert.ok(keys.includes('isTrashed,isArchived,category'), 'missing category index');
    assert.ok(keys.includes('tags'), 'missing tags index');
  });

  it('validates required title, max title/content length, category enum, and tag limit', async () => {
    let r = await api('POST', '/notes', { title: '   ', content: 'x' });
    assert.equal(r.status, 400);

    r = await api('POST', '/notes', { title: 'a'.repeat(151) });
    assert.equal(r.status, 400);

    r = await api('POST', '/notes', { title: 'Big', content: 'a'.repeat(50001) });
    assert.equal(r.status, 400);

    r = await api('POST', '/notes', { title: 'Bad Cat', category: 'Cooking' });
    assert.equal(r.status, 400);

    const tooManyTags = Array.from({ length: 11 }, (_, i) => `t${i}`);
    r = await api('POST', '/notes', { title: 'Tags', tags: tooManyTags });
    assert.equal(r.status, 400);
  });

  it('handles full CRUD, tag normalization, safe regex search, sorting, and pagination', async () => {
    // Create 2 notes
    let r = await api('POST', '/notes', {
      title: `${runTag} Regular Note`,
      content: 'Learning Express REST APIs and C++ basics.',
      category: 'Programming',
      tags: [' #Express ', 'express', 'C++', runTag],
    });
    assert.equal(r.status, 201);
    const id1 = r.data.data._id;
    createdIds.push(id1);
    assert.deepEqual(r.data.data.tags, ['express', 'c++', runTag]);

    r = await api('POST', '/notes', {
      title: `${runTag} Pinned Note`,
      content: 'Pinned study checklist.',
      category: 'Study',
      tags: ['study', runTag],
    });
    assert.equal(r.status, 201);
    const id2 = r.data.data._id;
    createdIds.push(id2);

    // Pin the second note — it must sort BEFORE the first
    r = await api('PATCH', `/notes/${id2}/pin`);
    assert.equal(r.status, 200);
    assert.equal(r.data.data.isPinned, true);

    // Filter by runTag and verify pinned-first order + pagination bounds
    r = await api('GET', `/notes?tag=${runTag}&page=1&limit=9999`);
    assert.equal(r.status, 200);
    assert.equal(r.data.meta.limit, 100, 'limit must be capped at 100');
    assert.equal(r.data.data[0]._id, id2, 'pinned note must appear first');
    assert.equal(r.data.data[1]._id, id1);

    // Search with special regex characters ("C++")
    r = await api('GET', `/notes?q=C%2B%2B&tag=${runTag}`);
    assert.equal(r.status, 200);
    assert.equal(r.data.data.length, 1);
    assert.equal(r.data.data[0]._id, id1);

    // Invalid category filter -> 400
    r = await api('GET', '/notes?category=NotARealCategory');
    assert.equal(r.status, 400);

    // Update blocks lifecycle mass-assignment
    r = await api('PUT', `/notes/${id1}`, {
      title: `${runTag} Updated Note`,
      isArchived: true,
      isTrashed: true,
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.data.title, `${runTag} Updated Note`);
    assert.equal(r.data.data.isArchived, false);
    assert.equal(r.data.data.isTrashed, false);

    // /notes/tags includes runTag
    r = await api('GET', '/notes/tags');
    assert.equal(r.status, 200);
    assert.ok(r.data.data.includes(runTag));
  });

  it('enforces archive, trash, restore, and permanent delete guards', async () => {
    let r = await api('POST', '/notes', {
      title: `${runTag} Lifecycle Note`,
      category: 'Work',
      tags: [runTag],
    });
    assert.equal(r.status, 201);
    const id = r.data.data._id;
    createdIds.push(id);

    // Pin & favorite
    await api('PATCH', `/notes/${id}/pin`);
    await api('PATCH', `/notes/${id}/favorite`);

    // Permanent delete while active -> blocked
    r = await api('DELETE', `/notes/${id}/permanent`);
    assert.equal(r.status, 400);

    // Archive auto-unpins; double-archive blocked; pin while archived blocked
    r = await api('PATCH', `/notes/${id}/archive`);
    assert.equal(r.status, 200);
    assert.equal(r.data.data.isArchived, true);
    assert.equal(r.data.data.isPinned, false);

    r = await api('PATCH', `/notes/${id}/archive`);
    assert.equal(r.status, 400);

    r = await api('PATCH', `/notes/${id}/pin`);
    assert.equal(r.status, 400);

    // Restore from archive
    r = await api('PATCH', `/notes/${id}/restore`);
    assert.equal(r.status, 200);
    assert.equal(r.data.data.isArchived, false);

    // Trash -> favorite while trashed blocked -> restore -> trash -> permanent delete
    r = await api('DELETE', `/notes/${id}`);
    assert.equal(r.status, 200);
    assert.equal(r.data.data.isTrashed, true);

    r = await api('PATCH', `/notes/${id}/favorite`);
    assert.equal(r.status, 400);

    r = await api('PATCH', `/notes/${id}/trash/restore`);
    assert.equal(r.status, 200);
    assert.equal(r.data.data.isTrashed, false);

    r = await api('DELETE', `/notes/${id}`);
    assert.equal(r.status, 200);

    r = await api('DELETE', `/notes/${id}/permanent`);
    assert.equal(r.status, 200);

    r = await api('GET', `/notes/${id}`);
    assert.equal(r.status, 404);
  });

  it('computes accurate dashboard stats via aggregation and returns recent active notes', async () => {
    const r = await api('GET', '/dashboard/stats');
    assert.equal(r.status, 200);
    assert.equal(typeof r.data.data.counts.active, 'number');
    assert.ok(r.data.data.counts.active >= 2);
    assert.ok(r.data.data.counts.pinned >= 1);
    assert.ok(r.data.data.byCategory.Programming >= 1);
    assert.ok(r.data.data.byCategory.Study >= 1);

    const recent = await api('GET', '/dashboard/recent?limit=5');
    assert.equal(recent.status, 200);
    assert.ok(recent.data.data.length <= 5);
  });
});
