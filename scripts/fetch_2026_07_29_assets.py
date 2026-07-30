#!/usr/bin/env python3
"""Fetch and normalize official assets for the 2026-07-29 RepoReel episode."""

from __future__ import annotations

from http.client import IncompleteRead
import json
from pathlib import Path
import shutil
import subprocess
import time
import urllib.request


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "remotion" / "public" / "assets" / "weekly-2026-07-29"
RAW = ROOT / "assets" / "cache" / "weekly-2026-07-29"
CAPTURED = ROOT / "output" / "playwright" / "2026-07-29"

ASSETS = [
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
        "path": "skills/hero.png",
        "url": "https://res.cloudinary.com/total-typescript/image/upload/v1777382277/skills-repo-dark_2x.png",
        "repo": "https://github.com/mattpocock/skills",
        "license": "MIT",
    },
    {
        "path": "omniroute/dashboard.png",
        "url": "https://raw.githubusercontent.com/diegosouzapw/OmniRoute/release/v3.8.50/docs/screenshots/MainOmniRoute.png",
        "repo": "https://github.com/diegosouzapw/OmniRoute",
        "license": "MIT",
    },
    {
        "path": "omniroute/health.png",
        "url": "https://raw.githubusercontent.com/diegosouzapw/OmniRoute/release/v3.8.50/docs/screenshots/04-health.png",
        "repo": "https://github.com/diegosouzapw/OmniRoute",
        "license": "MIT",
    },
    {
        "path": "i-have-adhd/logo.png",
        "url": "https://raw.githubusercontent.com/ayghri/i-have-adhd/main/logo.png",
        "repo": "https://github.com/ayghri/i-have-adhd",
        "license": "MIT",
    },
    {
        "path": "ruview/hero.png",
        "url": "https://raw.githubusercontent.com/ruvnet/RuView/main/assets/ruview-seed.png",
        "repo": "https://github.com/ruvnet/RuView",
        "license": "MIT",
    },
    {
        "path": "ruview/v2-screen.png",
        "url": "https://raw.githubusercontent.com/ruvnet/RuView/main/assets/v2-screen.png",
        "repo": "https://github.com/ruvnet/RuView",
        "license": "MIT",
    },
    {
        "path": "ego-lite/banner.png",
        "url": "https://raw.githubusercontent.com/citrolabs/ego-lite/main/docs/assets/banner.png",
        "repo": "https://github.com/citrolabs/ego-lite",
        "license": "MIT",
    },
    {
        "path": "_raw/ego-lite-demo.mp4",
        "url": "https://github.com/user-attachments/assets/ffe7954b-58ee-411e-b35d-ec30c58a08bc",
        "repo": "https://github.com/citrolabs/ego-lite",
        "license": "MIT",
    },
    {
        "path": "open-code-review/highlights.png",
        "url": "https://raw.githubusercontent.com/alibaba/open-code-review/main/imgs/highlights-en.png",
        "repo": "https://github.com/alibaba/open-code-review",
        "license": "Apache-2.0",
    },
    {
        "path": "open-code-review/providers.jpg",
        "url": "https://raw.githubusercontent.com/alibaba/open-code-review/main/imgs/providers.jpg",
        "repo": "https://github.com/alibaba/open-code-review",
        "license": "Apache-2.0",
    },
]

LOCAL_ASSETS = [
    {
        "path": "worldmonitor/site.png",
        "source": CAPTURED / "worldmonitor.png",
        "repo": "https://github.com/koala73/worldmonitor",
        "license": "AGPL-3.0",
        "note": "Captured from the official worldmonitor.app landing page.",
    },
    {
        "path": "ai-agent-book/site.png",
        "source": CAPTURED / "ai-agent-book.png",
        "repo": "https://github.com/bojieli/ai-agent-book",
        "license": "Apache-2.0",
        "note": "Captured from the official GitHub Pages edition.",
    },
    {
        "path": "pi/site.png",
        "source": CAPTURED / "pi.png",
        "repo": "https://github.com/earendil-works/pi",
        "license": "MIT",
        "note": "Captured from the official pi.dev website.",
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


def download_bytes(url: str, attempts: int = 4) -> bytes:
    last_error: Exception | None = None
    best = b""
    for attempt in range(1, attempts + 1):
        request = urllib.request.Request(
            url,
            headers={
                "User-Agent": "RepoReel/0.3 asset collector",
                "Accept-Encoding": "identity",
                "Connection": "close",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                payload = response.read()
        except IncompleteRead as error:
            payload = error.partial
            last_error = error
        except Exception as error:  # network errors are retried with a short backoff
            last_error = error
            payload = b""
        if len(payload) > len(best):
            best = payload
        if len(payload) >= 512:
            return payload
        if attempt < attempts:
            time.sleep(attempt)
    if len(best) >= 512:
        return best
    raise RuntimeError(f"Could not download {url}: {last_error}")


def download() -> list[dict]:
    manifest: list[dict] = []
    for asset in ASSETS:
        relative = Path(asset["path"])
        target = (
            RAW / relative.relative_to("_raw")
            if relative.parts[0] == "_raw"
            else OUT / relative
        )
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists() or target.stat().st_size < 512:
            target.write_bytes(download_bytes(asset["url"]))
        manifest.append({**asset, "bytes": target.stat().st_size})
        print(f"{asset['path']}: {target.stat().st_size:,} bytes")
    return manifest


def copy_local(manifest: list[dict]) -> None:
    for asset in LOCAL_ASSETS:
        source = Path(asset["source"])
        if not source.exists() or source.stat().st_size < 512:
            raise FileNotFoundError(f"Missing browser capture: {source}")
        target = OUT / asset["path"]
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
            shutil.copy2(source, target)
        manifest.append(
            {
                "path": asset["path"],
                "source": str(source.relative_to(ROOT)).replace("\\", "/"),
                "repo": asset["repo"],
                "license": asset["license"],
                "note": asset["note"],
                "bytes": target.stat().st_size,
            }
        )
        print(f"{asset['path']}: {target.stat().st_size:,} bytes")


def normalize() -> None:
    source = RAW / "ego-lite-demo.mp4"
    target = OUT / "ego-lite" / "demo.mp4"
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
        run_ffmpeg(
            "-i",
            str(source),
            "-t",
            "9",
            "-vf",
            "fps=30,scale='min(1280,iw)':-2:flags=lanczos",
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            str(target),
        )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)
    manifest = download()
    copy_local(manifest)
    normalize()
    manifest.append(
        {
            "path": "ego-lite/demo.mp4",
            "source": "_raw/ego-lite-demo.mp4",
            "repo": "https://github.com/citrolabs/ego-lite",
            "license": "MIT",
            "bytes": (OUT / "ego-lite" / "demo.mp4").stat().st_size,
        }
    )
    (OUT / "asset-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"manifest={OUT / 'asset-manifest.json'}")


if __name__ == "__main__":
    main()
