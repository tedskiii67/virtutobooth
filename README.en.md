# virtutobooth

[Bahasa Indonesia](README.md) · English

An online photobooth and photostrip maker with a Y2K / CRT look. Take 4 photos one at a time, pick from 15 filters, add stickers, and save the result as a photostrip.

Everything runs on your own computer. Your camera, filters, and photos are never sent to a server.

## Requirements

- Node.js 20.9 or newer
- A modern browser (Chrome, Edge, Safari, or Firefox)
- A camera (optional, you can also upload photos)

## Installation

### 1. Install Node.js

Download the LTS version from [nodejs.org](https://nodejs.org), run the installer with the default settings, then restart your computer.

### 2. Get the project folder

Download this project from GitHub with the Code button, then Download ZIP. Extract the ZIP somewhere easy to find, such as your Desktop.

Make sure the folder contains a `package.json` file.

### 3. Open a terminal in the project folder

Windows: open the project folder in File Explorer, click the address bar at the top, type `cmd`, and press Enter.

Mac: right-click the project folder in Finder, choose Services, then New Terminal at Folder. If that option isn't there, open the Terminal app, type `cd ` (with a space), drag the project folder into the Terminal window, and press Enter.

Check that Node.js is installed:

```bash
node -v
```

If a version number appears, Node.js is ready.

### 4. Install dependencies

```bash
npm install
```

You only need to run this once. It takes about 1 to 5 minutes depending on your connection. Yellow `warn` messages can be ignored.

### 5. Run it

```bash
npm run dev
```

Wait until you see `Ready`, then open this address in your browser:

```text
http://localhost:3000
```

Click "try it for yourself" to enter the photobooth, and allow camera access when the browser asks.

Keep the terminal window open while you use the site. To stop it, click the terminal window and press Ctrl + C.

## Running it again

No need to reinstall. Open a terminal in the project folder, run `npm run dev`, and open `http://localhost:3000`.

## How to use

1. Pick a filter in the right panel. Use one filter for every photo (whole strip) or a different one per photo (#1 to #4).
2. Press SHOOT or the Space bar. After the countdown and the shot, choose keep or retake. Repeat until you have 4 photos.
3. Add stickers, adjust effects, and change the layout or frame colour.
4. Click "view strip", then "save photostrip" to save it.

Without a camera, use the upload button to work with photos from your computer.

## Troubleshooting

`node` or `npm` is not recognized
Node.js isn't installed yet, or the computer hasn't been restarted. Repeat step 1, restart, and open a new terminal.

Windows: "running scripts is disabled" error
Use Command Prompt (`cmd`) instead of PowerShell.

`npm install` fails
Check your internet connection and run it again. If it still fails, delete the `node_modules` folder and run `npm install` again.

"Port 3000 is in use"
Another terminal is still running the site. Stop it with Ctrl + C, or open the other address shown in the terminal (for example `http://localhost:3001`).

Camera doesn't show up
- Make sure camera access is allowed. If you blocked it, click the lock icon in the browser's address bar, allow the camera, and refresh.
- Close other apps that are using the camera, such as Zoom, Google Meet, or OBS.
- On Mac, open System Settings, Privacy & Security, Camera, and make sure your browser is enabled.
- Make sure you're on `http://localhost:3000`.

Opening it on a phone over the same WiFi
`npm run dev` can only be reached from the computer itself. To reach it from a phone, stop the server and run:

```bash
npm run build
npm run start
```

On the phone, open the Network address shown in the terminal (for example `http://192.168.1.5:3000`). Phone browsers don't allow the camera on an address like this, because cameras only work on `localhost` or `https` sites. The upload button still works.

Feels slow
Run the lighter production build:

```bash
npm run build
npm run start
```

Then open `http://localhost:3000`. You only need to run `npm run build` once, and again only when the code changes.

## Privacy

- Your camera, filters, stickers, and photos are processed directly in the browser.
- There's no server, account, or database. Photos are never sent anywhere.
- Photos are only saved when you press save, straight into your Downloads folder.
