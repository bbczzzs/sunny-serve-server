# Sunny Serve — Match Server

Tiny WebSocket server that powers online multiplayer:
rooms with 4-letter codes, a quick-match queue, and message relay.

## Deploy on Render (free)

1. Put these 3 files (server.js, package.json, README.md) in a GitHub repo
   (can be a folder in your game repo or its own repo).
2. Go to https://render.com -> New -> Web Service -> connect that repo.
3. Settings:
   - Runtime: Node
   - Build command:  npm install
   - Start command:  npm start
   - Instance type:  Free
4. Deploy. Render gives you a URL like:
   https://sunny-serve-server.onrender.com
5. Your WebSocket URL is the same with wss://
   wss://sunny-serve-server.onrender.com
6. Open the game's index.html, find the line near the multiplayer section:
   const SIGNAL_URL = 'wss://PASTE-YOUR-SERVER-URL-HERE';
   paste your wss:// URL, save, push to Vercel. Done.

## Notes
- Free Render services sleep after ~15 min idle; the first connection of the
  day takes ~30-50s to wake (the game shows "WAKING SERVER UP…" meanwhile).
- Railway works the same way if you prefer it (start command: npm start).
