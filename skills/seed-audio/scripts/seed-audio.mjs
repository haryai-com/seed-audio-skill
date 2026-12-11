#!/usr/bin/env node
// Make audio with Seed Audio 1.5 through HaryAI (ByteDance ModelArk's own
// format): one synchronous request, then every file it returns is saved.
// Node 18 or later, no dependencies.
//
//   node seed-audio.mjs "<prompt>" [options]                 text to audio
//   node seed-audio.mjs "<prompt>" --ref-audio <a> [...]     in a voice (up to 6 clips, or speaker://<id>)
//   node seed-audio.mjs "<prompt>" --ref-image <img>         sound for a picture
//   node seed-audio.mjs "<prompt>" --ref-video <video>       sound for a video (with --ref-audio for voices)
//   node seed-audio.mjs --dub <video> --lang ja [...]        dub a Chinese or English video
//   node seed-audio.mjs "<which tracks>" --separate <audio>  split audio into tracks
//
// Options:
//   --model <id>         default dola-seed-audio-1-5-261128 (Unlock: fewer content
//                        limits, files fetched and stored outside mainland China);
//                        doubao-seed-audio-1-5-261128 keeps them in mainland China
//   --format <mp3|wav|pcm|ogg_opus>   default mp3
//   --subtitles          also return the subtitles (srt)
//   --video              also return the video with the new audio (video tasks)
//   --lang <code>        dubbing: the target language (zh, en, ja, ko, es-MX, pt-BR …)
//   --glossary <src=dst> dubbing: a fixed translation, repeatable (up to 20)
//   --enhance <low|medium|high>   dubbing: lower the background under speech
//   --tracks <n>         separation: how many tracks you ask for, for the quote (default 2)
//   --seconds <n>        the expected length, for the quote
//   --out <dir>          default ./out
//   --estimate           print the task and the estimated price, then stop (nothing is sent)
//   --yes                skip the price line's 3 second pause
// A local audio or image file is sent inline; a local video too, which
// HaryAI hosts for the request (large videos: pass a public URL instead).
// Limits and prices are read from HaryAI's catalog at run time.
// Key: HARYAI_KEY, or else the file ~/.haryai/key.
// API reference: https://haryai.com/docs/audio.md

import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { homedir } from "node:os";
import { extname, join } from "node:path";

const BASE = (process.env.HARYAI_BASE_URL || "https://api.haryai.com").replace(/\/+$/, "");
// Desktop apps don't read shell profiles, so the key may also be in a file.
const key = process.env.HARYAI_KEY || (await readFile(join(homedir(), ".haryai", "key"), "utf8").catch(() => "")).trim();
if (!key) {
  console.error("No HaryAI key: HARYAI_KEY is not set and ~/.haryai/key doesn't exist. Ask the user to copy the agent prompt on https://haryai.com/en/dashboard and send it to you; it stores the key. Don't ask them to paste the key into the chat.");
  process.exit(1);
}

const o = { model: "dola-seed-audio-1-5-261128", format: "mp3", out: "out", tracks: "2", audio: [], glossary: [] };
const words = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (["--subtitles", "--video", "--yes", "--estimate"].includes(a)) o[a.slice(2)] = true;
  else if (a === "--ref-audio") o.audio.push(argv[++i]);
  else if (a === "--glossary") o.glossary.push(argv[++i]);
  else if (a.startsWith("--")) o[a.slice(2)] = argv[++i];
  else words.push(a);
}
const prompt = words.join(" ");
const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const die = (msg) => {
  console.error(msg);
  process.exit(1);
};

