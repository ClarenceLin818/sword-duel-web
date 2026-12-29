"""The Shogun's red draw: the blade slides into its scabbard and clicks home, and leaves it again with one shing. All of it computed from noise and sines.
Clarence's reference clips were only measured (how loud each band is, and when); no part of them is in here.

python tools/shogun-draw-sounds.py OUT_FOLDER   writes WAV files; in the game are iaisheathe1, one slash as iaicut1 and one stomp as bones1, all .flac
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


# The same for the sheathing that leads up to it, one number every 30 ms. The first two steps are left out: nobody hears them.
SLIDE = {(100, 250): [-69, -70, -69, -67, -65, -64, -60, -45, -49, -59, -54, -52, -57, -54, -56, -55, -58, -55, -58, -54],
         (250, 500): [-72, -72, -68, -69, -64, -61, -47, -45, -44, -43, -47, -50, -44, -39, -50, -51, -51, -44, -49, -50],
         (500, 900): [-71, -68, -63, -63, -57, -54, -40, -40, -37, -43, -40, -43, -42, -36, -43, -45, -48, -43, -48, -47],
         (900, 1500): [-64, -61, -55, -56, -50, -49, -41, -39, -37, -40, -40, -39, -36, -34, -35, -39, -41, -43, -45, -45],
         (1500, 2300): [-63, -57, -54, -53, -51, -48, -39, -37, -36, -39, -39, -34, -34, -37, -35, -39, -41, -44, -41, -43],
         (2300, 3400): [-64, -56, -52, -43, -41, -41, -37, -32, -26, -30, -29, -33, -31, -32, -32, -33, -36, -35, -37, -39],
         (3400, 5000): [-63, -55, -49, -45, -43, -40, -38, -33, -30, -31, -32, -33, -35, -35, -36, -34, -37, -36, -41, -41],
         (5000, 7200): [-68, -60, -55, -47, -47, -46, -41, -36, -32, -36, -34, -35, -35, -35, -39, -27, -31, -36, -43, -43],
         (7200, 10000): [-66, -54, -48, -39, -38, -36, -37, -39, -37, -36, -38, -38, -39, -40, -42, -33, -34, -24, -33, -38],
         (10000, 16000): [-72, -65, -59, -54, -51, -50, -47, -43, -42, -46, -46, -43, -46, -42, -46, -39, -45, -42, -51, -52]}


def slide(rng):
    """Steel gliding home along the wood, swelling and sinking as in the clip, but joined smoothly from step to step. Faint and narrow in it: the voice of the blade."""
    step = int(.03 * R)
    n = 18 * step
    t = np.arange(n) / R
    mids = (np.arange(18) + .5) * step
    out = np.zeros(n)
    for (lo, hi), db in SLIDE.items():
        x = even(noise(rng, n, [(lo / 1.7, -45), (lo, -3), ((lo * hi) ** .5, 0), (hi, -3), (hi * 1.5, -45)]), max(6, 9000 / lo))
        out += .8 * x * 10 ** (np.interp(np.arange(n), mids, np.convolve(np.pad(np.array(db[2:], float), 1, "edge"), [.2, .6, .2], "valid")) / 20)
    for f, peak, wide, a in ((3140, .30, .14, .011), (3690, .20, .10, .012), (8180, .47, .07, .022)):
        out += a * even(noise(rng, n, [(f * .93, -60), (f * .994, 0), (f * 1.006, 0), (f * 1.07, -60)]), 30) * np.exp(-((t - peak) / wide) ** 2)
    return out * soft(t / .05)


SOFTER = 5.5  # dB: the click against the clip's, as Clarence asked


def sheathe(rng):
    """The blade goes home and seats: the sheathing runs right into the click, .54 s after it began."""
    a, b = slide(rng), click(rng)
    f = np.fft.rfftfreq(len(b), 1 / R)
    b = np.fft.irfft(np.fft.rfft(b) / np.sqrt(1 + (f / 11000) ** 4), len(b)) * 10 ** (-SOFTER / 20)
    x = np.zeros(len(a) + len(b))
    x[:len(a)] = a * np.clip((len(a) - np.arange(len(a))) / (.002 * R), 0, 1)
    x[len(a):] += b
    return x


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


def gesture(t, up, hold, fall):
    return np.where(t < up, (t / up) ** 2, np.exp(-np.maximum(t - up - hold, 0) / fall))


def scrape(rng, n, up=.08, hold=.04, fall=.045, rise=1.8, much=.35):
    """Edge along steel: rough noise through four resonances that all climb together as the blade gets free, and a comb that climbs with them."""
    t = np.arange(n) / R
    src = noise(rng, n, [(600, -40), (1200, -6), (2500, 0), (9000, 0), (15000, -8), (21000, -30)])
    way = rise ** np.clip(t / (up + .03), 0, 1) * (1 + .05 * np.clip((t - up) / .2, 0, 1))
    x = sum(a * sweep(src, f * way, q) for f, q, a in ((2200, 10, .8), (3300, 12, 1.), (4700, 13, 1.), (6400, 14, .8)))
    x = x / x.std() + .16 * src
    late = np.interp(t, [0, up + .04], [.00045, .00012]) * R
    x = x + .6 * np.interp(np.arange(n) - late, np.arange(n), x)
    return x * grain(rng, n, much) * gesture(t, up, hold, fall)


def shimmer(rng, n, start, life, many=11, q=220):
    """What the blade keeps of it: narrow bands of noise, never a pure tone, that sag a little and waver."""
    t = np.arange(n) / R
    out = np.zeros(n)
    for f in 3400 * 3. ** ((np.arange(many) + rng.uniform(-.4, .4, many)) / many):
        waver = np.interp(t, np.arange(0, t[-1] + .2, .09), rng.uniform(-.003, .003, len(np.arange(0, t[-1] + .2, .09))))
        x = sweep(rng.normal(0, 1, n), f * (1 - .015 * np.clip((t - start) / .5, 0, 1) + waver), q)
        out += even(x, 25) * rng.uniform(.5, 1) * np.exp(-np.maximum(t - start, 0) / (life * (4500 / f) ** .5))
    return out / np.sqrt(many) * soft((t - start) / .05)


def slash_a(rng):
    """One rough, climbing scrape of steel, and out."""
    n = len(time(.42))
    x = scrape(rng, n)
    return drive(x / x.std(), 2.4) * (1 - soft((time(.42) - .30) / .12))


def slash_b(rng):
    """The same with a longer body and a short, quiet shimmer after it."""
    n = len(time(.80))
    x = scrape(rng, n, .095, .06, .055, 1.9, .28)
    y = drive(x / x.std(), 2.0) + .22 * shimmer(rng, n, .07, .13)
    k = int(.035 * R)
    y[k:] += .2 * .22 * shimmer(rng, n, .07, .13)[:-k]
    return y * (1 - soft((time(.80) - .45) / .35))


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


def stomp_a(rng):
    """Snap and crunch: one big break in the moment of contact, and a dozen smaller ones that pour out of it, ever lower and further apart."""
    n = len(time(.42))
    t = time(.42)
    thud = np.sin(2 * np.pi * np.cumsum(50 + 60 * np.exp(-t / .025)) / R) * np.exp(-t / .050) * np.clip(t / .003, 0, 1)
    x = .9 * crack(rng, n, 0, [(620, 1., .013), (980, .9, .011), (1450, .8, .009), (1900, .6, .007), (2600, .5, .006), (3400, .35, .005)], .0015)
    at = .005
    for k in range(13):
        low = 1 - .3 * at / .12
        loud = 10 ** (-(5 if k in (1, 4) else 8 + 1.1 * k) / 20)
        x += loud * crack(rng, n, at, [(rng.uniform(500, 2500) * low, rng.uniform(.6, 1), rng.uniform(.003, .008)) for _ in range(3)], rng.uniform(.001, .003))
        at += .004 * 1.17 ** k * rng.uniform(.7, 1.3)
    x = dark(drive(x, 2.6), 7000)
    wet = sweep(rng.normal(0, 1, n), 400 + 500 * np.exp(-t / .06), 3)
    wet = wet / wet.std() * grain(rng, n, .7, 35) * soft((t - .012) / .02) * np.exp(-t / .06)
    edge = noise(rng, n, [(1500, -40), (3000, 0), (8000, 0), (14000, -30)]) * np.exp(-t / .002) / 3
    return (.75 * thud + 1. * x + .16 * wet + .35 * edge) * np.clip((.42 - t) / .1, 0, 1)


def stomp_b(rng):
    """One thick bone, dry: a single deep break with three splinters behind it."""
    n = len(time(.36))
    t = time(.36)
    thud = np.sin(2 * np.pi * np.cumsum(64 + 40 * np.exp(-t / .02)) / R) * np.exp(-t / .045) * np.clip(t / .003, 0, 1)
    x = crack(rng, n, 0, [(420, 1., .018), (690, .9, .016), (1100, .8, .013), (1500, .6, .011), (1800, .5, .010)], .002)
    for at, db in ((.018, -7), (.041, -11), (.075, -16)):
        x += 10 ** (db / 20) * crack(rng, n, at, [(rng.uniform(900, 3000), 1., .004) for _ in range(2)], .0015)
    edge = noise(rng, n, [(1500, -40), (3000, 0), (8000, 0), (14000, -30)]) * np.exp(-t / .002) / 3
    return (.8 * thud + drive(x, 1.9) + .4 * edge) * np.clip((.36 - t) / .1, 0, 1)


def loudest(x, ms=100):
    n = min(len(x), int(ms * R / 1000))
    return max(10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(x) - n + 1, 240))


MADE = (("iaisheathe1", sheathe, -17.5, 10, 12), ("slasha1", slash_a, -13.5, 100, 13), ("slashb1", slash_b, -13.5, 100, 14), ("stompa1", stomp_a, -9.5, 60, 21), ("stompb1", stomp_b, -9.5, 60, 22))
if __name__ == "__main__":
    for name, make, level, ms, seed in MADE:
        x = make(np.random.default_rng(seed))
        s = np.stack([x, x], 1)
        if "slash" in name:  # a little wide
            y = make(np.random.default_rng(seed + 90))
            s = np.stack([.94 * x + .30 * y, .94 * x - .30 * y], 1)
        s = s * 10 ** ((level - loudest(s.mean(1), ms)) / 20)
        p = np.abs(s).max()
        s = np.where(np.abs(s) > .6, np.sign(s) * (.6 + .35 * np.tanh((np.abs(s) - .6) / .35)), s)
        wavfile.write("%s/%s.wav" % (sys.argv[1], name), R, np.round(s * 32767).astype(np.int16))
        print(name, "%.2f s, peak %.2f" % (len(s) / R, p))
