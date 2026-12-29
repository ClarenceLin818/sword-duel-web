"""The Shogun's red draw: the blade slides into its scabbard, clicks home, and the cut when it is let go. Computed from nothing.
Clarence's two reference clips were only measured (how long, how loud when, how bright); no part of them is in here.

python tools/shogun-draw-sounds.py OUT_FOLDER   writes WAV files; the game has them as sounds/iai*.flac
"""
import sys

import numpy as np
from scipy.io import wavfile

R, TAU = 48000, 2 * np.pi


def time(s):
    return np.arange(int(s * R)) / R


def shaped(rng, n, curve):
    """Noise whose colour moves: curve(second) gives [(centre, width in octaves, strength)]. Made in short overlapping pieces."""
    w, out = 960, np.zeros(n + 1920)
    win = np.hanning(w * 2 + 1)[:-1]
    f = np.maximum(np.fft.rfftfreq(w * 2, 1 / R), 1)
    for i in range(0, n, w):
        S = np.fft.rfft(rng.normal(0, 1, w * 2))
        g = sum(a * np.exp(-(np.log2(f / c) / b) ** 2) for c, b, a in curve(i / R))
        y = np.fft.irfft(S * g, w * 2)
        out[i:i + 2 * w] += y * win / (np.sqrt((g ** 2).mean()) + 1e-9)
    return out[:n]


def line(t, *points):
    """dB over time to a factor."""
    x, y = zip(*points)
    return 10 ** (np.interp(t, x, y) / 20)


def slide(rng, d=.31):
    """Steel along the wood: starts as a whisper, then grips. The scraping gets higher as less of the blade is left outside."""
    t = time(d + .03)
    k = lambda s: np.clip(s / d, 0, 1)
    x = shaped(rng, len(t), lambda s: [(3300 + 700 * k(s), .16, 1.), (4900 + 900 * k(s), .14, .55 + .3 * k(s)), (6400 + 900 * k(s), .3, .25 + 1.2 * k(s) ** 5), (2000, .5, .55), (1000, .5, .34), (480, .5, .16)])
    grip = np.interp(t, np.linspace(0, d + .03, 60), rng.uniform(.55, 1.25, 60))  # it never slides quite evenly
    ticks = 1 + .5 * np.sin(TAU * np.cumsum(170 + 120 * k(t)) / R) ** 8
    steel = sum(a * np.sin(TAU * np.cumsum(f * (1 + .10 * k(t))) / R + p) for f, a, p in ((2960, .5, 0), (4480, .3, 1), (7130, .18, 2)))
    x = x * grip * ticks + .5 * steel * grip ** 2
    return x * line(t, (0, -34), (.03, -20), (.09, -9), (.14, -3), (d * .75, -2), (d * .92, 0), (d, -8), (d + .03, -50))


def click(rng):
    """The collar of the blade seats in the mouth of the scabbard: a bright snap, the wood's answer 14 ms later, a short dark ring."""
    t = time(.34)
    snap = shaped(rng, len(t), lambda s: [(7600, .5, 1.), (3300, .4, .5)]) * np.exp(-t / .0045)
    x = snap * 1.9 + 1.0 * np.exp(-t / .009) * np.sin(TAU * 5230 * t) + .55 * np.exp(-t / .016) * np.sin(TAU * 3410 * t + 1)
    u = np.maximum(0, t - .014)
    x += (t > .014) * (1.15 * np.exp(-u / .014) * np.sin(TAU * 2520 * u) + .55 * np.exp(-u / .018) * np.sin(TAU * 1130 * u) + .45 * np.exp(-u / .02) * np.sin(TAU * 540 * u) + .6 * np.exp(-u / .003) * rng.normal(0, 1, len(t)) * .5)
    x += .10 * np.exp(-t / .07) * (np.sin(TAU * 2110 * t) + .7 * np.sin(TAU * 3560 * t + 2))
    return x * np.clip(t / .0006, 0, 1) * np.clip((.34 - t) / .05, 0, 1)


def ring(t, tones, start, life):
    u = np.maximum(0, t - start)
    return sum(a * np.exp(-u / (life * l)) * np.sin(TAU * f * u + p) * (1 + .3 * np.sin(TAU * w * u)) for f, a, l, p, w in tones) * np.clip(u / .03, 0, 1)


