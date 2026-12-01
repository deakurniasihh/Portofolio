# Dea Kurniasih — Portfolio

Built with Gatsby 5, three.js and JavaScript. Requires Node.js.

```bash
npm install
npm run develop   # http://localhost:8000
npm run build     # output in public/
npm test          # checks that every referenced image exists
```

Text is in `src/data/content.js`. Styling and colors are in `src/styles/global.css`.
The 3D scenes are in `src/components/scenes.js`.

## Images

Originals live in `asset/photos/` and demo videos in `asset/videos/`. The two unblurred grade sheets are
listed in `.gitignore`, so rebuilding images needs a copy of them.
After changing a photo, rebuild the web copies:

```bash
powershell -ExecutionPolicy Bypass -File scripts/images.ps1
```

`techcorp.png`, `agent.png` and `chatbot.png` in `static/img` have no original in `asset/photos/`.
They are low-resolution crops: replace the files directly with sharper screenshots.
