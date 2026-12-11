---
name: seed-audio
description: Make audio with Seed Audio 1.5 (ByteDance's audio model) through HaryAI. Use when the user wants a voiceover, dialogue with sound effects and music for a scene, audio in a given voice, sound for a silent video or image, a video dubbed into another language (30 languages, from Chinese or English), or a recording split into voice, effects and music tracks.
---

# Seed Audio 1.5

`scripts/seed-audio.mjs` sends one request to Seed Audio 1.5 through HaryAI (ByteDance ModelArk's own format), waits for the answer in the same request and saves every file it returns. It needs Node 18 or later. The key is the environment variable `HARYAI_KEY`, or else the file `~/.haryai/key`. If neither is there, ask the user to copy the agent prompt on https://haryai.com/en/dashboard and send it to you (it stores the key); never ask them to paste the key into the chat.

```sh
node <this skill>/scripts/seed-audio.mjs "<prompt>" [--ref-audio file|url|speaker://id]... [--ref-image img] [--ref-video video] [--subtitles] [--video]
node <this skill>/scripts/seed-audio.mjs --dub <video> --lang ja [--glossary "src=dst"]... [--enhance medium] [--subtitles] [--video]
node <this skill>/scripts/seed-audio.mjs "<which tracks>" --separate <audio> [--tracks 2]
  [--model dola-seed-audio-1-5-261128 | doubao-seed-audio-1-5-261128] [--format mp3] [--seconds n] [--out out] [--estimate] [--yes]
```

## The five tasks

One request does one task, chosen by what you give it:

- **From a prompt**: speech, sound effects, background music and ambience in one track.
- **With references**: up to 6 reference audio clips (2 to 30 s each) to set the voices, or one image to set the scene.
- **For a video** (`--ref-video`): the model watches the video and makes matching audio; `--video` also returns the video with the new sound.
- **Dubbing** (`--dub`, `--lang`): a Chinese or English video translated and spoken in another language (zh, en, ja, ko, es-MX, pt-BR, fr, de and 22 more). The audio is as long as the video; `--video` returns the dubbed video, `--subtitles` the subtitles in both languages. No prompt.
- **Separation** (`--separate`): a recording split into up to 6 tracks (voices, effects, music, or any you name in the prompt).

## Before running: estimate, then ask

Every run costs money from the user's HaryAI balance, so nothing is sent until the user says yes.

1. Run the same command with `--estimate`. It prints the task and an approximate price from HaryAI's price list for this key, and sends nothing.
2. Ask the user. In Claude Code, use the AskUserQuestion tool with the estimate line in the question and the options "Generate" and "Cancel". Elsewhere, show the line and wait for a yes in text.
3. On "Generate", run the command with `--yes`.

How the price works: per second of audio it generates, at the task's price. A video task and a dubbing make as much audio as the video; a separation counts every track it returns. A request that fails or is blocked by content review costs nothing. The script reads lengths with ffprobe when it's installed; otherwise pass `--seconds`.

## Writing the prompt

- Write out every line of dialogue: the model speaks only the lines in the prompt and doesn't invent any.
- Give the language, each speaker (gender, age, voice), the emotion and pace, and any sound effects or music with their style and timing.
- Timing goes in the prompt: `[1.4s:7.4s] "line"`. The prompt also sets the total length; one request makes up to 6 minutes.
- With reference audio, keep the clips in a fixed order and call them "@Audio 1", "@Audio 2" in the prompt.
- With a video, describe the audio you want; the model reads the frames itself.
- For a separation, say which tracks you want ("two tracks: all voices, and music with effects together").

Voices: a preset voice is `--ref-audio speaker://<voice id>`, from the BytePlus voice list (https://docs.byteplus.com/en/docs/byteplusvoice/tts-voice-list) or Volcengine's (https://www.volcengine.com/docs/6561/1257544). To keep a voice across requests, pass the same preset or the same reference clip each time. Voices registered elsewhere (`file://`) are not accepted.

## Which model

- `dola-seed-audio-1-5-261128` (Seed Audio 1.5 Unlock, the default): fewer content limits; your files are fetched and the output stored outside mainland China.
- `doubao-seed-audio-1-5-261128` (Seed Audio 1.5): files fetched and output stored in mainland China, for users and files there.

Both take the same options and cost the same.

## After running

- Files are saved in `out/` (audio, and the video and subtitles when asked for). Tell the user the paths and play or open them (`open` on macOS, `xdg-open` on Linux, `start` on Windows).
- The request is synchronous: it answers in seconds for a short clip, in minutes for a dubbing. Don't send it again while it runs; each request is charged.
- The links to the files last 24 hours. The script saves them at once; if a save fails, it prints the link to retry within that time.
- If the connection drops mid-request, it may have been charged: check the usage on https://haryai.com/en/dashboard before sending again.
- A local video is sent inline; for a large video pass a public https URL instead.

Without Node, call the API by hand as https://haryai.com/docs/audio.md describes, with the key from the same place and a client timeout of 600 seconds or more.
