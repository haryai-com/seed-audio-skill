# Claude Code 和 Codex 用的 Seed Audio 1.5 skill

[English](README.md)

装上这个 skill，Claude Code 或 Codex 就能用字节跳动的音频模型 Seed Audio 1.5 生成音频，通过 [HaryAI](https://haryai.com/zh/seed-audio-1-5?utm_source=github&utm_medium=readme&utm_campaign=seed-audio-skill) 调用，价格是官方价 92 折。用大白话说想要什么，比如一段旁白、一场有台词有配乐的戏、给无声视频配上声音、把视频翻译成别的语言配音，agent 会自己写提示词、先报价、再调用 Seed Audio API，把文件存下来。不用开火山引擎或 BytePlus 账号。HaryAI 是超创、AI 导演和独立开发者的模型超市，视频、图片、音频和对话模型都比官方价便宜。

能做的事：按提示词把人声、音效和背景音乐生成在同一条音轨里（一次最长 6 分钟）；照着最多 6 段参考音频或者一个预置音色说话；给视频或者一张图片配声音；把中文或英文视频翻译成 30 种语言配音，附带字幕；把一段音频拆成最多 6 条音轨。

## 安装

Claude Code：

```sh
git clone https://github.com/haryai-com/seed-audio-skill /tmp/seed-audio-skill
cp -r /tmp/seed-audio-skill/skills/seed-audio ~/.claude/skills/
```

Codex：同样的做法，放进 `~/.codex/skills/`。

Gemini CLI（安装时会让你填 key）或 Antigravity：

```sh
gemini extensions install https://github.com/haryai-com/seed-audio-skill
agy plugin install https://github.com/haryai-com/seed-audio-skill
```

其他能加载 skill 的 Agent（Cursor、OpenCode、Hermes Agent、OpenClaw 等）：把 `skills/seed-audio` 复制到它读取 skill 的目录，很多都读 `~/.agents/skills/`。

然后把 key 交给它，key 在 [HaryAI 账户页](https://haryai.com/zh/dashboard?utm_source=github&utm_medium=readme&utm_campaign=seed-audio-skill) 复制。桌面应用不读 shell 配置文件里的 `export`，所以要把 key 存在 Agent 自己保存配置的地方，名字叫 `HARYAI_KEY`（Codex 是 `~/.codex/config.toml` 的 `[shell_environment_policy.set]`，Claude Code 是 `~/.claude/settings.json` 的 `env`），或者把 key 单独存成一个文本文件 `~/.haryai/key`（Windows 上是 `%USERPROFILE%\.haryai\key`，文件名后面不要带 `.txt`）。

需要 Node 18 或更新版本，没有别的依赖（装了 ffprobe 的话，给视频或音频做输入时报价会更准）。

还想做视频和图片？Claude Code 和 Codex 可以装 [HaryAI 插件](https://github.com/haryai-com/plugins)，所有模型都能用；这个 skill 只管 Seed Audio。

## 使用

直接跟 agent 说，比如："把这段采访翻译成日语配音，把视频也给我。" 它会先告诉你要做什么、大概多少钱，等你确认了才发请求（在 Claude Code 里是一张确认卡），做好的文件存在 `./out`。

脚本也可以单独用：

```sh
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs '深夜的便利店，冰柜嗡嗡响。年轻女店员，困倦但温柔：[0.5s:3.0s] "欢迎光临，要热一下吗？"' --subtitles
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs '@Audio 1 温柔地说："我们下周见。"' --ref-audio speaker://zh_female_vv_uranus_bigtts
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs '地铁行驶的轰鸣和报站提示音，一个乘客低声说："到站了。"' --ref-video clip.mp4 --video
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs --dub interview.mp4 --lang ja --video --subtitles
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs '拆成两条音轨：所有人声，以及音乐和音效。' --separate scene.mp3
node ~/.claude/skills/seed-audio/scripts/seed-audio.mjs --dub interview.mp4 --lang ja --estimate   # 只估价，不发请求
```

## 费用

按生成音频的时长从 HaryAI 余额扣费，价格是官方价 92 折，每分钟：按提示词或参考生成 $0.138（官方价 $0.15），给视频配声音 $0.828，视频翻译配音 $0.552，音轨分离每条音轨 $0.046。请求失败或被审核拦下不收钱。在 Claude Code 里用这个 skill，Claude 照常用你自己的订阅，只有音频从 HaryAI 扣费。全部价格见 [Seed Audio 1.5 API](https://haryai.com/zh/seed-audio-1-5?utm_source=github&utm_medium=readme&utm_campaign=seed-audio-skill)。

## 相关

- [happywan-skill](https://github.com/haryai-com/happywan-skill) 和 [seedance-skill](https://github.com/haryai-com/seedance-skill)：用 HappyWan 和 Seedance 做视频
- [plugins](https://github.com/haryai-com/plugins)：Claude Code 和 Codex 用的 HaryAI 插件，视频、图片、音频和对话模型都能用
- 接口文档：[docs/audio.md](https://haryai.com/docs/audio.md)

MIT 许可。价格截至 2026-12-16。
