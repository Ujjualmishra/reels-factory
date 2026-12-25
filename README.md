# Reels Factory 🎬

**Script JSON in → finished vertical Reel out, in one command.**

Reels Factory turns a short script into a ready-to-post 1080×1920 Reel:
AI voiceover, a soft ambient music bed, word-by-word karaoke captions that
highlight in sync with the narration, animated gradient scenes with eased
headlines, a progress bar, and a call-to-action pill on the final scene.
No timeline editor, no manual captioning.

![Preview](examples/preview.jpg)

## How it works

```
script.json
   │
   ├─ TTS voiceover per scene        (FFmpeg flite offline, or your own TTS CLI)
   ├─ Ambient music bed              (FFmpeg-generated pad, mixed under narration)
   ├─ Word timings                   (Faster-Whisper)
   └─ Animated render                (Remotion + GSAP)
        │
        ▼
   output/my-reel.mp4   (1080×1920, H.264 + AAC)
```

## Quick start

Requirements: Python 3.10+, Node 18+, FFmpeg (with `flite` for the offline voice).

```sh
git clone <this-repo>
cd reels-factory
npm install
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt

.venv/bin/python make_reel.py examples/script.example.json --out output/my-reel.mp4
```

## Writing a script

```json
{
  "brand": "Your Brand",
  "kicker": "Travel",
  "language": "en",
  "cta": "Book on WhatsApp",
  "phone": "+91 00000 00000",
  "scenes": [
    {
      "headline": "Winter in the Mountains",
      "sub": "Snow, silence and morning light",
      "narration": "Winter in the mountains is calling."
    }
  ]
}
```

Each scene becomes one animated card; the scene stays on screen exactly as
long as its narration line. The last scene shows the `cta` + `phone` pill.

## Options

| Flag | Meaning |
|---|---|
| `--out PATH` | Output MP4 (default `output/factory-reel.mp4`) |
| `--model tiny\|small` | Faster-Whisper model; `small` = better caption accuracy |
| `--no-music` | Skip the ambient music bed |
| `--tts-cmd "cmd {text} {out}"` | Use any TTS CLI (Piper, edge-tts, cloud TTS…) instead of flite |

Example with a nicer voice via [Piper](https://github.com/rhasspy/piper):

```sh
.venv/bin/python make_reel.py examples/script.example.json \
  --tts-cmd "sh -c 'echo {text} | piper --model en_US-lessac-medium --output_file {out}'"
```

## Roadmap

- [ ] Photo / video backgrounds per scene
- [ ] Hindi and multilingual narration presets
- [ ] Real music track input with auto-ducking
- [ ] Batch mode: a folder of scripts → a folder of Reels
- [ ] Caption style presets

## Contributing

Issues and pull requests are welcome. If you make a Reel with it, share it in
the issues — seeing real output helps prioritise the roadmap.

## License

MIT — see [LICENSE](LICENSE).
