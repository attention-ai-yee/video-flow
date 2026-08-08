# Douyin Publish Playbook (browser-use MCP)

Publish a finished RepoReel MP4 to Douyin through the user's already-logged-in Chrome.
The description editor is a **Slate.js contenteditable** that silently corrupts text under
naive automation. Follow this file exactly; do not improvise editor interactions.

## Tooling notes (browser-use MCP)

- `take_snapshot` returns a uid-addressable accessibility tree. UIDs are **not stable** across
  snapshots — re-read them after every navigation or DOM change.
- `fill` types into an input/textarea/contenteditable by uid.
- `press_key` sends a single key only. It has **no modifier support** — passing `modifiers`
  is ignored and the literal key (e.g. `a`) gets typed into the focused field. Never use it
  for Ctrl+A / Ctrl+End.
- `evaluate_script` runs a JS function and returns JSON. Reliable for clicks/focus; **not**
  reliable for text mutation on this editor (see below).
- `upload_file` attaches a local file to a file input (or an element that opens a chooser).
- `handle_dialog` accepts/dismisses browser dialogs (e.g. the `beforeunload` leave prompt).

## The Slate editor problem

The 作品描述 (description) field is a Slate.js contenteditable. These operations **corrupt** it:

- `fill` on a NON-empty editor → appends/duplicates instead of replacing.
- `evaluate_script` + `document.execCommand('insertText', ...)` → fires Slate's autocomplete
  repeatedly, producing duplicated and interleaved text.
- `evaluate_script` + `execCommand('delete')` after select-all → does NOT actually clear it.
- `press_key` with Ctrl+A / Ctrl+End → modifiers dropped, types a literal character.

The ONLY reliable write path is: **`fill` exactly once, into an EMPTY editor.**
If the editor already has content, do not try to clean it programmatically — reset the form
instead (see "Recovery" below).

## Happy-path sequence

1. `navigate_page` → `https://creator.douyin.com/creator-micro/content/upload`.
   - If a `beforeunload` dialog blocks navigation, call `handle_dialog` accept, then navigate again.
2. If a "你还有上次未发布的视频，是否继续编辑？" banner appears, click **放弃** to start clean.
   (Continuing an old draft carries a dirty editor that breaks step 5.)
3. `take_snapshot`, find the `Choose File` input, `upload_file` the final MP4.
   The page auto-advances to `.../content/post/video?enter_from=publish_page` and shows an
   upload progress bar. Wait until the preview slider appears (valuemax = duration seconds).
4. `fill` the **title** textbox (<= 30 chars). This is a plain input — safe.
5. `fill` the **description** contenteditable ONCE, while it is still empty (`0 / 1000`),
   with body text + space-separated hashtags in a single string, e.g.:
   `本周GitHub榜单…你收藏了哪个？ #GitHub #开源 #程序员 #AI #人工智能`
   - Put hashtags at the END, separated by spaces.
   - Leading `#` triggers the topic suggestion dropdown; that is expected.
6. Verify with `take_snapshot`: each hashtag should become its own node (`#` + name split into
   separate StaticText spans) and the counter should read body+tags length (e.g. `110 / 1000`).
   The LAST hashtag often stays plain text. Click its entry in the suggestion dropdown
   (the list showing `话题名 + 播放量`) to convert it into a real topic tag.
7. Optional: 发文助手 auto-runs. `作品未见异常` = pass. `横/竖双封面缺失` is an optional
   suggestion — safe to ignore.
8. Click **发布**.
9. Confirm success: the page redirects to `内容管理` and shows `发布成功`. Click the **审核中**
   tab and verify the new video appears there with the correct title and duration.

## Recovery: editor got corrupted

If the description ever shows duplicated/garbled text or a wrong character count, the editor
state is unrecoverable programmatically. Reset the whole form:

1. `navigate_page` back to `.../content/upload`.
2. `handle_dialog` accept if the leave prompt appears; navigate again if needed.
3. Click **放弃** on the "continue previous?" banner.
4. Re-`upload_file` the MP4 (upload is fast, ~seconds).
5. Redo the happy path from step 4, filling the description ONCE into the empty editor.

Re-uploading is cheaper and more reliable than fighting the editor.

## Copy used for the weekly episode

- Title (25/30): `GitHub本周最猛10个开源项目，第一名涨1万星`
- Body: `本周GitHub榜单太硬核了。能给逆向和CTF自动配工具链的安全路由器、4GB显存跑70B大模型的推理神器、给AI团队当记忆中枢的数据库…每个都是干货。你收藏了哪个？`
- Hashtags (5, the max): `#GitHub #开源 #程序员 #AI #人工智能`

Refresh the body/title per edition; keep hashtags within the 5-tag cap.

## Platform limits

- Title: 30 chars. Description: 1000 chars. Hashtags: max 5.
- Visibility default 公开, 允许保存, 立即发布 — leave defaults unless told otherwise.
- After 发布 the video sits in 审核中 (review) before going public; that is normal.
