---
name: reporeel-weekly-pipeline
description: End-to-end pipeline that produces the RepoReel GitHub weekly trending vertical video (collect ranking, LLM editorial, Doubao TTS voice, Remotion render, loudness-normalized final MP4) and publishes it to Douyin via browser automation. Use when the user asks to generate this week's GitHub ranking video, run the weekly/monthly RepoReel pipeline, or upload/publish a finished RepoReel video to Douyin (抖音).
---

# RepoReel Weekly Pipeline + Douyin Publish

Produces a ~3 min vertical (1080x1920) GitHub trending video and publishes it to Douyin.

## Working directory

All production commands run in the temp clone, NOT the workspace root:

```
g:\repo\video-flow\output\work\repo-reel
```

Scripts there resolve the repo root via `Path(__file__).resolve().parents[N]`. Always `Push-Location` (or `cd`) into that directory before running any script. The canonical repo is `attention-ai-yee/repo-reel`, branch `main`.

## Environment prerequisites

- Python 3.11+ on PATH (the scripts auto-resolve; avoid the WindowsApps stub).
- FFmpeg/FFprobe: winget install does NOT add to PATH. Prepend in the same PowerShell session:
  ```powershell
  $env:PATH = "g:\repo\video-flow\output\work\repo-reel\remotion\node_modules\@remotion\compositor-win32-x64-msvc;" + $env:PATH
  ```
- Doubao TTS credentials in `config\doubao.json` (`{"api_key","app_key"}`), gitignored.
- Node deps: `remotion\node_modules` already installed (skip reinstall when present).

## Config

`config\weekly.json` holds the live knobs. Current production values:
- `voice.provider`: `doubao`, `voice.name`: `zh_female_wanwanxiaohe_moon_bigtts`, `voice.speech_rate`: `1.3`
- `editorial.provider`: `codex_cli`

`auto_prepare.py` copies `config["voice"]` verbatim into the episode JSON. To change speed/voice, edit `config\weekly.json` BEFORE running auto_prepare, or edit the episode's `voice` block after.

## End-to-end steps

Run from `output\work\repo-reel`. Replace `<ED>` with the edition date (e.g. `2026-08-08`).

1. **Collect ranking**
   ```powershell
   python scripts\collect_weekly.py --edition <ED> --output data\weekly-<ED>.json
   ```

2. **Editorial + dossier + assets + episode** (LLM writes the narration)
   ```powershell
   python scripts\auto_prepare.py --edition <ED> --config config\weekly.json --weekly data\weekly-<ED>.json --episode-output data\episode-<ED>.json
   ```
   - To regenerate the copy with a changed prompt, DELETE `data\editorial-<ED>.json` first and do NOT pass `--reuse-editorial`.
   - To reuse existing copy (e.g. only re-fetch assets), pass `--reuse-editorial`.
   - codex_cli floods stdout with its system prompt; redirect to a log if the terminal looks stuck: `... *> output\work\ap_run.log`, then check exit code.

3. **Lint narration** (banned AI-style phrasing + meta-commentary)
   ```powershell
   python scripts\lint_episode.py --input data\episode-<ED>.json
   ```

4. **Generate voice + sentence timeline**
   ```powershell
   python scripts\generate_voice.py --input data\episode-<ED>.json --timeline-output remotion\src\generated\full-timeline.json
   ```
   Always pass `--timeline-output` explicitly; the default resolves to the pilot timeline when the episode stem lacks `full`.

5. **Render** (Remotion needs an explicit `--port` on Windows; pick a free one)
   - Preview (half-res, fast): add `--scale=0.5 --crf=22`
   - Full master: `--crf=18`
   ```powershell
   Push-Location remotion
   .\node_modules\.bin\remotion.cmd render src\index.ts GitHubWeeklyV2Full ..\output\github-weekly-<ED>-raw.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=192k --concurrency=3 --port=3342
   Pop-Location
   ```
   If render fails with "No available ports", a stale node process holds the port — kill node or bump `--port`.

6. **Loudness normalize + faststart** (final deliverable)
   ```powershell
   ffmpeg -y -hide_banner -loglevel warning -i output\github-weekly-<ED>-raw.mp4 -map 0:v:0 -map 0:a:0 -c:v copy -af "loudnorm=I=-16:LRA=7:TP=-1.5" -c:a aac -b:a 192k -ar 48000 -movflags +faststart output\github-weekly-<ED>.mp4
   ```

The publish-ready file is `output\github-weekly-<ED>.mp4`.

## Known data-quality caveats

- GitHub API rate limiting during asset fetch produces `metadata_api_failed` / `readme_api_failed` warnings; affected repos fall back to tiny program-generated SVG placeholder cards instead of real README screenshots. Check the episode's asset list and warn the user if any rank uses a placeholder.
- The editorial LLM can drift into narrating data gaps ("事实包只给总述", "待补全") instead of describing the project. `lint_episode.py` + prompt rule 11 in `auto_prepare.py` guard against this; if it recurs, regenerate the editorial (step 2, delete editorial file first).

## Douyin publish (browser automation)

Publish the final MP4 via the `browser-use` MCP tools against the user's already-logged-in Chrome. See [douyin-publish.md](douyin-publish.md) for the full fragile-step playbook — the description editor is a Slate.js contenteditable that corrupts text under naive automation. Read it before touching the form.

Quick sequence:
1. `navigate_page` to `https://creator.douyin.com/creator-micro/content/upload`.
2. If a "continue previous?" prompt appears, click 放弃 (abandon) to start clean.
3. `upload_file` the final MP4 via the `Choose File` input; the page auto-advances to the post form.
4. `fill` the title (<=30 chars).
5. `fill` the description ONCE while it is EMPTY, with body + hashtags in a single string.
6. The last hashtag may stay plain text; click its suggestion-dropdown entry to convert it to a real topic tag.
7. Click 发布, then confirm the video appears under 内容管理 as 审核中.

Platform limits: title 30 chars, description 1000 chars, max 5 hashtags. 发文助手 auto-checks ("作品未见异常" = OK). "横/竖双封面缺失" is an optional suggestion, safe to ignore.
