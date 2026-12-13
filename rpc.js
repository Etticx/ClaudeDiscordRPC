// Background process started by the tray app: keeps one connection to Discord and mirrors
// state.json into Rich Presence. Writes what it shows to display.txt for the app window.
const fs = require('fs');
const path = require('path');
const { Client } = require('@xhayper/discord-rpc');
const cfg = require('./config.json');

const STATE = path.join(__dirname, 'state.json');
const DISPLAY = path.join(__dirname, 'display.txt');
fs.writeFileSync(path.join(__dirname, 'daemon.pid'), String(process.pid));

function fmtTokens(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'k';
  return String(n);
}

const client = new Client({ clientId: cfg.clientId });
let ready = false;

const show = text => fs.writeFileSync(DISPLAY, text);

async function push() {
  if (!ready) return show('Waiting for Discord to open...');
  let s;
  try { s = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch { s = { mode: 'end' }; }
  if (s.mode === 'end') {
    await client.user.clearActivity().catch(() => {});
    return show('Connected. No Claude Code session open.');
  }
  const parts = [s.model, `${s.prompts} prompt${s.prompts === 1 ? '' : 's'}`, `${fmtTokens(s.tokens)} tokens`];
  const activity = {
    details: `Working in ${s.folder}`.slice(0, 128),
    state: parts.filter(Boolean).join(' · ').slice(0, 128),
    startTimestamp: s.startedAt,
  };
  const url = s.mode === 'working' ? cfg.imageUrl : cfg.idleImageUrl || cfg.imageUrl;
  const img = url ? { largeImageKey: url, largeImageText: s.model || 'Claude Code' } : {};
  // A bad image URL makes Discord reject the whole status, so fall back to no image.
  await client.user.setActivity({ ...activity, ...img })
    .catch(() => client.user.setActivity(activity))
    .catch(() => {});
  show(`${activity.details}\n${activity.state}`);
}

function connect() {
  client.login().catch(() => setTimeout(connect, 15000)); // Discord not open yet: retry quietly
}

client.on('ready', () => { ready = true; push(); });
client.on('disconnected', () => { ready = false; push(); setTimeout(connect, 15000); });
fs.watchFile(STATE, { interval: 1000 }, push);
push();
connect();