def cut_long(rng):
    """After the second slash of the reference: the air is pushed ahead for a tenth of a second, a wide bright cut, then the steel sings for over a second."""
    t = time(1.9)
    def colour(s):
        up = np.clip(s / .11, 0, 1)
        late = np.clip((s - .30) / .2, 0, 1)
        return [(700 + 4100 * up ** 1.5 - 1500 * late, .55, 1.), (7600, .55, .95 * up ** 2 * (1 - late)), (13000, .4, .45 * np.exp(-((s - .25) / .06) ** 2)), (950, .6, .24), (420, .5, .18)]
    air = shaped(rng, len(t), colour) * line(t, (0, -30), (.02, -17), (.06, -10), (.10, -2.5), (.14, -1.5), (.24, 0), (.285, 0), (.31, -4), (.35, -9), (.42, -15), (.6, -27), (1., -45), (1.9, -80))
    gust = shaped(rng, len(t), lambda s: [(190, .6, 1.)]) * line(t, (0, -24), (.05, -15), (.12, -14), (.3, -15), (.6, -30), (1.9, -90))
    steel = ring(t, ((2010, 1., 1.3, 0, 5.1), (2870, .3, .9, 1, 7.), (3290, .55, 1., 2, 6.3), (3610, .35, 1., .4, 4.4), (4390, .4, .8, 1.7, 8.), (5870, .22, .5, .9, 9.), (9100, .5, .10, 2., 0), (11300, .3, .08, 1., 0)), .09, .42)
    return (air + gust + .16 * steel) * np.clip((1.9 - t) / .3, 0, 1)


def cut_short(rng):
    """After the third: quicker, over in a third of a second, with a short clear ring a little higher."""
    t = time(1.25)
    def colour(s):
        up = np.clip(s / .06, 0, 1)
        late = np.clip((s - .20) / .15, 0, 1)
        return [(2600 + 1500 * up, .5, 1.), (5600 + 900 * late, .42, 1. * up), (9500, .5, .35 * (1 - late) * up), (1600, .5, .3), (800, .5, .14)]
    air = shaped(rng, len(t), colour) * line(t, (0, -26), (.02, -15), (.05, -5), (.075, -1), (.15, 0), (.2, -2), (.24, -7), (.28, -13), (.36, -23), (.5, -36), (1.25, -75))
    push = shaped(rng, len(t), lambda s: [(170, .5, 1.)]) * np.exp(-((t - .12) / .03) ** 2) * .32
    steel = ring(t, ((4510, 1., 1., 0, 6.), (2160, .75, 1.1, 1., 5.), (3480, .7, .9, 2., 7.4), (5590, .3, .6, .5, 9.), (3070, .3, .8, 1.4, 4.)), .06, .26)
    return (air + push + .14 * steel) * np.clip((1.25 - t) / .3, 0, 1)


def loudest(x):
    n = 4800
    return max(10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, max(1, len(x) - n), 1200))


if __name__ == "__main__":
    for name, make, level, seed in (("iaislide1", slide, -26., 3), ("iaiclick1", click, -20.5, 4), ("iaicut1", cut_long, -15.5, 5), ("iaicut2", cut_short, -15.5, 6)):
        rng = np.random.default_rng(seed)
        x = make(rng)
        side = make(np.random.default_rng(seed + 90)) if "cut" in name else x  # the cut is a little wide, the scabbard is not
        s = np.stack([.82 * x + .18 * side, .82 * x - .18 * side + .36 * side * ("cut" not in name) * 0], 1) if "cut" in name else np.stack([x, x], 1)
        s = s * 10 ** ((level - loudest(s.mean(1))) / 20)
        p = np.abs(s).max()
        s = np.where(np.abs(s) > .6, np.sign(s) * (.6 + .35 * np.tanh((np.abs(s) - .6) / .35)), s)
        wavfile.write("%s/%s.wav" % (sys.argv[1], name), R, np.round(s * 32767).astype(np.int16))
        print(name, "%.2f s, peak %.2f" % (len(s) / R, p))
