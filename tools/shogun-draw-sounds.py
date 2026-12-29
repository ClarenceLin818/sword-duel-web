"""The Shogun's red draw: the blade slides into its scabbard, clicks home, and the one cut when it is let go. Computed from nothing but noise.
Clarence's reference clips were only measured (how long, how loud when, how bright); no part of them is in here.
Second version, after his words of 29 Dec 2026: a smoother slide, a click like the one in his clip, one even slice without ringing. So no pure tones anywhere.

python tools/shogun-draw-sounds.py OUT_FOLDER   writes WAV files; the game has them as sounds/iai*.flac
"""
import sys

import numpy as np
from scipy.io import wavfile

R = 48000


def time(s):
    return np.arange(int(round(s * R))) / R


def noise(rng, n, points):
    """Noise of one colour. points: (Hz, dB), joined by straight lines over octaves."""
    f = np.maximum(np.fft.rfftfreq(n + 9600, 1 / R), 1)
    x, y = zip(*points)
    out = np.fft.irfft(np.fft.rfft(rng.normal(0, 1, n + 9600)) * 10 ** (np.interp(np.log2(f), np.log2(x), y) / 20), n + 9600)[4800:4800 + n]
    return out / out.std()


def even(x, ms):
    """Takes out how noise flutters by itself over this many milliseconds, so that it flows."""
    n = int(ms * R / 1000) | 1
    w = np.hanning(n + 2)[1:-1]
    return x / np.sqrt(np.convolve(np.pad(x ** 2, n, "reflect"), w / w.sum(), "same")[n:-n] + 1e-9)


def soft(u):
    return .5 - .5 * np.cos(np.pi * np.clip(u, 0, 1))


SILK = [(200, -60), (900, -26), (1800, -9), (3000, -1), (5500, 0), (8000, -3), (11000, -9), (15000, -22), (20000, -50)]


def slide(rng, d=.31):
    """Steel gliding along wood in one breath: comes up softly, stays even, and sinks away just before the click."""
    t = time(d)
    x = even(noise(rng, len(t), SILK), 14)
    for f, a in ((3150, .20), (3700, .16), (5050, .16)):  # the faint colour of the blade: narrow bands of noise, not tones
        x += a * even(noise(rng, len(t), [(f * .9, -60), (f * .985, 0), (f * 1.015, 0), (f * 1.1, -60)]), 60)
    return x * soft(t / .11) * (1 - .62 * soft((t - d + .05) / .05)) * np.clip((d - t) / .012, 0, 1)


def click(rng):
    """The collar of the blade seats: three dry snaps, 0, 11 and 51 ms, over in a tenth of a second. Even from 1 to 13 kHz, strongest from 6 to 10."""
    t = time(.2)
    x = np.zeros(len(t))
    hard = [(300, -45), (700, -19), (1200, -9), (2500, -4), (5000, -4), (6500, 0), (9500, 0), (13000, -5), (17000, -16), (21000, -40)]
    dull = [(300, -40), (700, -17), (1200, -8), (2300, -1), (4500, -4), (6500, 0), (9000, -3), (13000, -11), (17000, -24), (21000, -45)]
    for at, a, life, colour in ((0, 1., .0042, hard), (.011, .95, .0036, dull), (.021, .62, .0040, dull), (.051, .72, .0030, dull)):
        i = int(at * R)
        u = t[:len(t) - i]
        x[i:] += a * even(noise(rng, len(u), colour), 3) * np.exp(-u / life) * np.clip(u / .0003, 0, 1)
    x += .28 * noise(rng, len(t), dull) * np.exp(-t / .042) * np.clip(t / .002, 0, 1)  # the small parts settle
    return x * np.clip((.2 - t) / .05, 0, 1)


def cut(rng):
    """One clean slice: a single band of air that opens, stays even and closes. Nothing before it and nothing after it."""
    t = time(.30)
    low = noise(rng, len(t), [(150, -50), (500, -16), (1500, -4), (3000, 0), (5000, -3), (9000, -14), (16000, -40)])
    high = noise(rng, len(t), [(500, -50), (1800, -12), (3500, -2), (5500, 0), (9000, -2), (13000, -9), (18000, -30)])
    k = soft(t / .06) * (1 - .7 * soft((t - .15) / .13))  # it is brightest in the middle, and moves there and back without a step
    x = even(low * np.sqrt(1 - .8 * k) + high * np.sqrt(.8 * k), 7)
    return x * soft(t / .045) ** 1.3 * (1 - soft((t - .145) / .15)) ** 1.2


def loudest(x, ms=100):
    n = min(len(x), int(ms * R / 1000))
    return max(10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(x) - n + 1, 240))


if __name__ == "__main__":
    for name, make, level, ms, seed in (("iaislide1", slide, -29., 100, 11), ("iaiclick1", click, -16., 10, 12), ("iaicut1", cut, -15.5, 100, 13)):
        rng = np.random.default_rng(seed)
        x = make(rng)
        s = np.stack([x, x], 1)
        if name == "iaicut1":  # a little wide
            y = make(np.random.default_rng(seed + 90))
            s = np.stack([.92 * x + .39 * y, .92 * x - .39 * y], 1)
        s = s * 10 ** ((level - loudest(s.mean(1), ms)) / 20)
        p = np.abs(s).max()
        s = np.where(np.abs(s) > .6, np.sign(s) * (.6 + .35 * np.tanh((np.abs(s) - .6) / .35)), s)
        wavfile.write("%s/%s.wav" % (sys.argv[1], name), R, np.round(s * 32767).astype(np.int16))
        print(name, "%.2f s, peak %.2f" % (len(s) / R, p))
