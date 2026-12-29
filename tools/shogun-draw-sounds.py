"""The Shogun's red draw: the blade clicks home, and leaves again with one cut; and the stomp of his grab. All of it computed from noise and sines.
Clarence's reference clips were only measured (how loud each band is, and when); no part of them is in here.

python tools/shogun-draw-sounds.py OUT_FOLDER   writes WAV files; in the game are iaiclick1, iaicut1 and stomp1 as bones1, all .flac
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


def click(rng):
    """The blade is home, as near to the clip as noise can be shaped to: the sharp blows overlap and a long, soft settling binds them together."""
    n = int(.26 * R)
    edges = np.array(WHEN + [235]) * R // 1000
    f = np.fft.rfftfreq(n, 1 / R)
    t = np.arange(n) / R
    # blows with a hard edge: each begins at once and dies within two or three milliseconds; between them fine noise
    pulse = .35 * rng.normal(0, 1, n)
    for at in (0, .0011, .0092, .0101, .0192, .0488, .0503):
        i = int(at * R)
        pulse[i:] += rng.normal(0, 1, n - i) * 2.2 * np.exp(-t[:n - i] / .0011)
    out = np.zeros(n)
    for (lo, hi), want in CLICK.items():
        want = np.array(want, float)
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


# The slash, taken down the same way from the third slash in the other clip: how loud each third of an octave is (whole dB) from these milliseconds on,
# and where the steel itself speaks: Hz, and how loud at the milliseconds in SPEAKS.
CUT_WHEN = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650, 675]
CUT_EDGES = [100, 126, 159, 200, 252, 317, 400, 504, 635, 800, 1008, 1270, 1600, 2016, 2540, 3200, 4032, 5080, 6400, 8063, 10159, 12800, 16127]
CUT = ["-70 -64 -58 -56 -56 -63 -57 -49 -43 -41 -37 -32 -27 -24 -23 -23 -25 -30 -37 -48 -50 -62 -69 -76 -78 -79 -79 -81 -77 -72 -73 -76 -79 -81 -85 -91 -90 -99 -93 -93",
       "-66 -65 -63 -60 -57 -53 -50 -47 -45 -46 -33 -27 -24 -25 -30 -38 -48 -41 -39 -42 -52 -55 -60 -56 -63 -68 -76 -70 -71 -71 -83 -76 -84 -80 -84 -81 -86 -83 -83 -83",
       "-62 -59 -61 -68 -57 -54 -58 -51 -49 -38 -29 -28 -32 -41 -38 -42 -45 -36 -35 -36 -40 -45 -60 -61 -68 -70 -69 -81 -68 -73 -76 -73 -75 -76 -79 -82 -79 -79 -83 -85",
       "-67 -71 -63 -58 -60 -51 -46 -44 -47 -37 -28 -28 -37 -42 -44 -39 -38 -36 -37 -45 -44 -43 -55 -58 -72 -73 -74 -75 -78 -72 -82 -77 -74 -76 -87 -86 -82 -81 -85 -91",
       "-69 -62 -57 -57 -52 -50 -56 -45 -40 -37 -33 -36 -44 -42 -45 -40 -44 -42 -42 -37 -40 -48 -51 -60 -69 -70 -76 -75 -75 -70 -75 -84 -77 -74 -82 -89 -89 -80 -82 -83",
       "-72 -67 -70 -59 -58 -52 -43 -43 -42 -35 -38 -41 -44 -40 -47 -54 -46 -48 -41 -37 -41 -45 -53 -52 -61 -65 -63 -73 -71 -71 -82 -80 -81 -81 -79 -86 -81 -94 -91 -83",
       "-67 -60 -60 -63 -61 -47 -44 -41 -40 -31 -31 -46 -47 -47 -44 -44 -41 -42 -40 -40 -46 -52 -47 -52 -62 -75 -69 -67 -77 -74 -73 -74 -77 -80 -77 -87 -81 -88 -83 -85",
       "-63 -64 -55 -52 -53 -46 -39 -37 -41 -37 -32 -41 -33 -35 -38 -41 -34 -44 -38 -32 -37 -44 -46 -49 -61 -64 -67 -68 -71 -79 -72 -76 -76 -76 -77 -78 -81 -77 -77 -78",
       "-57 -50 -50 -46 -50 -47 -40 -38 -36 -33 -41 -37 -36 -40 -41 -37 -38 -39 -36 -38 -34 -43 -41 -47 -58 -61 -69 -66 -70 -68 -72 -73 -73 -73 -73 -78 -77 -76 -78 -80",
       "-52 -48 -44 -46 -48 -46 -34 -38 -40 -33 -37 -41 -41 -41 -42 -41 -41 -36 -37 -39 -41 -44 -37 -45 -60 -55 -57 -59 -64 -66 -66 -61 -65 -63 -60 -61 -61 -66 -71 -69",
       "-51 -47 -42 -42 -40 -32 -32 -36 -37 -35 -33 -42 -43 -41 -35 -39 -37 -39 -40 -35 -37 -42 -48 -48 -57 -55 -59 -60 -64 -66 -64 -66 -66 -68 -67 -70 -67 -70 -70 -75",
       "-44 -46 -51 -48 -47 -34 -30 -30 -34 -30 -32 -32 -35 -37 -33 -30 -33 -34 -34 -32 -33 -36 -40 -42 -54 -53 -55 -59 -59 -58 -60 -62 -64 -62 -63 -63 -63 -64 -66 -65",
       "-47 -45 -46 -39 -36 -38 -32 -31 -30 -26 -27 -33 -36 -34 -35 -29 -29 -34 -31 -33 -32 -31 -40 -39 -46 -49 -50 -49 -52 -54 -51 -55 -52 -52 -55 -55 -56 -57 -57 -62",
       "-45 -44 -46 -38 -33 -27 -24 -24 -27 -25 -27 -24 -25 -29 -24 -25 -26 -29 -30 -30 -30 -29 -32 -35 -36 -39 -41 -42 -42 -45 -46 -47 -49 -50 -50 -49 -51 -52 -56 -56",
       "-35 -35 -38 -30 -30 -28 -26 -26 -26 -29 -27 -27 -29 -19 -18 -19 -22 -18 -19 -20 -26 -26 -29 -35 -38 -45 -46 -49 -49 -53 -49 -48 -52 -55 -55 -56 -54 -54 -57 -60",
       "-40 -42 -39 -34 -31 -25 -25 -28 -23 -20 -22 -21 -25 -22 -23 -22 -23 -24 -22 -23 -26 -33 -35 -38 -35 -40 -45 -42 -41 -47 -47 -45 -48 -45 -43 -44 -46 -46 -48 -51",
       "-43 -38 -39 -35 -30 -28 -24 -25 -22 -17 -21 -25 -21 -18 -21 -22 -22 -24 -21 -21 -21 -26 -26 -32 -32 -33 -40 -39 -42 -44 -41 -41 -43 -45 -45 -47 -50 -56 -61 -61",
       "-46 -38 -34 -27 -24 -19 -13 -16 -17 -17 -17 -17 -18 -13 -14 -12 -11 -14 -16 -17 -15 -20 -26 -27 -33 -38 -39 -40 -41 -46 -45 -49 -47 -52 -55 -55 -56 -53 -56 -56",
       "-45 -42 -41 -36 -30 -25 -23 -20 -21 -18 -18 -21 -20 -21 -22 -22 -22 -24 -24 -25 -24 -25 -28 -31 -36 -43 -48 -47 -56 -53 -53 -56 -58 -63 -61 -61 -63 -65 -66 -68",
       "-50 -45 -40 -36 -33 -28 -28 -24 -26 -23 -25 -23 -28 -24 -24 -25 -27 -27 -30 -30 -28 -32 -31 -35 -41 -42 -45 -51 -51 -59 -60 -57 -58 -57 -62 -69 -67 -65 -67 -71",
       "-51 -47 -45 -41 -34 -31 -25 -23 -23 -23 -24 -28 -28 -25 -27 -26 -27 -30 -32 -31 -33 -37 -35 -42 -48 -54 -54 -57 -56 -58 -60 -61 -64 -72 -70 -76 -71 -74 -77 -80",
       "-61 -54 -51 -46 -41 -40 -38 -35 -33 -29 -24 -25 -27 -29 -29 -30 -33 -35 -38 -42 -45 -48 -50 -53 -60 -61 -68 -69 -69 -68 -72 -73 -78 -86 -86 -86 -87 -87 -86 -88"]
SPEAKS = [20, 50, 80, 110, 140, 180, 230, 290, 360, 450, 560]
STEEL = {2080: "-53 -43 -40 -35 -35 -31 -27 -34 -37 -41 -47",
         2291: "-48 -38 -30 -25 -32 -41 -34 -37 -52 -62 -76",
         2589: "-55 -38 -33 -38 -31 -27 -33 -40 -47 -57 -56",
         2692: "-36 -33 -36 -32 -25 -31 -25 -33 -54 -68 -74",
         2769: "-44 -38 -33 -42 -21 -22 -42 -53 -55 -70 -71",
         3163: "-47 -36 -36 -29 -22 -17 -32 -45 -42 -50 -56",
         3523: "-51 -39 -47 -43 -44 -34 -39 -48 -50 -63 -60",
         3565: "-55 -38 -38 -36 -46 -34 -44 -39 -53 -65 -41",
         4133: "-56 -37 -36 -27 -26 -22 -54 -54 -64 -56 -57",
         4620: "-54 -44 -33 -61 -35 -42 -37 -36 -46 -53 -59",
         4652: "-58 -52 -35 -35 -38 -35 -54 -32 -37 -40 -43",
         4814: "-44 -39 -37 -36 -34 -38 -27 -34 -62 -81 -77",
         5279: "-46 -37 -29 -52 -22 -22 -36 -37 -41 -60 -75",
         5407: "-40 -32 -34 -38 -24 -16 -29 -56 -45 -46 -56",
         5476: "-64 -29 -24 -35 -26 -25 -56 -66 -57 -59 -73",
         5566: "-43 -28 -29 -22 -25 -40 -35 -32 -50 -64 -66",
         5725: "-45 -34 -30 -39 -25 -21 -20 -34 -39 -47 -63",
         5763: "-50 -32 -32 -41 -36 -23 -32 -46 -74 -71 -75",
         6202: "-49 -41 -47 -38 -24 -42 -26 -52 -61 -71 -64",
         6267: "-42 -22 -23 -23 -30 -23 -23 -36 -55 -57 -65",
         6308: "-49 -23 -20 -29 -24 -32 -21 -25 -58 -71 -60",
         7104: "-52 -48 -37 -46 -33 -36 -39 -38 -66 -72 -71",
         7822: "-76 -43 -72 -33 -51 -66 -44 -55 -54 -66 -76",
         7853: "-61 -38 -39 -33 -53 -32 -44 -34 -46 -54 -66",
         7994: "-63 -39 -41 -34 -39 -38 -38 -31 -59 -73 -73",
         8858: "-56 -63 -42 -55 -39 -49 -59 -40 -55 -69 -88",
         8888: "-73 -46 -38 -52 -47 -43 -62 -35 -43 -64 -62",
         8955: "-69 -46 -39 -44 -41 -50 -62 -57 -55 -77 -80",
         9490: "-68 -54 -40 -34 -42 -56 -47 -59 -53 -78 -99",
         10452: "-53 -43 -25 -41 -39 -48 -50 -65 -91 -84 -99",
         11093: "-68 -48 -38 -41 -49 -51 -49 -51 -71 -97 -94",
         11125: "-59 -48 -36 -41 -44 -61 -58 -44 -57 -69 -81",
         11258: "-63 -50 -49 -58 -37 -51 -55 -52 -71 -79 -84",
         11293: "-62 -54 -39 -40 -47 -50 -59 -52 -60 -67 -73",
         11853: "-61 -41 -32 -31 -40 -53 -52 -77 -83 -87 -99",
         11892: "-61 -36 -25 -37 -36 -60 -60 -68 -79 -91 -95",
         12259: "-66 -50 -56 -43 -44 -50 -47 -53 -83 -89 -99",
         12301: "-67 -64 -57 -42 -46 -49 -56 -61 -88 -89 -93",
         12333: "-67 -52 -39 -45 -49 -69 -48 -52 -91 -86 -99",
         13058: "-74 -57 -57 -73 -57 -61 -61 -63 -77 -86 -94",
         13240: "-61 -62 -43 -23 -36 -56 -53 -65 -85 -99 -99",
         13526: "-62 -54 -41 -43 -44 -49 -61 -58 -71 -99 -99",
         13563: "-71 -59 -44 -52 -50 -49 -49 -59 -74 -99 -94",
         13627: "-66 -45 -46 -38 -39 -51 -68 -70 -84 -99 -99",
         13683: "-73 -57 -52 -55 -35 -52 -81 -78 -99 -86 -93",
         13727: "-74 -55 -51 -67 -41 -46 -88 -83 -94 -98 -99",
         14790: "-72 -47 -46 -40 -34 -39 -66 -76 -94 -99 -96",
         14834: "-63 -48 -43 -32 -50 -46 -72 -85 -82 -90 -95",
         14877: "-67 -47 -52 -61 -39 -47 -71 -91 -87 -96 -99",
         14911: "-67 -58 -50 -42 -40 -51 -60 -95 -91 -99 -99",
         14945: "-76 -59 -50 -45 -38 -51 -64 -91 -99 -92 -99",
         15018: "-73 -55 -47 -50 -54 -49 -80 -99 -92 -95 -99",
         15074: "-87 -59 -59 -52 -48 -64 -62 -75 -94 -95 -99",
         15295: "-65 -67 -50 -40 -62 -70 -65 -77 -78 -96 -99",
         15349: "-66 -62 -52 -40 -66 -75 -70 -79 -82 -87 -99",
         15469: "-78 -65 -53 -61 -86 -96 -88 -87 -87 -99 -99"}


def slash(rng):
    """The cut, as near to the clip as noise and sines can be shaped to: steel tones as strong as measured, and noise that fills every band up to its loudness."""
    n = int(.70 * R)
    t = np.arange(n) / R
    f = np.fft.rfftfreq(2 * n, 1 / R)
    steel = np.zeros(n)
    for hz, db in STEEL.items():
        db = np.interp(t * 1000, SPEAKS, np.array(db.split(), float))
        steel += 10 ** (db / 20) * np.sin(2 * np.pi * hz * t + rng.uniform(0, 6.28))
    steel *= soft(t / .02)
    source = rng.normal(0, 1, n)
    edges = np.array(CUT_WHEN + [700]) * R // 1000
    mids = (edges[1:] + edges[:-1]) / 2
    band = [1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 12) / np.sqrt(1 + (f / hi) ** 12) for lo, hi in zip(CUT_EDGES, CUT_EDGES[1:])]
    keep = lambda x, b: np.fft.irfft(np.fft.rfft(x, 2 * n) * b)[:n]
    want = np.array([r.split() for r in CUT], float)
    parts = [keep(source, b) for b in band]
    gain = want - np.array([[20 * np.log10(p.std()) for _ in mids] for p in parts])
    for _ in range(14):  # the noise is turned up and down until steel and noise together are as loud as in the table
        x = steel + sum(p * 10 ** (np.interp(np.arange(n), mids, g) / 20) for p, g in zip(parts, gain))
        have = np.array([[20 * np.log10(z[p:q].std() + 1e-6) for p, q in zip(edges, edges[1:])] for z in (keep(x, b) for b in band)])
        gain = np.clip(gain + .6 * np.clip(want - have, -10, 10), -140, 20)
    return x * np.clip(t / .001, 0, 1) * soft((.70 - t) / .15)


SOFTER = 5.5  # dB: the click against the clip's, as Clarence asked


def home(rng):
    """The click alone, softer and a little darker than the clip's."""
    b = click(rng)
    f = np.fft.rfftfreq(len(b), 1 / R)
    return np.fft.irfft(np.fft.rfft(b) / np.sqrt(1 + (f / 11000) ** 4), len(b)) * 10 ** (-SOFTER / 20)


