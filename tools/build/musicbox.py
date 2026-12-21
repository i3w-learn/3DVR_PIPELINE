"""
A music box playing "Twinkle Twinkle Little Star", made from scratch.

The tune is a folk melody (18th century, "Ah! vous dirai-je, maman") and free
for anyone to use. Nothing is downloaded: every note is a small bell tone
built here from sine waves that ring and fade, like the comb of a real music
box. Under the lullaby voice it is quiet and slow; the lesson file sets how
loud (`music.volume`).

    .tts/venv/bin/python tools/build/musicbox.py app/assets/music/twinkle-musicbox.mp3
"""

import subprocess
import sys
import tempfile

import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve

RATE = 44100
BEAT = 0.75  # seconds a note: slow, a lullaby (80 beats a minute)

# The tune, a note a beat; "-" holds the note before it for one more beat.
TUNE = """
C5 C5 G5 G5 A5 A5 G5 -
F5 F5 E5 E5 D5 D5 C5 -
G5 G5 F5 F5 E5 E5 D5 -
G5 G5 F5 F5 E5 E5 D5 -
C5 C5 G5 G5 A5 A5 G5 -
F5 F5 E5 E5 D5 D5 C5 -
""".split()

# A soft low note under the start of each bar, so it sounds full, not thin.
BASS = "C4 F4 G4 C4 G4 C4 G4 G4 C4 F4 G4 C4".split()  # one a half bar

NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def freq(name):
    semitone = NAMES[name[0]] + 12 * (int(name[1]) + 1)
    return 440.0 * 2 ** ((semitone - 69) / 12)


def bell(f, seconds, loud=1.0):
    """One plucked tooth of a music box: a bright strike that rings away."""
    t = np.arange(int(seconds * RATE)) / RATE
    # A music box tooth rings with a few slightly stretched overtones.
    parts = [(1.0, 1.0, 2.2), (2.0, 0.35, 4.0), (3.01, 0.12, 6.5), (4.2, 0.06, 9.0)]
    tone = sum(a * np.exp(-d * t) * np.sin(2 * np.pi * f * m * t) for m, a, d in parts)
    attack = np.minimum(t / 0.004, 1.0)  # a soft start, no click
    return loud * attack * tone


def main():
    out = sys.argv[1]
    total = (len(TUNE) + 4) * BEAT  # a short rest at the end before it loops
    mix = np.zeros(int(total * RATE) + RATE * 3)

    for i, note in enumerate(TUNE):
        if note == "-":
            continue
        start = int(i * BEAT * RATE)
        tone = bell(freq(note), 2.5, 0.5)
        mix[start:start + len(tone)] += tone

    for i, note in enumerate(BASS):
        start = int(i * 4 * BEAT * RATE)
        tone = bell(freq(note), 3.0, 0.22)
        mix[start:start + len(tone)] += tone

    # A small room: a fading tail of noise, convolved, gives a soft echo.
    rng = np.random.default_rng(7)
    tail = rng.standard_normal(int(1.4 * RATE)) * np.exp(-np.arange(int(1.4 * RATE)) / (0.35 * RATE))
    wet = fftconvolve(mix, tail)[: len(mix)]
    mix = mix + 0.25 * wet / np.max(np.abs(wet)) * np.max(np.abs(mix))

    # Fold the ringing tail back onto the start so the loop has no gap.
    end = int(total * RATE)
    mix[: len(mix) - end] += mix[end:]
    mix = mix[:end]

    mix = 0.8 * mix / np.max(np.abs(mix))
    with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
        wavfile.write(wav.name, RATE, (mix * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav.name, "-ac", "1", "-b:a", "96k", out], check=True)
    print(f"{out}: {total:.1f} s")


if __name__ == "__main__":
    main()
