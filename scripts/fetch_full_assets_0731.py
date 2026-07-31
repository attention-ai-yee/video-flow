#!/usr/bin/env python3
"""Fetch and normalize official project-owned assets for the 2026-07-31 full episode.

Each repository below is on the 2026-07-31 GitHub Trending weekly board. Only
official, project-owned assets (README screenshots, demo GIF/MP4, logos) are used,
with the repository license and source URL recorded in the manifest.
"""

from __future__ import annotations

import json
from pathlib import Path
import shutil
import subprocess
import urllib.request


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "remotion" / "public" / "assets-0731"
RAW = ROOT / "output" / "work" / "full-assets-0731"

ASSETS = [
    # #01 block/buzz (Apache-2.0)
    {
        "path": "buzz/channel-thread.png",
        "url": "https://raw.githubusercontent.com/block/buzz/main/docs/assets/screenshots/channel-thread.png",
        "repo": "https://github.com/block/buzz",
        "license": "Apache-2.0",
    },
    {
        "path": "buzz/channel-agents.png",
        "url": "https://raw.githubusercontent.com/block/buzz/main/docs/assets/screenshots/channel-agents.png",
        "repo": "https://github.com/block/buzz",
        "license": "Apache-2.0",
    },
    {
        "path": "buzz/media-comments.png",
        "url": "https://raw.githubusercontent.com/block/buzz/main/docs/assets/screenshots/media-comments.png",
        "repo": "https://github.com/block/buzz",
        "license": "Apache-2.0",
    },
    # #02 mattpocock/skills (MIT) — banner only (README has no product screenshots)
    {
        "path": "skills/banner.png",
        "url": "https://res.cloudinary.com/total-typescript/image/upload/v1777382277/skills-repo-dark_2x.png",
        "repo": "https://github.com/mattpocock/skills",
        "license": "MIT",
    },
    # #03 diegosouzapw/OmniRoute (MIT) — default branch release/v3.8.50
    {
        "path": "omniroute/dashboard.png",
        "url": "https://raw.githubusercontent.com/diegosouzapw/OmniRoute/release/v3.8.50/docs/screenshots/MainOmniRoute.png",
        "repo": "https://github.com/diegosouzapw/OmniRoute",
        "license": "MIT",
    },
    {
        "path": "omniroute/analytics.png",
        "url": "https://raw.githubusercontent.com/diegosouzapw/OmniRoute/release/v3.8.50/docs/screenshots/03-analytics.png",
        "repo": "https://github.com/diegosouzapw/OmniRoute",
        "license": "MIT",
    },
    {
        "path": "omniroute/health.png",
        "url": "https://raw.githubusercontent.com/diegosouzapw/OmniRoute/release/v3.8.50/docs/screenshots/04-health.png",
        "repo": "https://github.com/diegosouzapw/OmniRoute",
        "license": "MIT",
    },
    # #04 bojieli/ai-agent-book (Apache-2.0) — star-history only (no product UI)
    {
        "path": "ai-agent-book/star-history.png",
        "url": "https://raw.githubusercontent.com/bojieli/ai-agent-book/main/assets/star-history-dark.png",
        "repo": "https://github.com/bojieli/ai-agent-book",
        "license": "Apache-2.0",
    },
    # #05 koala73/worldmonitor (AGPL-3.0)
    {
        "path": "worldmonitor/dashboard.jpg",
        "url": "https://raw.githubusercontent.com/koala73/worldmonitor/main/docs/images/worldmonitor-7-mar-2026.jpg",
        "repo": "https://github.com/koala73/worldmonitor",
        "license": "AGPL-3.0",
    },
    # #06 ayghri/i-have-adhd (MIT) — logo only (before/after is a text table)
    {
        "path": "i-have-adhd/logo.png",
        "url": "https://raw.githubusercontent.com/ayghri/i-have-adhd/main/logo.png",
        "repo": "https://github.com/ayghri/i-have-adhd",
        "license": "MIT",
    },
    # #07 earendil-works/pi (MIT) — mascot only (demo lives on pi.dev)
    {
        "path": "pi/exy.png",
        "url": "https://raw.githubusercontent.com/earendil-works/pi/main/packages/coding-agent/docs/images/exy.png",
        "repo": "https://github.com/earendil-works/pi",
        "license": "MIT",
    },
    # #08 alibaba/open-code-review (Apache-2.0)
    {
        "path": "open-code-review/highlights.png",
        "url": "https://raw.githubusercontent.com/alibaba/open-code-review/main/imgs/highlights-en.png",
        "repo": "https://github.com/alibaba/open-code-review",
        "license": "Apache-2.0",
    },
    {
        "path": "open-code-review/benchmark.png",
        "url": "https://raw.githubusercontent.com/alibaba/open-code-review/main/imgs/benchmark-en.png",
        "repo": "https://github.com/alibaba/open-code-review",
        "license": "Apache-2.0",
    },
    {
        "path": "open-code-review/providers.jpg",
        "url": "https://raw.githubusercontent.com/alibaba/open-code-review/main/imgs/providers.jpg",
        "repo": "https://github.com/alibaba/open-code-review",
        "license": "Apache-2.0",
    },
    # #09 citrolabs/ego-lite (MIT)
    {
        "path": "_raw/ego-lite-demo.mp4",
        "url": "https://github.com/user-attachments/assets/ffe7954b-58ee-411e-b35d-ec30c58a08bc",
        "repo": "https://github.com/citrolabs/ego-lite",
        "license": "MIT",
    },
    {
        "path": "ego-lite/benchmark.png",
        "url": "https://raw.githubusercontent.com/citrolabs/ego-lite/main/docs/assets/ego-vs-agent-benchmark.png",
        "repo": "https://github.com/citrolabs/ego-lite",
        "license": "MIT",
    },
    # #10 virgiliojr94/book-to-skill (MIT) — logo only (README has no product UI)
    {
        "path": "book-to-skill/logo.png",
        "url": "https://raw.githubusercontent.com/virgiliojr94/book-to-skill/master/docs/assets/logo.png",
        "repo": "https://github.com/virgiliojr94/book-to-skill",
        "license": "MIT",
    },
]


