"""NOT USED ANY MORE: the song is now made by tools/build/twinkle-song.js. Kept for the record.

Put a REAL sung "Twinkle Twinkle Little Star" into the lesson's voice clips.

The singing is a real recording, not a computer voice:
    The Green Orbs — "Twinkle Twinkle Little Star (vocal)", from the YouTube
    Audio Library, free to use with credit (see raw/music/twinkle-song.meta.json).

    .tts/venv/bin/python tools/build/twinkleclips.py <song.mp3> <spoken-dir>

<song.mp3>   the recording, whole (raw/music/twinkle-song.mp3).
<spoken-dir> short spoken lines, one wav each, named <lang>-s0N.wav:
             the meaning of each line in Hindi, Marathi and Odia, and
             "Now let's say it all together!" in all four (s07).

What each step's clip becomes, in every language:
    s02..s05   the line, sung          (+ its meaning, spoken, where there is one)
    s06        lines 1 and 2, sung     (+ their meaning, spoken)
    s07        "all together!" spoken, then the song to its own end:
               lines 1 2 3 4 1 2, sung without a break (from SONG_AT seconds in)
    s01, s08   left as they are (the greeting and the goodbye, spoken)

The song is English in all four languages, as the rhyme is. Each cut is made
between two sung lines and faded in and out, so no clip starts or stops in the
middle of a word.

It also writes tools/build/twinkle-times.json: for each step, the second each
sung word begins and ends in the clip — the star opens its mouth by it.

Afterwards run `npm run content:timing` and `npm run content:library`.
"""

import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
LESSON = "eng-nur-rhyme-twinkle"
FS = 44100

# Where each piece is in the recording, in seconds: (cut in, cut out, fade out).
# A sung line is 6.0 s long; the cuts sit in the breath between two lines.
CUTS = {
    "s02": (11.40, 17.72, 0.30),    # Twinkle, twinkle, little star
    "s03": (17.52, 23.66, 0.30),    # How I wonder what you are
    "s04": (23.36, 29.72, 0.30),    # Up above the world so high
    "s05": (29.52, 35.80, 0.35),    # Like a diamond in the sky
    "s06": (35.60, 48.40, 0.60),    # lines 1 and 2 again
    "s07": (91.30, 137.60, 0.50),   # the last verse to the end of the song: lines 1 2 3 4 1 2
}
FADE_IN = 0.12
SONG_GAIN = 0.62         # the song is mixed louder than the narrator speaks: bring it down beside her
SPOKEN_PEAK = 0.36       # as loud as the lesson's other spoken clips
SPOKEN_TEMPO = 0.8       # the spoken lines a little slower than Parler says them, like the greeting
GAP = 0.5                # seconds between the song and the spoken line
SONG_AT = 4.0            # s07: the song starts this long into the clip in every language, so the star sings in time


def read(path):
    x, fs = sf.read(path)
    if x.ndim > 1:
        x = x.mean(axis=1)
    assert fs == FS, f"{path}: {fs} Hz"
    return x


def decode(path, filters=None):
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "x.wav")
        cmd = ["ffmpeg", "-loglevel", "error", "-y", "-i", path]
        if filters:
            cmd += ["-af", filters]
        subprocess.run(cmd + ["-ar", str(FS), "-ac", "1", out], check=True)
        return read(out)


def spoken(path):
    """A spoken line: silence trimmed, slowed a little, a soft room, as loud as the other spoken clips."""
    trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse"
    x = decode(path, f"{trim},{trim},atempo={SPOKEN_TEMPO},aecho=0.8:0.6:70|140:0.18|0.08,lowpass=f=7000")
    return SPOKEN_PEAK * x / np.max(np.abs(x))


def piece(song, start, end, fade_out):
    x = SONG_GAIN * song[int(start * FS):int(end * FS)].copy()
    a, b = int(FADE_IN * FS), int(fade_out * FS)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b)
    return x


def word_times(song_path):
    """Where each sung word is in the recording, from the speech recogniser."""
    cache = song_path + ".words.json"
    if os.path.exists(cache):
        return json.load(open(cache))
    import mlx_whisper
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "s.wav")
        sf.write(wav, decode(song_path), FS)
        r = mlx_whisper.transcribe(wav, path_or_hf_repo="mlx-community/whisper-large-v3-turbo",
                                   language="en", word_timestamps=True)
    words = [[w["word"].strip(), float(w["start"]), float(w["end"])] for s in r["segments"] for w in s["words"]]
    json.dump(words, open(cache, "w"))
    return words


def main():
    song_path, spoken_dir = sys.argv[1], sys.argv[2]
    song = decode(song_path)
    words = word_times(song_path)
    gap = np.zeros(int(GAP * FS))
    times = {}
    for lang in ("en", "hi", "mr", "or"):
        made = []
        for step, (start, end, fade_out) in CUTS.items():
            sung = piece(song, start, end, fade_out)
            line = os.path.join(spoken_dir, f"{lang}-{step}.wav")
            says = spoken(line) if os.path.exists(line) else None
            if step == "s07":
                if says is None:
                    raise SystemExit(f"{line} is missing: s07 needs its spoken 'all together' line")
                if len(says) > (SONG_AT - 0.2) * FS:
                    raise SystemExit(f"{line}: {len(says) / FS:.1f} s is too long to end before the song at {SONG_AT} s")
                parts, song_at = [says, np.zeros(int(SONG_AT * FS) - len(says)), sung], SONG_AT
            else:
                parts, song_at = ([sung] if says is None else [sung, gap, says]), 0.0
            clip = np.concatenate(parts)
            target = os.path.join(ROOT, "app/assets/audio", lang, f"{LESSON}-{step}.mp3")
            with tempfile.TemporaryDirectory() as tmp:
                wav = os.path.join(tmp, "c.wav")
                sf.write(wav, clip, FS)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav,
                                "-ac", "1", "-ar", "44100", "-b:a", "96k", target], check=True)
            made.append(f"{step} {len(clip) / FS:.1f}s")
            # A word the recogniser gave no length to (it does that at the very end of a song) is not a sung word.
            times[step] = {
                "songEnds": round(song_at + (end - start), 2),
                "words": [[w, round(song_at + a - start, 2), round(song_at + b - start, 2)]
                          for w, a, b in words if start <= a and b <= end and b - a > 0.15],
            }
        print(lang + ":", ", ".join(made))
    out = os.path.join(ROOT, "tools/build/twinkle-times.json")
    with open(out, "w") as f:
        f.write("{\n" + ",\n".join(f'  "{k}": {json.dumps(v)}' for k, v in times.items()) + "\n}\n")
    print("word times ->", os.path.relpath(out, ROOT))


if __name__ == "__main__":
    main()
