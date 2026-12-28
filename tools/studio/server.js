#!/usr/bin/env node
/**
 * The Content Studio — a page for asking for a model or a lesson in plain words.
 *
 *   npm run studio          then open http://localhost:4600
 *
 * The person types one sentence. This hands it to Claude Code on this laptop,
 * with the skill that fits (`.claude/skills/add-model` or `new-lesson`), shows
 * what Claude is doing while it works, and then its answer and its pictures.
 * The person answers in the same box ("yes", "the second one", "make it
 * bigger") and the same conversation carries on.
 *
 * It is a front door, nothing more: it holds no method of its own. Everything
 * Claude does here it could be asked to do in a terminal, by the same skills.
 *
 * Three decisions worth knowing:
 *
 * - Only this laptop can reach it. It listens on 127.0.0.1, and a request to
 *   start work must carry a header a page on another website cannot send.
 *   Whoever can post here can make Claude run commands on this machine, so
 *   this is not to be opened to the Wi-Fi without a login in front of it.
 * - One request works at a time; the rest wait in line. Two models converted
 *   at once would both rewrite app/assets/library.json.
 * - Requests are kept in .work/studio/jobs.json (git ignores .work), so
 *   closing the page or restarting this loses nothing but a job in mid-run.
 *
 * Needs the `claude` command on this laptop, signed in. No key lives here.
 */

import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ROOT } from '../lib/paths.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 4600);
const STORE = path.join(ROOT, '.work', 'studio', 'jobs.json');
const CLAUDE = process.env.STUDIO_CLAUDE ?? 'claude';
/** How far Claude may act without a person at the keyboard. `auto` lets it work and refuses what looks unsafe. */
const MODE = process.env.STUDIO_PERMISSION_MODE ?? 'auto';

const KINDS = {
  model: { skill: 'add-model', label: 'A 3D model' },
  lesson: { skill: 'new-lesson', label: 'A lesson' },
  // The person just says what they need; Claude works out which of the two it is.
  auto: { skill: null, label: 'A request' },
};

/** What Claude is told before the person's own words. */
function brief(kind, text) {
  const { skill } = KINDS[kind];
  return [
    skill
      ? `Follow the ${skill} skill of this repository: read .claude/skills/${skill}/SKILL.md in full, then do what it says.`
      : 'First decide what is being asked for. One object, animal or thing is a model: follow the add-model skill. A topic to teach is a lesson: follow the new-lesson skill. Read that skill (.claude/skills/<name>/SKILL.md) in full, then do what it says. If you truly cannot tell which, ask.',
    '',
    'This request comes through the Content Studio page (tools/studio) from a team member who is not technical.',
    'They see only your LAST message of each turn, and the pictures whose paths you put in it. So in that message:',
    '- write short plain sentences; no command lines, no code, no file names except pictures;',
    '- put every picture you want them to see on a line of its own, as its full absolute path;',
    '- give a lesson to open as a full http://localhost… address on a line of its own;',
    '- when you need an answer from them, ask one clear question as the last line.',
    'They answer in the same box, so "yes", "the second one" or "make it bigger" will reach you as the next message.',
    '',
    'The request, in their words:',
    text,
  ].join('\n');
}

/* ------------------------------------------------------------ the jobs -- */

/** @type {Array<object>} newest first */
let jobs = [];
try { jobs = JSON.parse(await fs.readFile(STORE, 'utf8')); } catch { /* first run */ }
// A job that was working when this last stopped cannot still be working.
for (const job of jobs) {
  if (job.status === 'working' || job.status === 'queued') {
    job.status = 'stopped';
    job.now = '';
    job.turns.push({ who: 'studio', text: 'The studio was restarted while this was being worked on. Send a message to carry on.', at: Date.now() });
  }
}

let saving = Promise.resolve();
function save() {
  saving = saving.then(async () => {
    await fs.mkdir(path.dirname(STORE), { recursive: true });
    await fs.writeFile(`${STORE}.tmp`, JSON.stringify(jobs, null, 1));
    await fs.rename(`${STORE}.tmp`, STORE);
  }).catch((error) => console.error(`could not save: ${error.message}`));
}

/** The work waiting to be done: [job, message] pairs, first in first out. */
const line = [];
/** @type {{job: object, child: import('node:child_process').ChildProcess} | null} */
let running = null;

function enqueue(job, message) {
  job.status = 'queued';
  job.now = 'Waiting for its turn';
  line.push([job, message]);
  save();
  next();
}

function next() {
  if (running || !line.length) return;
  const [job, message] = line.shift();
  if (job.status !== 'queued') { next(); return; } // stopped while waiting
  run(job, message);
}