def drive(x, much):
    return np.tanh(much * x / np.abs(x).max()) / np.tanh(much)


def sweep(x, centre, q):
    """A band that moves: x through one resonance whose middle follows `centre`, a curve in Hz."""
    g = np.tan(np.pi * np.minimum(centre, .45 * R) / R)
    k = 1 / q
    a1 = 1 / (1 + g * (g + k))
    s1 = s2 = 0.
    out = np.empty(len(x))
    for n, (v, G, A) in enumerate(zip(x.tolist(), g.tolist(), a1.tolist())):
        v3 = v - s2
        v1 = A * s1 + G * A * v3
        v2 = s2 + G * v1
        s1, s2 = 2 * v1 - s1, 2 * v2 - s2
        out[n] = v1 * k
    return out


def grain(rng, n, much=.35, rate=150):
    w = np.fft.irfft(np.fft.rfft(rng.normal(0, 1, n)) * (np.fft.rfftfreq(n, 1 / R) < rate), n)
    return np.clip(1 + much * w / w.std(), .1, 2.2)


def crack(rng, n, at, modes, burst):
    """One break: a tiny burst of noise that sets a few modes of the piece ringing for some thousandths of a second. modes: (Hz, strength, life)."""
    i = int(at * R)
    t = np.arange(n - i) / R
    out = np.zeros(n)
    kick = rng.normal(0, 1, n - i) * np.exp(-t / burst)
    size = 2 * n
    for f, a, life in modes:
        out[i:] += a * np.fft.irfft(np.fft.rfft(kick, size) * np.fft.rfft(np.exp(-t / life) * np.sin(2 * np.pi * f * t), size), size)[:n - i]
    return out / np.abs(out).max()