// The model's card: limits and this key's own prices from /v1/models, else
// the public catalog.
async function card(id) {
  const mine = await fetch(`${BASE}/v1/models`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const own = (mine?.data || []).find((m) => m.id === id && m.price);
  if (own) return own;
  for (let i = 0; i < 3; i++) {
    const cat = await fetch("https://haryai.com/models.json").then((r) => r.json()).catch(() => null);
    if (cat) return (cat.models || []).find((m) => m.id === id) || null;
    await sleep(2);
  }
  return null;
}

const MIME = { ".mp3": "audio/mpeg", ".wav": "audio/wav", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".mov": "video/quicktime" };
async function url(src) {
  if (/^(https?|data|speaker):/.test(src)) return src;
  const mime = MIME[extname(src).toLowerCase()];
  if (!mime) die(`${src}: audio must be wav or mp3, an image jpg, png or webp, a video mp4 or mov.`);
  return `data:${mime};base64,${(await readFile(src)).toString("base64")}`;
}
const item = async (type, src, role) => ({ type, [type]: { url: await url(src) }, role });

// A file's length in seconds, from ffprobe; null without it or for a link it can't read.
function length(src) {
  if (!src || src.startsWith("speaker:")) return null;
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const s = Number(out.trim());
    return s > 0 ? s : null;
  } catch {
    return null;
  }
}

// One request does one task, chosen by what it is given.
const task = o.dub ? "dubbing" : o.separate ? "separate" : o["ref-video"] ? "reference_video" : o.audio.length || o["ref-image"] ? "reference" : "t2a";
if (task !== "dubbing" && !prompt) die('Usage: node seed-audio.mjs "<prompt>" [--ref-audio a] [--ref-image img] [--ref-video v] | --dub <video> --lang ja | "<tracks>" --separate <audio>   (see the top of this file)');
if (task === "dubbing" && prompt) die("Dubbing takes no prompt: the video's own speech is translated. Pass --lang, and --glossary for fixed terms.");
if (task === "dubbing" && !o.lang) die("--lang is the language to dub into, e.g. --lang ja.");
if (o["ref-image"] && (o.audio.length || o["ref-video"])) die("An image doesn't mix with reference audio or a video in one request.");

const m = await card(o.model);
if (!m) die(`Can't read ${o.model} from HaryAI's catalog (https://haryai.com/models.json); check --model, or try again.`);
if (m.kind !== "audio") die(`${o.model} is not an audio model.`);
if (o.audio.length > m.references.audio) die(`At most ${m.references.audio} reference audio clips.`);
const perSecond = m.price.perSecond[task];

// The quote: the seconds it will make. A video task makes as much as the
// video; a separation, each track as long as the input; otherwise the
// prompt's last timing mark, or --seconds.
const marks = [...prompt.matchAll(/\[\s*[\d.]+\s*s?\s*:\s*([\d.]+)\s*s?\s*\]/g)].map((x) => Number(x[1]));
const input = o.dub || o["ref-video"] || o.separate;
let secs = Number(o.seconds) || (input ? length(input) : marks.length ? Math.max(...marks) : null);
if (task === "separate" && secs && !o.seconds) secs *= Number(o.tracks);
const what = { t2a: "from a prompt", reference: "with references", reference_video: "for a video", dubbing: `dubbing into ${o.lang}`, separate: `splitting into ${o.tracks} tracks` }[task];
console.log(
  `${m.name} (${m.id}), ${what}: ` +
    (secs ? `about ${Math.ceil(secs)} s, $${(Math.ceil(secs) * perSecond + 1e-9).toFixed(3)}` : `length set by the prompt (up to ${m.seconds.max} s), $${(perSecond * 60).toFixed(3)} a minute`) +
    ` ($${perSecond} a second of generated audio; a failed request costs nothing)`,
);
if (o.estimate) process.exit(0);
if (!o.yes) await sleep(3);

