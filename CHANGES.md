# AHMED-MD update

## Restart / disconnect fix
- Poori WhatsApp session (creds + saari keys) ab MongoDB mein save hoti hai (lib/mongoAuth.js)
- 408 aur baqi disconnects par auto reconnect; logout (401/403) par session delete
- Heroku SIGTERM par session save hoti hai
- MongoDB fail ho to retry; ek number ke do sockets nahi bante

## Zaroori
- MONGODB_URL env variable LAZMI set karein (mongodb+srv://...)
- Node 22
- Plugins: PLUGINS repo ke `plugins/` folder mein (ya bot ke `plugins/` mein) daalein

## Optional env variables
YTDLP_COOKIES (cookies.txt ka base64), MAX_DOWNLOAD_MB (default 100), TZ (default Asia/Karachi),
OPENAI_API_KEY, GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY, RMBG_KEY,
HEROKU_API_KEY + HEROKU_APP_NAME (.restart .shutdown .dyno)

## Kaam nahi karte
Google commands (gauth, backup, gupload, reminder, task), ytlogin, bing, dale, update,
AI photo effects (sirf sketch, pencil, color, dark, enhance, cartoon chalte hain)

## Update 2
- PREFIX=null ab "no prefix" hai (pehle bot jawab dena band kar deta tha)
- External (require wale) plugins chalte hain: lib/external.js
- on: text/image/video/audio/sticker handlers add
- audix/play yt-dlp par; YouTube block ho to SoundCloud se try
- Fun, 18+ aur SMS bomber commands hata diye; toote hue plugins (dla, tenor, libro, Al, birthday) nikal diye
- PLUGINS repo ka poora `plugins/` folder naye pack se replace karein
