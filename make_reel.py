#!/usr/bin/env python3
"""Reels Factory: script JSON -> finished vertical Reel in one command.

Pipeline: TTS voiceover per scene -> ambient music bed (FFmpeg) ->
Faster-Whisper word timings -> Remotion render (animated scenes,
karaoke captions, progress bar, CTA pill on the last scene).

Usage:
  python make_reel.py examples/script.example.json --out output/my-reel.mp4

Voice options:
  --voice flite            offline, built into FFmpeg (default)
  --tts-cmd "cmd {text} {out}"   any TTS CLI that writes an audio file,
                                 e.g. Piper, edge-tts wrappers, etc.
Other options: --model tiny|small (whisper), --no-music
"""
import argparse
import json
import shlex
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FPS = 30
GAP = 0.35
TAIL = 0.8


def run(cmd, **kw):
    print("+", " ".join(str(c) for c in cmd[:6]), "..." if len(cmd) > 6 else "")
    subprocess.run(cmd, check=True, **kw)


def duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "csv=p=0", str(path)])
    return float(out.strip())


def synth_scene(text: str, out: Path, args) -> None:
    if args.tts_cmd:
        cmd = [part.replace("{text}", text).replace("{out}", str(out))
               for part in shlex.split(args.tts_cmd)]
        run(cmd)
    else:  # flite, offline via FFmpeg
        safe = text.replace("'", "\\'")
        run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi",
             "-i", f"flite=text='{safe}':voice=slt", str(out)])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--out", default="output/factory-reel.mp4")
    ap.add_argument("--model", default="tiny", help="faster-whisper model (tiny/small)")
    ap.add_argument("--voice", default="flite", choices=["flite"])
    ap.add_argument("--tts-cmd", default="", help='custom TTS command with {text} and {out}')
    ap.add_argument("--no-music", action="store_true")
    args = ap.parse_args()

    spec = json.loads(Path(args.script).read_text(encoding="utf-8"))
    scenes = spec["scenes"]
    work = ROOT / "work"
    work.mkdir(parents=True, exist_ok=True)
    (ROOT / "public").mkdir(exist_ok=True)

    clips, starts, cursor = [], [], 0.0
    for i, scene in enumerate(scenes):
        clip = work / f"scene-{i}.mp3"
        synth_scene(scene["narration"], clip, args)
        starts.append(cursor)
        cursor += duration(clip) + GAP
        clips.append(clip)
    total = cursor - GAP + TAIL
    print(f"Narration done, total reel ~{total:.1f}s")

    inputs, filters = [], []
    for i, clip in enumerate(clips):
        inputs += ["-i", str(clip)]
        delay = int(starts[i] * 1000)
        filters.append(f"[{i}]adelay={delay}|{delay}[a{i}]")
    mix = "".join(f"[a{i}]" for i in range(len(clips)))
    filters.append(f"{mix}amix=inputs={len(clips)}:normalize=0[narr]")
    narration = work / "narration.wav"
    run(["ffmpeg", "-y", "-v", "error", *inputs,
         "-filter_complex", ";".join(filters), "-map", "[narr]",
         "-t", str(total), str(narration)])

    final_audio = work / "final-audio.mp3"
    if args.no_music:
        run(["ffmpeg", "-y", "-v", "error", "-i", str(narration),
             "-codec:a", "libmp3lame", str(final_audio)])
    else:
        pad = ("aevalsrc='0.22*sin(2*PI*130.81*t)+0.18*sin(2*PI*164.81*t)"
               "+0.18*sin(2*PI*196*t)+0.14*sin(2*PI*261.63*t)':s=44100")
        run(["ffmpeg", "-y", "-v", "error", "-i", str(narration),
             "-f", "lavfi", "-i", pad,
             "-filter_complex",
             "[1]volume=0.16,tremolo=f=0.15:d=0.6,afade=t=in:d=1.5,"
             f"afade=t=out:st={max(0, total - 2):.2f}:d=2[pad];"
             "[0][pad]amix=inputs=2:normalize=0[out]",
             "-map", "[out]", "-t", str(total),
             "-codec:a", "libmp3lame", str(final_audio)])

    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("faster-whisper not installed: pip install -r requirements.txt")
    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    segments, _info = model.transcribe(
        str(narration), language=spec.get("language", "en"),
        word_timestamps=True, vad_filter=True)
    words = [{"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)}
             for seg in segments for w in (seg.words or []) if w.word.strip()]
    print(f"Whisper timed {len(words)} words")

    shutil.copy(final_audio, ROOT / "public" / "factory-narration.mp3")
    props = {
        "brand": spec.get("brand", ""), "kicker": spec.get("kicker", ""),
        "cta": spec.get("cta", ""), "phone": spec.get("phone", ""),
        "audioFile": "factory-narration.mp3",
        "totalFrames": int(total * FPS),
        "words": words,
        "scenes": [{
            "headline": s["headline"], "sub": s.get("sub", ""),
            "startFrame": int(starts[i] * FPS),
            "endFrame": int((starts[i + 1] if i + 1 < len(starts) else total) * FPS),
        } for i, s in enumerate(scenes)],
    }
    props_path = work / "props.json"
    props_path.write_text(json.dumps(props), encoding="utf-8")

    out = ROOT / args.out
    out.parent.mkdir(parents=True, exist_ok=True)
    run(["npx", "remotion", "render", "src/index.js", "FactoryReel",
         str(out), f"--props={props_path}", "--overwrite"], cwd=ROOT)
    print(f"\nDone: {out} ({duration(out):.1f}s)")


if __name__ == "__main__":
    main()
