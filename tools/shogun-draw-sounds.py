"""The Shogun's red draw: the blade clicks home in its scabbard, and rings out of it in one cut. All of it computed.
Clarence's reference clips were only measured (how long, how loud when, how bright); no part of them is in here.
Several versions, after his words of 29 Dec 2026: no sheathing sound; the click had been too light, it needed what lies below 1500 Hz, and it follows the clip band by band; the slash is a "shing", metal without a note of its own and with only a short tail.

python tools/shogun-draw-sounds.py OUT_FOLDER   writes WAV files; the game has one of the two clicks as sounds/iaiclick1.flac, and iaicut1.flac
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


# How loud each band of the click in Clarence's clip is, in whole dB, from these milliseconds on. Only this table of loudness was taken down; the sound itself is made here, of noise.
WHEN = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 70, 80, 95, 115, 140, 170, 205]
CLICK = {(100, 250): [-33, -37, -39, -45, -44, -48, -40, -39, -47, -51, -51, -51, -56, -59, -50, -49, -50, -55, -46, -44, -47, -54, -55, -53, -57, -57, -58, -63, -65],
         (250, 500): [-33, -38, -42, -38, -34, -34, -37, -30, -31, -40, -42, -48, -47, -49, -46, -44, -43, -38, -38, -52, -43, -43, -49, -49, -50, -53, -52, -56, -61],
         (500, 900): [-28, -28, -33, -34, -31, -34, -32, -39, -35, -47, -46, -41, -51, -39, -39, -45, -37, -33, -35, -45, -47, -47, -45, -45, -48, -50, -52, -55, -57],
         (900, 1500): [-23, -26, -29, -22, -35, -33, -29, -32, -28, -34, -34, -33, -39, -40, -33, -33, -30, -33, -36, -33, -38, -38, -42, -41, -45, -46, -50, -51, -53],
         (1500, 2300): [-23, -29, -30, -22, -32, -31, -22, -17, -27, -30, -35, -31, -29, -35, -31, -35, -25, -19, -27, -32, -34, -32, -38, -38, -40, -42, -44, -48, -52],
         (2300, 3400): [-22, -24, -29, -20, -23, -25, -22, -25, -28, -29, -31, -29, -32, -33, -28, -33, -25, -19, -28, -31, -33, -35, -36, -37, -42, -43, -46, -49, -53],
         (3400, 5000): [-25, -26, -22, -18, -29, -29, -26, -28, -29, -30, -33, -34, -33, -37, -35, -33, -25, -22, -35, -34, -37, -37, -40, -41, -43, -46, -49, -51, -55],
         (5000, 7200): [-19, -24, -20, -13, -15, -22, -19, -22, -27, -28, -33, -33, -34, -35, -34, -37, -17, -26, -31, -34, -39, -37, -39, -40, -43, -46, -49, -52, -54],
         (7200, 10000): [-19, -20, -24, -16, -20, -25, -22, -22, -30, -33, -36, -38, -40, -37, -34, -32, -29, -30, -34, -36, -38, -42, -42, -43, -47, -51, -53, -57, -59],
         (10000, 16000): [-17, -20, -23, -25, -30, -33, -24, -28, -33, -36, -39, -42, -41, -39, -36, -37, -32, -37, -41, -42, -44, -46, -47, -49, -52, -56, -59, -62, -64]}


def click(rng, tick=True):
    """The blade is home, as near to the clip as noise can be shaped to: the sharp blows overlap and a long, soft settling binds them together.
    tick: the small last contact 50 ms after the first. Without it only the settling is left there."""
    n = int(.26 * R)
    edges = np.array(WHEN + [235]) * R // 1000
    f = np.fft.rfftfreq(n, 1 / R)
    t = np.arange(n) / R
    # blows with a hard edge: each begins at once and dies within two or three milliseconds; between them fine noise
    pulse = .35 * rng.normal(0, 1, n)
    for at in (0, .0011, .0092, .0101, .0192) + ((.0488, .0503) if tick else ()):
        i = int(at * R)
        pulse[i:] += rng.normal(0, 1, n - i) * 2.2 * np.exp(-t[:n - i] / .0011)
    out = np.zeros(n)
    for (lo, hi), want in CLICK.items():
        want = np.array(want, float)
        if not tick:
            i, j = WHEN.index(45), WHEN.index(57)
            want[i:j + 1] = np.linspace(want[i - 1], want[j + 1], j - i + 1)
        shape = 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 8) / np.sqrt(1 + (f / hi) ** 8)
        z = np.fft.irfft(np.fft.rfft(pulse) * shape, n)
        gain = np.zeros(len(want))
        for _ in range(8):  # turned up and down until every moment is as loud as in the table
            y = z * np.repeat(10 ** (np.append(gain, gain[-1]) / 20), np.diff(np.append(np.append(edges, n), n))[:len(gain) + 1])[:n]
            y = np.fft.irfft(np.fft.rfft(y) * shape, n)
            have = np.array([20 * np.log10(y[p:q].std() + 1e-6) for p, q in zip(edges, edges[1:])])
            gain += np.clip(want - have, -12, 12) * .8
        out += y
    return out * np.clip(t / .0002, 0, 1) * np.clip((.26 - t) / .05, 0, 1)


def edge_only(rng, n, layers):
    """The hard edge of a cut: bright noise that is there at once and gone in a few hundredths of a second. layers: (Hz from, Hz to, dB, how fast it goes)."""
    t = np.arange(n) / R
    return sum(10 ** (db / 20) * even(noise(rng, n, [(lo / 1.8, -50), (lo, -3), ((lo * hi) ** .5, 0), (hi, -3), (hi * 1.6, -50)]), 4) * np.exp(-t / go) * soft(t / .004) for lo, hi, db, go in layers)


def blade(rng, n, at, many, life, low=1900, high=11500, rise=.02):
    """The steel itself, set ringing at `at`: a few partials with no common note, each a close pair that shimmers."""
    t = np.arange(n) / R - at
    out = np.zeros(n)
    for f in low * (high / low) ** ((np.arange(many) + rng.uniform(-.38, .38, many)) / many):
        d = life * (3600 / f) ** .6 * rng.uniform(.65, 1.3)
        a = 10 ** (np.interp(np.log2(f), np.log2([1900, 3500, 6000, 9000, 11500]), [-8, -1, 0, -3, -9]) / 20) * rng.uniform(.5, 1.)
        for g, k in ((f, 1.), (f + rng.uniform(4, 11), .55)):
            out += k * a * np.sin(2 * np.pi * g * t + rng.uniform(0, 6)) * np.exp(-np.maximum(t, 0) / d)
    return out / np.sqrt(many) * soft(t / rise)


def drive(x, much):
    """Pushed a little into the red, as in the cartoons: denser and nearer."""
    return np.tanh(much * x / np.abs(x).max()) / np.tanh(much)


def cut(rng):
    """Shing, and nothing else: the edge is there at once, bright and hard, and the steel sings after it. No whoosh: nothing below 1900 Hz and nothing before the edge."""
    n = len(time(.95))
    x = edge_only(rng, n, [(2300, 4500, -5, .030), (4500, 9000, 0, .036), (9000, 14500, -4, .026)])
    return drive(1.0 * x + 1.45 * blade(rng, n, 0, 15, .17, rise=.006), 2.0) * (1 - soft((time(.95) - .50) / .45))


def loudest(x, ms=100):
    n = min(len(x), int(ms * R / 1000))
    return max(10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(x) - n + 1, 240))


MADE = (("iaiclicka1", click, -11.5, 10, 12), ("iaiclickb1", lambda r: click(r, False), -11.5, 10, 12), ("iaicut1", cut, -14, 100, 13))
if __name__ == "__main__":
    for name, make, level, ms, seed in MADE:
        x = make(np.random.default_rng(seed))
        s = np.stack([x, x], 1)
        if "cut" in name:  # a little wide
            y = make(np.random.default_rng(seed + 90))
            s = np.stack([.94 * x + .30 * y, .94 * x - .30 * y], 1)
        s = s * 10 ** ((level - loudest(s.mean(1), ms)) / 20)
        p = np.abs(s).max()
        s = np.where(np.abs(s) > .6, np.sign(s) * (.6 + .35 * np.tanh((np.abs(s) - .6) / .35)), s)
        wavfile.write("%s/%s.wav" % (sys.argv[1], name), R, np.round(s * 32767).astype(np.int16))
        print(name, "%.2f s, peak %.2f" % (len(s) / R, p))
