#!/usr/bin/env python3
"""When does each word start in a voice clip?  Prints the moments where sound begins after a pause.

    python3 -I loudness.py <clip.mp3> [window_ms=50] [quiet=0.10] [min_gap_ms=90]

It decodes the clip with ffmpeg, measures loudness in short windows, and lists each start of sound
(a "burst") with its length. Counted words ("One. Two. Three.") and spelled letters show as separate
bursts. Words run together in one breath show as one burst: lower min_gap_ms (60) or raise quiet
(0.2) to split them, and LOOK at the printed bar chart. Times are seconds from the start of the clip,
which is the start of the step. The four languages' clips differ: run it on each.
"""
import subprocess, sys, struct, math

def main():
    if len(sys.argv) < 2:
        print(__doc__); return 1
    clip = sys.argv[1]
    window = int(sys.argv[2]) if len(sys.argv) > 2 else 50
    quiet = float(sys.argv[3]) if len(sys.argv) > 3 else 0.10
    min_gap = int(sys.argv[4]) if len(sys.argv) > 4 else 90
    rate = 16000
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', clip, '-ac', '1', '-ar', str(rate), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    n = len(raw) // 2
    samples = struct.unpack('<%dh' % n, raw[:n * 2])
    size = rate * window // 1000
    levels = []
    for i in range(0, n - size + 1, size):
        chunk = samples[i:i + size]
        levels.append(math.sqrt(sum(s * s for s in chunk) / size))
    if not levels:
        print('no sound decoded'); return 1
    top = sorted(levels)[int(len(levels) * 0.95)] or 1.0
    loud = [lv / top > quiet for lv in levels]
    gap_windows = max(1, min_gap // window)
    bursts, start, silent = [], None, 0
    for i, on in enumerate(loud):
        if on:
            if start is None:
                start = i
            silent = 0
        elif start is not None:
            silent += 1
            if silent >= gap_windows:
                bursts.append((start, i - silent + 1)); start = None; silent = 0
    if start is not None:
        bursts.append((start, len(loud)))
    print('%s: %.2f s long, %d burst(s) of sound' % (clip.split('/')[-1], n / rate, len(bursts)))
    for k, (a, b) in enumerate(bursts, 1):
        print('  %2d  starts %6.2f s   lasts %5.2f s' % (k, a * window / 1000, (b - a) * window / 1000))
    print('  chart, one mark per %d ms (# loud, . quiet), ten marks then a space:' % window)
    marks = ''.join('#' if on else '.' for on in loud)
    per_line = 1000 // window * 5
    for i in range(0, len(marks), per_line):
        row = marks[i:i + per_line]
        print('  %5.1f s  %s' % (i * window / 1000, ' '.join(row[j:j + 10] for j in range(0, len(row), 10))))
    return 0

if __name__ == '__main__':
    sys.exit(main())
