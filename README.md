# SierraFX

*Sound design with Gemini.*

**Describe any sound. Hear it. Edit every layer.**

Gemini designs take A, listens to the rendered audio, then refines it into take B. Export either take as a playable JavaScript function or a WAV. Each new seed changes the strike, timing and texture. You can use the exported effect in a web game without sending another prompt.

[Open SierraFX](https://sierrafx.shmueloiterman153.chatgpt.site/) · [Watch the 81-second demo](https://youtu.be/0-rnf-jTUn0) · [Inspect the Gemini integration](api/gemini.mjs) · [Inspect the synthesizer](public/modules/engine.mjs)

**Start with the airlock.** Press **Play both**, then **View changes**. In take B, solo **Steel Rail Glide** and lower its level. The locking bolt still strikes at 1.35 seconds.

**Try a fresh Gemini request.** Enter “A heavy boot crunches into loose gravel, with a few pebbles scattering.” Choose **Generate & refine** with Neon. After B arrives, open **View changes** to compare the two calls. The saved examples play locally.

## What changed in V3

Solo creators, students and small teams can build custom foley without buying a sound library. Once you export an effect, your game can play new variations locally without an API call per step.

New sounds and the built-in examples use **V3**. To hear a direct comparison, select B on the airlock and open **Fine-tune → Engine**. Switch between **V3** and **Classic**. Each switch plays the same design and seed locally. **Classic** is the renderer used for the published video. **Open session** uses Classic for unversioned files, including the original demo exports. Sessions saved now remember the engine separately for each take. Water, wind and tone require V3.

- Impact timing follows the requested onset at neutral settings and seed 1. A short pressure pulse excites different resonances in wood, metal, stone, glass, ceramic and plastic. Higher texture on loose objects allows secondary bounces.
- Sliding, airflow and ordinary impacts use different excitation. Noise no longer defaults to a scrape or a motor. Resonant drops, gusts and clean electronic sweeps have dedicated controls. Try **Sound examples → Water · Basin drip**, **Wind · Window gust** or **Tone · Soft UI pop**.
- Speed changes on a recorded layer use windowed-sinc resampling. The room has a shorter decay for small spaces. Preview, WAV and standalone JavaScript share the selected renderer. A recording stays in WAV only.

## Try SierraFX locally

Use Node.js 22.9 or newer. This portable edition (v3.0.1) uses Node built-ins and browser APIs. There are no dependencies to install.

1. Run `npm start` from this directory. Open [the studio](http://127.0.0.1:8080).
2. Click **Play both** or press **A** and **B** to hear two Neon takes of a sci-fi airlock. Listen for the sliding door between the hiss and the bolt slam. Both takes render locally using the saved Gemini designs. No API key is needed for playback, editing or export.
3. Open **View changes** to read the notes for both takes. In **Display**, choose **Spectrogram** to see how frequencies change over time or turn on **Meters** for measurements.
4. Select B and expand **Fine-tune** to adjust **Hardness**, **Room size** and **Tightness**. Try **Play 5 variations**. In **Edit layers**, solo the sliding door, change its level and listen to the whole mix again.
5. Use **Export** to save the sound. To restore the original design, open `examples/airlock.sierrafx.json` in the studio.

### Generate a new sound

1. Copy `.env.example` to `.env`. Set `GEMINI_API_KEY` to a dedicated key from [Google AI Studio](https://aistudio.google.com/api-keys). Keep the key on the server and restart the studio.
2. The prompt starts empty. Describe a short sound or click the dice icon to open **Prompt ideas**. Choose the current sound’s prompt to reuse it, or try a preset. To clear the text, click **×** or press **Escape** in the prompt. **Undo** appears briefly so you can restore it.
3. Optionally attach or record audio. Check **Mix in this recording** to add it as a layer. Leave it unchecked to use it only as a guide.
4. Choose **Generate & refine**. Neon handles both passes by default. API charges may apply. You can play A while Gemini listens and prepares B. Click the waveform to seek. Space toggles playback outside an input or button.
5. For another revision, select a take, expand **Fine-tune**, describe the change and choose **Refine selection**.
6. Save a `.sierrafx.json` session before refreshing to keep synthesized takes and settings. Reference audio is excluded. A mix that includes recorded audio exports as WAV only.

## Reproduce the 81-second demo

The video was recorded with the Classic renderer. For an exact match, load the original sessions below. The saved Neon designs in the live studio now render through V3. The two sets of model responses and the video are unchanged. Saved examples work without API access. To verify the live integration, follow **Generate a new sound** above with your own prompt.

| Video | How to reproduce the sound |
| --- | --- |
| 0:00–0:44 | Open `examples/airlock.sierrafx.json`. Select **Play both**. **View changes** shows the Gemini Neon designs, the added Steel Rail Glide and Hollow Corridor Body, and both call durations. |
| 0:44–0:53 | With B selected, open **Edit layers**. Expand **Steel Rail Glide**, press **Solo**, then change **Level** from 0.34 to 0.08. Press **Apply changes** and play B. To hear this exact edit directly, load `examples/airlock-quiet-rail.sierrafx.json`. |
| 0:53–1:17 | The video condenses a fresh 13.1 s + 19.3 s Gemini Neon run. Open `examples/footsteps/gravel.sierrafx.json` and export B as standalone JavaScript. The resulting function is included as `examples/footsteps/gravel.js`. |
| 1:17–1:21 | The final airlock uses the original B, with the rail at 0.34. |

Open [the offline footstep replay](examples/footsteps/index.html) from an extracted copy with `gravel.js` beside it. Play the fixed seed, then play the variations. Four identical steps use seed 1. Five more use seeds 1 to 5. Both sequences have 650 ms between steps. The code runs locally using Web Audio. The tests compare the five source WAVs by hash before the demo's final audio mix.

The video combines studio captures, captions and original animations of the airlock and footsteps. After the bolt closes, the waveform breaks out the hiss, slide and slam. At 0:40 you can compare both complete takes. The studio, synthesis, audio feedback, editor, exports, and replay are working software. I recorded the English narration. Codex helped edit the takes, reduce noise, adjust pitch and equalize the voice track. The A/B comparison uses the original SierraFX renders. No third-party music or sound library is included.

## Hear another exported effect in action

Click the info icon for **How it works** and choose **Vault demo** or open `public/vault/try.html` directly in a browser and press **Engage latch** several times. Each strike comes from the same exported function with a different seed. The example finds the impact in the audio buffer and times the bolt to it. It works offline. Keep `vault.js` and `mechanism.js` beside the HTML file.

### Opening earlier sessions

The studio also reads `.foley.json` archives. The legacy vault and airlock examples and the blind listening sessions each contain three takes. A keeps the first take. B shows the final mix unless the intermediate pass was selected when saved. Use **View changes** to switch revisions. Re-exporting an archive preserves all three takes.

## Carbon vs. Neon listening archive

Open [the blind listening test](http://127.0.0.1:8080/listen.html). Compare two versions of a mug, a gravel step and an airlock, then vote to reveal each model. All six sessions are included. No key or billing is needed for playback. Save a session and open it in the studio to compare the original first take with the finished mix.

The test preserves six historical three-pass sessions. It uses their final C takes and randomizes the order independently for each brief. It matches the RMS levels for playback only. The session downloads retain the original levels. The underlying data in `public/modules/trials.mjs` contains the three briefs and returned designs, including the provider model IDs, timings and token counts. There was one generation per model per brief and no fallback. None of the comparisons uses human panel data.

The opening Airlock example uses the first two Neon passes from this archive. Each model received the same prompt for a given brief. The second and third requests included that model’s own rendered WAV, design and measurements. All six sessions used seed 1, 44.1 kHz and neutral macros. Elapsed time sums each session’s three browser requests. Cost estimates use Google's published standard token prices at the time of the test. Carbon used $4 per million input tokens and $20 per million output tokens. Neon used $3 and $15. Output includes thinking tokens. These figures exclude taxes and promotional credits.

## Explore the sound engine

Open **Sound examples** for three saved Neon sessions and eleven original sounds that run locally. Preview **Cup and spoon**, then load it into A. In **Edit layers**, solo the rim, switch Ceramic to Plastic, and listen again. Preview the whole mix before applying. Loading an example replaces the current session, so export any work you want to keep first. The examples use no Gemini quota. **Refine selection** sends the chosen take to Gemini for one new revision.

The engine models six solid materials. Texture increases the chance and energy of secondary contacts. For noise sources, choose a motion to change how the material is excited. Cloth rustles in folds. Gravel scatters small impacts. Scrape alternates between sticking and slipping. Air adds turbulent swells. Motor models a moving shaft and brush noise. The room combines six early reflections with an eight-channel feedback network. A high-frequency limiter softens sustained hiss.

## What the two passes do

| Take | Input to Gemini | Result |
| --- | --- | --- |
| A · First pass | A brief and optional short audio reference | An editable design with timed sources |
| B · Refined mix | A’s rendered mono WAV, measurements, settings and any feedback | A revised sound with texture, timing, levels and room balance addressed together |

The server validates model output as data. It never executes generated source code. The browser synthesizes each take at 44.1 kHz using inharmonic material resonances, pressure and friction noise, frequency modulation, soft saturation and a feedback delay network. Audio is quantized to mono 16-bit PCM for WAV download and listening requests. The spectrogram is computed locally. Gemini receives the waveform as audio and selected numerical measurements.

If the revision fails, A remains available. **Refine selection** uses the selected version as the next A and requests only a new B. **Generate & refine** starts a new session.

**Model selection**

Neon handles both passes by default. Select Carbon to use it for both passes. Each gets medium thinking, the same 6,144-token combined output cap per pass and an 80-second timeout per pass. A failed pass keeps the last usable take. **View changes** lists the elapsed time and usage counts for completed live passes. No generation runs on page load.

Auto uses Gemini 3.1 Flash-Lite for A and Gemini Helium for B. A busy, unavailable or invalid Helium response can fall back to Flash-Lite. Auto and Flash-Lite only can each make one same-model correction request per rejected Flash-Lite design. The studio labels these passes as retried. Individual model modes keep the selected model fixed. Inspect **View changes** for the models used in a live session. The status indicator checks server configuration only. Provider quotas and availability can change.

For controlled testing, the portable server also accepts an optional `GEMINI_MODEL` environment variable. It overrides the browser selector for all passes. For example, `gemini-4-carbon` requires separate paid API access. The app never activates billing. Leave this variable unset to use the studio selector. For an account without billing, select Auto, Helium or Flash-Lite before generating.

## Use the export

The standalone JavaScript contains the renderer, one patch and its controls. Add the downloaded file with an ordinary script tag. Here is the minimal integration for a page with a button.

```html
<button id="latch">Lock</button>
<script src="./vault.js"></script>
<script>
  let context, seed = 1;
  document.querySelector('#latch').onclick = async () => {
    context ??= new AudioContext();
    await context.resume();
    playFoley(context, seed++);
  };
</script>
```

A fixed seed reproduces one strike. The standalone function returns a started AudioBufferSourceNode. Its first invocation should be in response to a user gesture. The WAV export under **Five variations** has 150 milliseconds between new strikes.

## Verify it

Run `npm test` from the root. No key or live provider call is required. Tests cover the DSP, recording preparation, PCM encoding, audio transport, API schemas, fallbacks, server requests, spectrum display and actual exported examples. Tests simulate the upstream model and Web Audio device. They also verify that the vault WAV matches the saved patch byte for byte and compare six vault seeds with the standalone function.

To verify the live integration independently, use a fresh brief in the studio, open the browser Network panel and filter for `/api/sound`. A new sound normally uses two POST requests. The first sends the brief. The second sends A’s base64-encoded WAV, patch and measured statistics together with the brief. **Refine selection** uses just the second request. The server sends them to Google's generateContent endpoint with a server-held key. Check the model identifiers returned with each result. The opening Airlock example, replay, macro edits and local exports make no generation calls.

## Project map

| File | Responsibility |
| --- | --- |
| `public/modules/engine.mjs` | Per-take renderer selection, WAV and self-contained JS export |
| `public/modules/v3.mjs` | V3 seeded voices, recording playback, room acoustics and output stage |
| `public/modules/classic.mjs` | Original engine for earlier sessions and video reproduction |
| `public/modules/textures.mjs` | Three V3 sound studies for water, wind and UI effects |
| `public/modules/palette.mjs` | Allowed material and motion pairings for the editor and model |
| `public/modules/examples.mjs` | Eight original sound designs for local auditioning |
| `public/modules/scope.mjs` | Waveform, spectrum and acoustic measurements |
| `public/modules/studio.mjs` | Session, listening sequence, controls, comparisons and exports |
| `public/modules/trials.mjs` | Recorded Neon and Carbon designs and model receipts |
| `public/modules/sessions.mjs` | Save, restore and compare session revisions |
| `public/modules/transport.mjs` | Shared Web Audio output, resume, playback and cancellation |
| `public/modules/recording.mjs` | Silence trimming, normalization, fades and exact PCM transfer |
| `api/gemini.mjs` | System instructions, structured response schemas and mix constraints |
| `api/handler.mjs` | Request validation, model choice, fallback and local request limit |
| `server.mjs` | Portable Node HTTP host for this source distribution |

## Limits and privacy

- Short, original nonmusical effects only. A synthesized mechanism can still sound stylized. Compare takes by ear.
- Files up to 8 MB are decoded by the browser. It uses the first five seconds. The microphone requires permission and a secure origin or localhost. The default guide mode sends audio to Gemini without embedding the recording. The optional hybrid mode trims quiet edges and normalizes the recording before sending it. Playback speed, cutoff and level remain editable. The maximum sound length is five seconds.
- Use material you have permission to process and share. Avoid sensitive content. Prompts, attached references and rendered listening clips go to Google when generating. The app stores no audio database. Google may use free-tier inputs and outputs for product improvement. See [Google’s Gemini API terms](https://ai.google.dev/gemini-api/terms).
- The server defaults to loopback. Set HOST and PORT for your own infrastructure. Deploy behind HTTPS with an appropriate request limit and quota monitoring. The built-in 12-request-per-minute guard is in memory, per running instance. The portable host keys it by socket address, so clients behind a shared proxy may share the allowance. Keep the environment file and API key out of source control.

## Build notes

SierraFX was built for the Gemini New Year hackathon. The hosted version uses the standard ChatGPT Sites Vinext and Worker shell. This portable edition replaces that shell with the included Node server and static page. The sound engine, client modules and Gemini handler are shared. The browser uses system fonts and original vector controls. No sample library, pre-existing project, downloaded sound effect or hosted model output is required for local playback.

OpenAI Codex assisted with implementation, tests and packaging. Gemini Neon provided concept critique and iteration advice. The opening Airlock example uses Gemini Neon. The separate vault example preserves an older Flash-Lite first take and two Gemini Helium listening passes.


### Resources and attribution

- Gemini API and AI Studio use [Google’s Gemini API terms](https://ai.google.dev/gemini-api/terms). Codex and ChatGPT Sites were used under the applicable [OpenAI terms](https://openai.com/policies/terms-of-use/).
- The hosted app uses the ChatGPT Sites Vinext and Worker starter, including React and Vinext (MIT). The portable version here uses Node.js (MIT with bundled notices) and built-in browser APIs. It requires no npm packages.
- The creator recorded the narration. Demo production used Python (PSF), NumPy and SciPy (BSD), @napi-rs/canvas (MIT) and FFmpeg (GPL-2.0-or-later build). Inter and DM Mono use the SIL Open Font License 1.1. No fonts or production tools are bundled here.
