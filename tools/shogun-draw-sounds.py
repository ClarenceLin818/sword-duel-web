"""The Shogun's red draw: the blade clicks home in its scabbard, and rings out of it in one cut. All of it computed.
Clarence's reference clips were only measured (how long, how loud when, how bright); no part of them is in here.
Third version, after his words of 29 Dec 2026: no sheathing sound; the click had been too light, it needed what lies below 1500 Hz; the slash is a "shing", metal without a note of its own and with only a short tail.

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
    """The collar of the blade seats: a hard snap at 0 ms, its heaviest part at 9, a third at 20 and a last at 50; under them the weight of the scabbard and the hand, and the small parts settling for a fifth of a second."""
    t = time(.30)
    x = np.zeros(len(t))
    bright = [(120, -34), (300, -18), (600, -10), (1500, -5), (3000, -4), (6000, 0), (10000, 0), (13000, -3), (17000, -14), (21000, -40)]
    full = [(120, -22), (250, -10), (600, -7), (1300, -4), (2200, 0), (3500, -2), (6500, 0), (9000, -5), (13000, -13), (17000, -26), (21000, -45)]
    for at, a, life, colour in ((0, .85, .0050, bright), (.009, 1.15, .0062, full), (.020, .85, .0058, full), (.050, .80, .0045, full)):
        i = int(at * R)
        u = t[:len(t) - i]
        x[i:] += a * even(noise(rng, len(u), colour), 3) * np.exp(-u / life) * np.clip(u / .0003, 0, 1)
    body = [(172, 1., .016), (263, .8, .013), (391, .7, .010), (612, .6, .008), (977, .5, .006), (1490, .45, .005), (2230, .4, .005)]
    for at, a in ((.0, .5), (.009, 1.), (.050, .45)):
        i = int(at * R)
        x[i:] += .62 * a * struck(rng, len(t) - i, body) * np.clip(t[:len(t) - i] / .0005, 0, 1)
    small = [(200, -30), (700, -14), (1300, -6), (2300, 0), (3500, -2), (6500, -3), (9500, -8), (13000, -18), (18000, -40)]
    x += .15 * even(noise(rng, len(t), small), 8) * np.exp(-t / .085) * np.clip(t / .004, 0, 1)
    return x * np.clip((.3 - t) / .08, 0, 1)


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