def run_ffmpeg(*args: str) -> None:
    completed = subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args],
        text=True,
        capture_output=True,
    )
    if completed.returncode:
        raise RuntimeError(completed.stderr)


def download() -> list[dict]:
    request_headers = {"User-Agent": "video-flow-v2-full/0.3"}
    manifest: list[dict] = []
    for asset in ASSETS:
        relative = Path(asset["path"])
        target = (
            RAW / relative.relative_to("_raw")
            if relative.parts and relative.parts[0] == "_raw"
            else OUT / relative
        )
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists() or target.stat().st_size < 256:
            request = urllib.request.Request(asset["url"], headers=request_headers)
            with urllib.request.urlopen(request, timeout=120) as response:
                target.write_bytes(response.read())
        manifest.append({**asset, "bytes": target.stat().st_size})
        print(f"{asset['path']}: {target.stat().st_size:,} bytes")
    return manifest


def normalize() -> None:
    # ego-lite official demo MP4 -> trimmed, muted, 1080-wide, 30fps clip
    demo_src = RAW / "ego-lite-demo.mp4"
    demo_target = OUT / "ego-lite" / "demo.mp4"
    demo_target.parent.mkdir(parents=True, exist_ok=True)
    if not demo_target.exists() or demo_target.stat().st_mtime < demo_src.stat().st_mtime:
        run_ffmpeg(
            "-i",
            str(demo_src),
            "-t",
            "9",
            "-vf",
            "fps=30,scale='min(1080,iw)':-2:flags=lanczos",
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            str(demo_target),
        )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)
    manifest = download()
    normalize()
    manifest.append(
        {
            "path": "ego-lite/demo.mp4",
            "source": "official README demo (user-attachments MP4), trimmed to 9s and muted",
            "repo": "https://github.com/citrolabs/ego-lite",
            "license": "MIT",
            "bytes": (OUT / "ego-lite" / "demo.mp4").stat().st_size,
        }
    )
    (OUT / "full-asset-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"assets ready: {len(manifest)} entries -> {OUT}")


if __name__ == "__main__":
    main()
