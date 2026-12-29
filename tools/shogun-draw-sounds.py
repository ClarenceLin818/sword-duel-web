"""The Shogun's red draw: the blade clicks home in its scabbard, and rings out of it in one cut. All of it computed.
Clarence's reference clips were only measured (how long, how loud when, how bright); no part of them is in here.
Third version, after his words of 29 Dec 2026: no sheathing sound; the click had been too light, it needed what lies below 1500 Hz, and it is one solid knock, not the three snaps of the clip; the slash is a "shing", metal without a note of its own and with only a short tail.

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


def struck(rng, n, modes):
    """A few heavily damped knocks of a solid body. modes: (Hz, strength, life in seconds). So short that none is heard as a note."""
    t = np.arange(n) / R
    return sum(a * np.exp(-t / life) * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f, a, life in modes)


def click(rng):
    """The blade is home: one solid knock. Bright edge, body and weight all begin in the same instant and die away together, with nothing struck after it."""
    t = time(.22)
    edge = [(120, -30), (300, -16), (700, -9), (1500, -4), (3000, -2), (6500, 0), (9500, -1), (13000, -6), (17000, -18), (21000, -40)]
    wood = [(120, -20), (250, -8), (600, -5), (1300, -2), (2200, 0), (3500, -2), (6000, -6), (10000, -16), (18000, -45)]
    body = [(172, 1., .020), (263, .8, .017), (391, .7, .014), (612, .6, .011), (977, .5, .009), (1490, .45, .007), (2230, .4, .006)]
    x = 1.15 * even(noise(rng, len(t), edge), 2) * np.exp(-t / .0065)
    x += .55 * even(noise(rng, len(t), wood), 4) * np.exp(-t / .017)
    x += .75 * struck(rng, len(t), body)
    return x * np.clip(t / .0004, 0, 1) * np.clip((.22 - t) / .08, 0, 1)


def steel(rng, n, low=2050, high=14500, many=74):
    """How a long blade answers: many partials with no common note, crowded enough to be heard as metal and not as a pitch. The high ones die first."""
    t = np.arange(n) / R
    out = np.zeros(n)
    for f in low * (high / low) ** ((np.arange(many) + rng.uniform(-.42, .42, many)) / many):
        life = .15 * (3500 / f) ** .55 * rng.uniform(.6, 1.35)
        a = 10 ** (np.interp(np.log2(f), np.log2([2000, 3500, 6000, 9500, 14500]), [-9, -2, 0, -1, -9]) / 20) * rng.uniform(.5, 1.2)
        out += a * np.exp(-t / life) * np.sin(2 * np.pi * f * t + rng.uniform(0, 6))
    return out


def cut(rng):
    """Shing: the edge comes out along steel, bright and full for a quarter of a second, and leaves a short shimmer behind."""
    t = time(.78)
    n = len(t)
    push = soft(t / .075) ** 1.6 * (1 - soft((t - .17) / .15))
    rub = noise(rng, n, [(500, -40), (1800, -8), (4000, 0), (9000, 0), (14000, -8), (20000, -30)]) * push
    metal = np.fft.irfft(np.fft.rfft(rub, 2 * n) * np.fft.rfft(steel(rng, n), 2 * n))[:n]
    metal /= np.sqrt((metal[:int(.3 * R)] ** 2).mean())
    low = noise(rng, n, [(200, -50), (700, -12), (1500, -2), (3000, 0), (5000, -3), (9000, -14), (16000, -40)])
    high = noise(rng, n, [(500, -50), (2500, -10), (5000, -1), (8000, 0), (12000, -2), (16000, -14), (20000, -35)])
    k = soft(t / .16)  # it opens upward, dull to bright
    air = even(low * np.sqrt(1 - .85 * k) + high * np.sqrt(.85 * k), 7) * push
    x = .85 * metal + .62 * air
    return x * (1 - soft((t - .38) / .40)) ** 1.1


def loudest(x, ms=100):
    n = min(len(x), int(ms * R / 1000))
    return max(10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(x) - n + 1, 240))


if __name__ == "__main__":
    for name, make, level, ms, seed in (("iaiclick1", click, -12.5, 10, 12), ("iaicut1", cut, -15.5, 100, 13)):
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
