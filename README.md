# Writing Frame Maker

Open [Writing Frame Maker](http://127.0.0.1:4173) while the local server is running. On Windows, double-click **Start Writing Frame Maker.cmd** to restart it after a reboot. The launcher installs dependencies and builds the site on first use if needed. For development, use Node.js 22.12 or later and run `npm ci`, `npm run build` and `npm start` from this directory. The local server binds to loopback and defaults to port 4173.

## Using the app

1. **Choose the language you teach.** Select Spanish, French, German, Italian, Portuguese, or **Other…** and enter a language name and BCP-47 code. Load a Spanish, French or German sample, or paste target-language and English pairs separated by `=`, a tab, a comma, a spaced dash, or alternating lines. Use `=` or quoted CSV fields for phrases that contain commas.
2. **Build and edit the frame.** Columns show a target-language title above an English grammar label. Edit the title or change the column’s grammar role. Drag a card by its grip or click the grip and choose a destination with the keyboard. Each row is an independent sentence track. The local organiser uses phrase rules and the English translations, so review the column order and split incompatible chunks into tracks.
3. **Add key words.** Open **Key words** in a column and track to search your list, browse curated Spanish, French or German suggestions, or add your own pair. Your words are saved by language. If Gemini is configured, **Suggest more** uses the grammar role and existing chunks as context.
4. **Add pictures.** **Find pictures for all cards** fills empty picture slots and reports any cards without a match. Each picture has controls to try the next result, search by English keyword across sources, or upload a local image. Filter for clipart or photos in the picture panel. The app searches ARASAAC, Pixabay vectors, Wikimedia Commons, Openverse, Pixabay illustrations and Pexels in that order. Uploads are resized to 600 px and stored with the frame in this browser. The **Credits** panel links to the picture sources.
5. **Export PowerPoint.** Choose **Without images** for the original frames, translation, listening, reading and writing lesson. Choose **With images** to add pictures, choose a label language, and select picture activities. Recall exercises keep answers on the adjacent answer page. **Picture sentence** needs a labelled picture in each occupied column of one track. Export a 16:9 deck or an A4 portrait worksheet. Preview individual pages and use **Reshuffle** for a new sentence selection. Listening scripts appear in the speaker notes. Picture exports include credits and report pictures that could not be embedded.
6. **Present with sound.** Choose a voice and speed, optionally enable English playback, and use masks or hide individual columns. Click chunks or read a whole column. **Build a sentence** keeps selections on one track. **Listen and point** and **Dictation** hide the answer until you choose **Reveal**. Use Space to play or pause when the presentation has focus, R for a random sentence and Esc to close. Playback needs an installed voice for the language.

The frame, vocabulary input and sound preferences are saved on this device. Older Spanish frames and their ARASAAC images are migrated when opened.

## Optional provider keys

Copy `.env.example` to `.env`, enter the keys you want, and restart the local server.

| Setting | Enables |
| --- | --- |
| `GEMINI_API_KEY` | Vocabulary organisation and additional key word suggestions |
| `GEMINI_MODEL` | Optional structured-output Gemini model override |
| `PIXABAY_KEY` | Pixabay vectors and illustrations |
| `PEXELS_KEY` | Pexels photos |

The local organiser, built-in key words and exports work without keys. ARASAAC, Wikimedia Commons and Openverse use public internet endpoints. The server keeps credentials out of the browser. Pictograms by Sergio Palao · ARASAAC · Government of Aragón · CC BY-NC-SA.

## Verification

Run `npm test` for the language, image search, export and server checks. Run `npm run build` to refresh `dist/`, then `npm start` to serve it.