/** A picture path Claude named, if it is a real picture inside this project. */
function pictureAt(text) {
  const file = path.resolve(ROOT, text);
  if (!file.startsWith(ROOT + path.sep)) return null;
  if (!/\.(jpe?g|png|webp)$/i.test(file)) return null;
  return existsSync(file) ? file : null;
}

/** Say what a tool call is, in words a person watching can follow. */
function activity(name, input = {}) {
  if (name === 'Bash') return input.description || 'Running a command';
  if (name === 'Read') return /\.(jpe?g|png|webp)$/i.test(input.file_path ?? '') ? 'Looking at a picture' : `Reading ${path.basename(input.file_path ?? 'a file')}`;
  if (name === 'Write' || name === 'Edit') return `Writing ${path.basename(input.file_path ?? 'a file')}`;
  if (name === 'WebSearch') return `Searching the web: ${input.query ?? ''}`;
  if (name === 'Agent' || name === 'Task') return `Asking a helper: ${input.description ?? ''}`;
  if (name === 'Skill') return `Opening the ${input.skill ?? ''} method`;
  if (name === 'Grep' || name === 'Glob') return 'Searching the project';
  return name;
}

function run(job, message) {
  const args = ['-p', message, '--output-format', 'stream-json', '--verbose', '--permission-mode', MODE];
  if (job.sessionId) args.push('--resume', job.sessionId);

  const child = spawn(CLAUDE, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  running = { job, child };
  job.status = 'working';
  job.now = 'Starting';
  job.startedAt = Date.now();
  save();

  let answer = null;
  let failed = '';
  let seen = [];
  let rest = '';

  const read = (event) => {
    if (event.session_id) job.sessionId = event.session_id;
    if (event.type === 'assistant') {
      for (const block of event.message?.content ?? []) {
        if (block.type === 'tool_use') {
          job.now = activity(block.name, block.input).slice(0, 140);
          job.steps = (job.steps ?? 0) + 1;
          if (block.name === 'Read' && pictureAt(block.input?.file_path ?? '')) seen.push(block.input.file_path);
        } else if (block.type === 'text' && block.text.trim()) {
          job.note = block.text.trim().split('\n')[0].slice(0, 200);
        }
      }
    }
    if (event.type === 'result') {
      answer = typeof event.result === 'string' ? event.result : '';
      if (event.is_error) failed = answer || event.subtype || 'It stopped with an error.';
    }
  };

  child.stdout.on('data', (chunk) => {
    rest += chunk;
    const lines = rest.split('\n');
    rest = lines.pop();
    for (const one of lines) {
      if (!one.trim()) continue;
      try { read(JSON.parse(one)); } catch { /* a line that is not an event */ }
    }
  });
  let complaint = '';
  child.stderr.on('data', (chunk) => { complaint = (complaint + chunk).slice(-600); });

  const finish = (text, status) => {
    if (running?.child !== child) return;
    running = null;
    // Pictures: the ones the answer names; if it names none, the last it looked at.
    const named = [...text.matchAll(/(?:^|[\s`(])((?:\/|\.work\/|app\/)[^\s`)]+\.(?:jpe?g|png|webp))/gim)].map((m) => pictureAt(m[1])).filter(Boolean);
    const pictures = [...new Set(named.length ? named : seen.slice(-2).map(pictureAt).filter(Boolean))];
    job.turns.push({ who: status === 'failed' ? 'studio' : 'claude', text, pictures: pictures.map((file) => path.relative(ROOT, file)), at: Date.now() });
    job.status = status;
    job.now = '';
    job.note = '';
    save();
    next();
  };

  child.on('error', (error) => {
    finish(error.code === 'ENOENT'
      ? 'Claude is not installed on this laptop, or not on its path. Ask whoever set the studio up.'
      : `Claude could not be started: ${error.message}`, 'failed');
  });
  child.on('close', (code) => {
    if (job.status === 'stopped') { if (running?.child === child) running = null; next(); return; }
    if (failed || answer === null) finish(failed || `Claude stopped before answering (code ${code}). ${complaint.trim().split('\n').pop() ?? ''}`.trim(), 'failed');
    else finish(answer, 'waiting');
  });
}

/* ---------------------------------------------------------- the server -- */

const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

function send(response, status, body, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function body(request) {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 20000) throw new Error('too long');
  }
  return JSON.parse(text || '{}');
}