def dark(x, hz):
    return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (np.fft.rfftfreq(len(x), 1 / R) / hz) ** 6), len(x))


AFTER = .085    # seconds from the break to the crack
LAST = .150     # and to the crunch that ends it
SLOW = 16 / 3    # how much slower the crunch runs than it was first made, as Clarence asked; its pitch stays
BREAKS = 5
LOWER = .5       # and an octave down
STEP = .78       # each break against the one before: about four semitones lower


def stomp(rng):
    """One thick bone, dry: a single deep break, right behind it one sharp crack, and then a crunch: many small breaks, ever lower and further apart."""
    n = len(time(.50))
    t = time(.50)
    thud = np.sin(2 * np.pi * np.cumsum(64 + 40 * np.exp(-t / .02)) / R) * np.exp(-t / .045) * np.clip(t / .003, 0, 1)
    x = crack(rng, n, 0, [(420, 1., .018), (690, .9, .016), (1100, .8, .013), (1500, .6, .011), (1800, .5, .010)], .002)
    for at, db in ((.018, -7), (.041, -11)):
        x += 10 ** (db / 20) * crack(rng, n, at, [(rng.uniform(900, 3000), 1., .004) for _ in range(2)], .0015)
    edge = noise(rng, n, [(1500, -40), (3000, 0), (8000, 0), (14000, -30)]) * np.exp(-t / .002) / 3
    snap = crack(rng, n, AFTER, [(1150, .8, .009), (1750, 1., .008), (2500, .9, .006), (3300, .7, .005), (4600, .5, .003)], .0008)
    snap += .3 * crack(rng, n, AFTER + .013, [(2100, 1., .004), (3100, .7, .003)], .0008)
    crunch = np.zeros(n)
    at = LAST
    for k in range(BREAKS):
        tone = STEP ** k
        for later, much in ((0, 1.), (.004, .5), (.009, .35)):  # each break splinters twice more at once
            i = int((at + later / tone ** .5) * R)
            u = np.arange(n - i) / R
            piece = sum(a * np.exp(-u * tone ** .5 / life) * np.sin(2 * np.pi * f * tone * rng.uniform(.97, 1.03) * u) for f, a, life in ((560, .8, .011), (900, 1., .010), (1370, .9, .008), (1950, .7, .006), (2700, .5, .004)))
            piece += .5 * rng.normal(0, 1, n - i) * np.exp(-u / .0012)
            crunch[i:] += 10 ** (-.6 * k / 20) * much * piece
        at += SLOW * .007 * 1.07 ** k * rng.uniform(.85, 1.15)
    wet = sweep(rng.normal(0, 1, n), LOWER * (450 + 500 * np.exp(-np.maximum(t - LAST, 0) / .12)), 3)
    wet = wet / wet.std() * grain(rng, n, .7, 9) * soft((t - LAST) / .02) * np.exp(-np.maximum(t - LAST, 0) / .12)
    crunch = (dark(drive(crunch, 2.6), 7500 * LOWER) + .13 * wet) * soft((LAST + .32 - t) / .08)
    late = np.zeros(n)
    k = int(AFTER * R)
    late[k:] = edge[:n - k]
    return (.8 * thud + drive(x, 1.9) + .4 * edge + 1.15 * drive(snap, 2.2) + 1.05 * crunch + .5 * late) * np.clip((.50 - t) / .1, 0, 1)


def loudest(x, ms=100):
    n = min(len(x), int(ms * R / 1000))
    return max(10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(x) - n + 1, 240))


MADE = (("iaiclick1", home, -17.5, 10, 12), ("iaicut1", slash, -13.5, 100, 13), ("stomp1", stomp, -9.5, 60, 22))
if __name__ == "__main__":
    for name, make, level, ms, seed in MADE:  # one channel twice: the clip is not wide either
        x = make(np.random.default_rng(seed))
        s = np.stack([x, x], 1)
        s = s * 10 ** ((level - loudest(s.mean(1), ms)) / 20)
        p = np.abs(s).max()
        s = np.where(np.abs(s) > .6, np.sign(s) * (.6 + .35 * np.tanh((np.abs(s) - .6) / .35)), s)
        wavfile.write("%s/%s.wav" % (sys.argv[1], name), R, np.round(s * 32767).astype(np.int16))
        print(name, "%.2f s, peak %.2f" % (len(s) / R, p))
