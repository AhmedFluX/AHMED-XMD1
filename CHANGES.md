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

## Update 3
- Speed: signal keys memory cache se, database mein batches; group info cache; lock batched
- Ek footer har message par; boxes aur small caps hata diye; naya simple menu
- audix (aliases: play alexa song mp3 music ...) aur video (vid mp4 ytv ...) ek plugin: media-dl.js
- Duplicate commands hata diye (AHMED wale), Levanter wale rakhe
- apicheck (owner): dead websites wale plugins batata hai

## Update 4 (final)
- Royal diamond design
- Connect hote hi jawab: history sync band, keys ek saath load, buffered messages foran release
- gcss: ab group STATUS lagata hai (text/photo/video/audio). "gcss this" = sirf yahi group
- pair: pehle apna server, phir baqi servers; asli wajah batata hai
- video/audix: YouTube block par doosre players + backup APIs. Pakka hal: cookies.txt ko reply karke .ytcookies
- External plugins: local require aur Baileys functions theek