const content = [];
if (prompt) content.push({ type: "text", text: prompt });
for (const a of o.audio) content.push(await item("audio_url", a, "reference_audio"));
if (o["ref-image"]) content.push(await item("image_url", o["ref-image"], "reference_image"));
if (o["ref-video"]) content.push(await item("video_url", o["ref-video"], "reference_video"));
if (o.separate) content.push(await item("audio_url", o.separate, "separate_audio"));
if (o.dub) content.push(await item("video_url", o.dub, "dubbing_video"));
const include = [...(o.subtitles ? ["subtitles.srt", ...(o.dub ? ["subtitles_source.srt"] : [])] : []), ...(o.video && (o.dub || o["ref-video"]) ? ["video_url"] : [])];
const body = { model: o.model, content, output_format: o.format, ...(include.length ? { include } : {}) };
if (o.dub) {
  const glossaries = o.glossary.map((g) => {
    const [source, target] = g.split("=");
    return target ? { source, target } : { source };
  });
  body.dubbing_config = { target_language: o.lang, ...(glossaries.length ? { glossaries } : {}), ...(o.enhance ? { dialogue_enhancement: o.enhance } : {}) };
}

// Synchronous: the answer comes in this request, after seconds or minutes
// (a dubbing takes about as long as the video). fetch gives up after five
// minutes, so this uses node:https with a 20 minute limit.
console.log("sent; it answers in seconds to a few minutes. Don't send it again while it runs: each request is charged.");
let sent = false;
const reply = await new Promise((resolve, reject) => {
  const data = Buffer.from(JSON.stringify(body));
  const request = BASE.startsWith("http:") ? httpRequest : httpsRequest;
  const req = request(`${BASE}/api/v3/contents/generations`, { method: "POST", headers: { ...headers, "Content-Length": data.length }, timeout: 20 * 60 * 1000 }, (res) => {
    const chunks = [];
    res.on("data", (c) => chunks.push(c));
    res.on("end", () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString("utf8") }));
    res.on("error", reject);
  });
  req.on("timeout", () => req.destroy(new Error("no answer in 20 minutes")));
  req.on("error", reject);
  req.write(data, () => (sent = true));
  req.end();
}).catch((e) => die(sent
  ? `The connection dropped while it ran (${e.message}). It may have been charged; check the usage on https://haryai.com/en/dashboard before sending it again.`
  : `Nothing was sent (${e.message}); try again.`));

// A long request may start with spaces that keep the line open; an error can
// still follow a 200.
let r = {};
try {
  r = JSON.parse(reply.text.trim());
} catch {}
if (reply.status !== 200 || r.error || !r.content) {
  const msg = r.error?.message || reply.text.trim().slice(0, 300);
  die(`Failed (${reply.status}): ${msg}${reply.status === 402 ? "" : " A failed request isn't charged."}`);
}

// The links last 24 hours: save everything now.
await mkdir(o.out, { recursive: true });
const saved = [];
async function save(link, name) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(link);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const file = join(o.out, name);
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
      saved.push(file);
      return;
    } catch (e) {
      if (i >= 4) return console.error(`Couldn't save ${name}: ${e.message}. The link lasts 24 hours: ${link}`);
      await sleep(5);
    }
  }
}
const id = r.id || Date.now();
const audios = r.content.audios || [];
for (const [i, a] of audios.entries()) await save(a.url, `${id}${audios.length > 1 ? `-${i + 1}${a.type ? `-${a.type}` : ""}` : ""}.${o.format === "ogg_opus" ? "ogg" : o.format}`);
if (r.content.video_url) await save(typeof r.content.video_url === "string" ? r.content.video_url : r.content.video_url.url, `${id}.mp4`);
for (const s of [...(r.content.subtitles || []), ...(r.content.subtitles_source || []).map((x) => ({ ...x, source: true }))]) await save(s.url, `${id}${s.source ? "-source" : ""}.${s.format || "srt"}`);
const billed = Math.ceil((r.usage?.duration_ms || 0) / 1000);
console.log(`saved ${saved.join(", ")}`);
console.log(`billed ${billed} s of audio, $${(billed * perSecond + 1e-9).toFixed(4)}`);
for (const a of audios) if (a.description) console.log(`track ${a.type}: ${a.description}`);
