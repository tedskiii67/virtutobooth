# ✦ virtutobooth ✦

[🇮🇩 Bahasa Indonesia](README.md) · 🇬🇧 English

An online photobooth & photostrip maker with a dreamy Y2K / CRT vibe. Take 4 poses one at a time, pick from 15 filters, add die-cut stickers, then save it all as a photostrip.

Everything runs **on your own computer**: your camera, filters and photos are never sent to any server.

---

## Install guide (no coding experience needed)

Don't worry, you don't need to know how to code. Just follow the steps slowly, top to bottom. You only need to do this **once**. After that, see [Opening it again later](#opening-it-again-later).

It takes about 10–15 minutes in total, mostly waiting for downloads.

### Step 1: Install Node.js

Node.js is the program your computer needs to run this website.

1. Go to **https://nodejs.org**
2. Click the download button labelled **LTS** (the most stable version).
3. Open the downloaded file and keep clicking **Next / Continue** until it's done. Leave every option on its default.
4. When it's finished, **restart your computer** (just to be safe).

> Minimum version: Node.js **20.9** or newer. The LTS version on the website is always newer than that.

### Step 2: Get the virtutobooth folder

You need this project's folder on your computer.

- **If you got a ZIP file:** right-click it → **Extract All** (Windows), or double-click it (Mac). Put the resulting folder somewhere easy to find, like your **Desktop**.
- **If you're on GitHub:** click the green **Code** button → **Download ZIP**, then extract it as above.

Make sure the folder contains a file called `package.json`. If you can't see it, there's probably a folder inside the folder: open one level deeper.

### Step 3: Open a Terminal in that folder

The terminal is a window where you type commands. Don't be scared, you only need 2–3 of them.

**Windows**
1. Open the virtutobooth folder in File Explorer (the one with `package.json` in it).
2. Click the address bar at the top (where the folder location is shown), delete what's there, type `cmd`, and press **Enter**.
3. A black window appears. That's the terminal, and it's already pointed at the right folder.

**Mac**
1. Open **Finder** and find the virtutobooth folder.
2. Right-click the folder → **Services** → **New Terminal at Folder**.
   (If that option isn't there: open the **Terminal** app, type `cd ` (with a space after `cd`), **drag the virtutobooth folder into the Terminal window**, and press **Enter**.)

**Check that Node.js is installed:** type this into the terminal and press Enter:

```bash
node -v
```

If you see a version number (for example `v24.11.0`), you're good. If you get a "not recognized" or "command not found" error, go back to Step 1 and make sure you restarted your computer.

### Step 4: Download the ingredients (only once)

Type this and press **Enter**:

```bash
npm install
```

This downloads everything the website needs. Wait until it finishes and the text stops moving (1–5 minutes depending on your internet). Yellow `warn` messages are normal and can be ignored.

### Step 5: Start the website

Type this and press **Enter**:

```bash
npm run dev
```

Wait until you see something like this:

```text
▲ Next.js
- Local:   http://localhost:3000
✓ Ready
```

### Step 6: Open it in your browser

Open **Chrome**, **Edge**, **Safari** or **Firefox**, and type this into the address bar:

```text
http://localhost:3000
```

Done! 🎉 The first page is the landing page. Scroll down or click **try it for yourself** to enter the photobooth. When the browser asks for camera permission, click **Allow**.

> ⚠️ **Don't close the terminal window** while you're using the website. The terminal is its "engine": close it and the website stops.

### Step 7: Turn it off when you're done

Click on the terminal window and press **Ctrl + C** (on both Windows and Mac). Then you can close it.

---

## Opening it again later

No need to reinstall. Just:

1. Open a terminal in the virtutobooth folder (like **Step 3**).
2. Type `npm run dev` and press Enter.
3. Open `http://localhost:3000` in your browser.

---

## Quick how-to

1. In the booth, pick a **filter** in the right panel. Use one filter for every photo (**whole strip**) or a different one per photo (**#1–#4**).
2. Press the pink **SHOOT** button (or **Space**). Countdown, snap, then choose **✓ keep** or **↻ retake**. Repeat until you have 4 photos.
3. Add **stickers**, tweak **effects**, change the **layout** (strip, grid, polaroid) and the **frame** colour.
4. Click **view strip →**, then **⤓ save photostrip** to save it to your computer.

No camera? Click **⇪ upload** to use photos from your computer.

---

## Troubleshooting

**`node` / `npm` "is not recognized" or "command not found"**
Node.js isn't installed yet, or you haven't restarted. Redo Step 1, restart, then open a new terminal.

**Windows: a red error about "running scripts is disabled"**
Use **Command Prompt** (`cmd`) like in Step 3, not PowerShell.

**`npm install` fails / network error**
Check your internet and run `npm install` again. If it still fails, delete the `node_modules` folder inside the virtutobooth folder and run `npm install` again.

**"Port 3000 is in use"**
Usually another terminal is still running this website. Close that one (Ctrl + C), or just open the other address the terminal shows you (for example `http://localhost:3001`).

**Camera doesn't show up / "NO SIGNAL"**
- Make sure you clicked **Allow** when asked for camera access. If you clicked Block, click the lock/camera icon in the browser's address bar → allow the camera → refresh the page.
- Close other apps that are using the camera (Zoom, Google Meet, FaceTime, OBS, etc.).
- **Mac:** open **System Settings → Privacy & Security → Camera** and make sure your browser is ticked.
- Make sure the address is `http://localhost:3000`, not something else.

**Want to open it on your phone over the same WiFi?**
`npm run dev` only works on the computer itself. To open it from your phone, stop it first (Ctrl + C), then run the "finished" version:

```bash
npm run build
npm run start
```

On your phone (connected to the same WiFi), open the **Network** address shown in the terminal, for example `http://192.168.1.5:3000`.
Note: through an address like that, phone browsers **won't allow the camera**, because cameras only work on `localhost` or `https` sites. You can still use **⇪ upload** to pick photos from your gallery.

**Feels slow / laggy**
Try the lighter version (the "finished" build instead of the coding version):

```bash
npm run build
npm run start
```

Then open `http://localhost:3000` as usual. You only need to run `npm run build` once (again only if the code changes).

---

## Privacy

- Your camera, filters, stickers and photos are all processed **in your own browser**.
- There's no server, no account and no database. Your photos **are never sent anywhere**.
- Photos are only saved when you click **save** yourself, straight into your Downloads folder.
