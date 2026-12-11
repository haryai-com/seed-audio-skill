# Seed Audio 1.5 skill for Claude Code and Codex

[中文](README.zh-CN.md)

A skill that lets Claude Code or Codex make audio with Seed Audio 1.5, ByteDance's audio model, at 8% off the official price through [HaryAI](https://haryai.com/en/seed-audio-1-5?utm_source=github&utm_medium=readme&utm_campaign=seed-audio-skill). Ask in plain words for a voiceover, a scene with dialogue and music, sound for a silent clip, or a video dubbed into another language; the agent writes the prompt, quotes the price, calls the Seed Audio API and saves the files. No BytePlus or Volcengine account needed. HaryAI is the model store for builders, AI filmmakers and dreamers, with video, image, audio and chat models below their official prices.

What it can do: speech, sound effects and music in one track from a prompt (up to 6 minutes), audio in the voices of up to 6 reference clips or a preset voice, sound for a video or an image, dubbing a Chinese or English video into 30 languages with subtitles, and splitting a recording into up to 6 tracks.

## Install

Claude Code:

```sh
git clone https://github.com/haryai-com/seed-audio-skill /tmp/seed-audio-skill
cp -r /tmp/seed-audio-skill/skills/seed-audio ~/.claude/skills/
```

Codex: the same, into `~/.codex/skills/`.

Gemini CLI (asks for your key on install) or Antigravity:

```sh
gemini extensions install https://github.com/haryai-com/seed-audio-skill
agy plugin install https://github.com/haryai-com/seed-audio-skill
```

Other agents that load skills (Cursor, OpenCode, Hermes Agent, OpenClaw and others): copy `skills/seed-audio` into the folder they read skills from; many read `~/.agents/skills/`.

Then give it your key, from your [HaryAI account page](https://haryai.com/en/dashboard?utm_source=github&utm_medium=readme&utm_campaign=seed-audio-skill). Desktop apps don't read `export` lines in your shell profile, so keep it where your agent keeps its settings, as `HARYAI_KEY` (Codex: `[shell_environment_policy.set]` in `~/.codex/config.toml`; Claude Code: `env` in `~/.claude/settings.json`), or save the key alone in a text file at `~/.haryai/key` (on Windows `%USERPROFILE%\.haryai\key`, with no `.txt` at the end).

Node 18 or later. No other dependencies (ffprobe, if installed, makes quotes for video and audio input exact).

Want video and images too? The [HaryAI plugin](https://github.com/haryai-com/plugins) for Claude Code and Codex calls every model; this skill is the Seed Audio one.

## Use

Ask the agent, for example: "Dub this interview into Japanese and give me the video back." It shows the task and the estimated price and waits for your yes (a confirmation card in Claude Code), then saves the files to `./out`.

The script also works on its own:

```sh
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs 'A rainy street at night, rain and distant traffic. A young woman, teasing: [0.5s:3.0s] "You forgot your umbrella again?"' --subtitles
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs '@Audio 1 says warmly: "See you next week."' --ref-audio speaker://zh_female_vv_uranus_bigtts
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs 'Subway noise and a station chime; a man says quietly: "This is us."' --ref-video clip.mp4 --video
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs --dub interview.mp4 --lang ja --video --subtitles
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs 'Two tracks: all voices, and music with effects together.' --separate scene.mp3
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs --dub interview.mp4 --lang ja --estimate   # price only, nothing sent
```

## Cost

Paid from your HaryAI balance per minute of generated audio, at 8% off the official price: from a prompt or references $0.138 (official $0.15), for a video $0.828, dubbing $0.552, separation $0.046 per minute of each track. A failed or blocked request costs nothing. Using the skill in Claude Code still runs on your own Claude plan; only the audio is paid from HaryAI. All prices: [Seed Audio 1.5 API](https://haryai.com/en/seed-audio-1-5?utm_source=github&utm_medium=readme&utm_campaign=seed-audio-skill).

## Related

- [happywan-skill](https://github.com/haryai-com/happywan-skill) and [seedance-skill](https://github.com/haryai-com/seedance-skill): video with HappyWan and Seedance
- [plugins](https://github.com/haryai-com/plugins): the HaryAI plugin for Claude Code and Codex, every video, image, audio and chat model
- API reference: [docs/audio.md](https://haryai.com/docs/audio.md)

MIT. Prices as of 2026-12-11.