/** What the page needs of a job. `whole` adds the conversation. */
function view(job, whole) {
  const { id, kind, title, status, now, note, steps, createdAt, startedAt } = job;
  const place = status === 'queued' ? line.findIndex(([j]) => j === job) + 1 : 0;
  return { id, kind, title, status, now, note, steps, createdAt, startedAt, place, ...(whole ? { turns: job.turns } : {}) };
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const host = (request.headers.host ?? '').split(':')[0];

  // A page on another site that has been pointed at this laptop is not us.
  if (host !== 'localhost' && host !== '127.0.0.1') { send(response, 403, { error: 'Open the studio at http://localhost' }); return; }

  try {
    if (request.method === 'GET' && url.pathname === '/') {
      send(response, 200, await fs.readFile(path.join(HERE, 'index.html')), TYPES['.html']);
      return;
    }

    if (url.pathname === '/favicon.ico') { response.writeHead(204).end(); return; }

    if (request.method === 'GET' && url.pathname === '/file') {
      const file = pictureAt(url.searchParams.get('p') ?? '');
      if (!file) { send(response, 404, { error: 'No such picture' }); return; }
      send(response, 200, await fs.readFile(file), TYPES[path.extname(file).toLowerCase()]);
      return;
    }

    if (request.method === 'GET' && url.pathname === '/api/jobs') {
      send(response, 200, { jobs: jobs.map((job) => view(job, false)), kinds: KINDS });
      return;
    }

    const one = url.pathname.match(/^\/api\/jobs\/([\w-]+)(\/\w+)?$/);
    const job = one && jobs.find((j) => j.id === one[1]);

    if (request.method === 'GET' && one && !one[2]) {
      if (!job) { send(response, 404, { error: 'No such request' }); return; }
      send(response, 200, view(job, true));
      return;
    }

    if (request.method === 'POST') {
      // Only our own page sets this header; a form on another site cannot.
      if (request.headers['x-studio'] !== '1') { send(response, 403, { error: 'Not from the studio page' }); return; }
      const data = await body(request);
      const text = String(data.text ?? '').trim();

      if (url.pathname === '/api/jobs') {
        data.kind ??= 'auto';
        if (!KINDS[data.kind] || !text) { send(response, 400, { error: 'Say what you need.' }); return; }
        const made = { id: randomUUID().slice(0, 8), kind: data.kind, title: text.split('\n')[0].slice(0, 90), status: 'queued', now: '', note: '', steps: 0, createdAt: Date.now(), sessionId: null, turns: [{ who: 'person', text, at: Date.now() }] };
        jobs.unshift(made);
        enqueue(made, brief(data.kind, text));
        send(response, 200, view(made, true));
        return;
      }

      if (!job) { send(response, 404, { error: 'No such request' }); return; }

      if (one[2] === '/reply') {
        if (!text) { send(response, 400, { error: 'Write your answer first.' }); return; }
        if (job.status === 'working' || job.status === 'queued') { send(response, 409, { error: 'Claude is still working on this one. Wait for its answer, or stop it first.' }); return; }
        job.turns.push({ who: 'person', text, at: Date.now() });
        // With no conversation to carry on (it failed before it began), start it again from the top.
        const first = job.turns.find((turn) => turn.who === 'person').text;
        enqueue(job, job.sessionId ? text : `${brief(job.kind, first)}\n\nThey have since added:\n${text}`);
        send(response, 200, view(job, true));
        return;
      }

      if (one[2] === '/stop') {
        if (job.status === 'working' && running?.job === job) {
          job.status = 'stopped';
          job.now = '';
          job.turns.push({ who: 'studio', text: 'Stopped. Send a message to carry on from here.', at: Date.now() });
          running.child.kill('SIGTERM');
        } else if (job.status === 'queued') {
          job.status = 'stopped';
          job.now = '';
          job.turns.push({ who: 'studio', text: 'Taken out of the line. Send a message to put it back.', at: Date.now() });
        }
        save();
        send(response, 200, view(job, true));
        return;
      }

      if (one[2] === '/done') {
        if (job.status === 'waiting' || job.status === 'stopped' || job.status === 'failed') { job.status = 'done'; save(); }
        send(response, 200, view(job, true));
        return;
      }
    }

    send(response, 404, { error: 'Not found' });
  } catch (error) {
    send(response, 400, { error: error.message });
  }
});

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${PORT} is taken: the studio may be open already at http://localhost:${PORT}` : error.message);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  Content Studio  →  http://localhost:${PORT}\n\n  Only this laptop can open it. Leave this window open while it is in use.\n`);
});

// Closing the studio stops the work it started, and nothing else.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (running) { running.job.status = 'stopped'; running.child.kill('SIGTERM'); }
    save();
    saving.then(() => process.exit(0));
  });
}
