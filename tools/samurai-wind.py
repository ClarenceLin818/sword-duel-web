# Makes sounds/crowd-castle.mp3, the background sound of the Road to the Shogun, from nothing but numbers: wind through cedars, a temple bell far away,
# and a bamboo fountain that tips over. 32 seconds, and the end runs into the beginning. Needs numpy and ffmpeg.
import subprocess, sys
import numpy as np
R, L = 48000, 32; N = R * L; rng = np.random.default_rng(7); t = np.arange(N) / R
f = np.fft.rfftfreq(N, 1 / R)
def noise(shape): return np.fft.irfft(shape * np.exp(2j * np.pi * rng.random(len(f))), N)  # round without a seam
def band(lo, hi, tilt): return (f / 300 + .05) ** -tilt * np.exp(-(np.maximum(0, np.log2(lo / np.maximum(f, 1))) ** 2) * 2 - np.maximum(0, np.log2(np.maximum(f, 1) / hi)) ** 2 * 1.5) * (f > 20)
def norm(x): return x / np.sqrt(np.mean(x ** 2))
def gust(ph): return .62 + .25 * np.sin(2 * np.pi * (2 * t / L) + ph) + .13 * np.sin(2 * np.pi * (5 * t / L) + 2.1 * ph)
def add(out, at, sound, pan):
    i = (int(at * R) + np.arange(len(sound))) % N  # what rings on past the end goes on at the beginning
    out[0][i] += sound * np.cos(pan * np.pi / 2); out[1][i] += sound * np.sin(pan * np.pi / 2)
out = [norm(noise(band(120, 500, .9))) * .010 * gust(0) + norm(noise(band(900, 2600, .6))) * .0045 * gust(k) ** 2 for k in (.6, 1.1)]
s = np.arange(int(11 * R)) / R
bell = sum(a * np.exp(-s / d) * np.sin(2 * np.pi * 98 * r * s + p) for r, a, d, p in [(1, 1, 4.2, 0), (1.006, .7, 3.8, 1), (2.02, .45, 2.4, .4), (2.74, .32, 1.6, 2), (3.76, .16, 1.0, .7), (5.4, .08, .5, 1.3)]) * np.minimum(1, s / .012) * np.minimum(1, (11 - s) / 1.5)
add(out, 5, bell * .021, .68)
k = np.arange(int(.35 * R)) / R
knock = (np.exp(-k / .035) * np.sin(2 * np.pi * 640 * k) + .6 * np.exp(-k / .022) * np.sin(2 * np.pi * 1490 * k + .5) + .5 * np.exp(-k / .05) * np.sin(2 * np.pi * 310 * k)) * np.minimum(1, k / .0015)
for at, loud in [(12.5, 1), (22.7, .8)]:
    add(out, at, knock * .030 * loud, .3); add(out, at + .13, knock * .008 * loud, .45)
x = np.stack(out, 1); x = x * (10 ** (-36.3 / 20) / np.sqrt(np.mean(x ** 2)))  # as loud as the other levels
x = np.concatenate([x[-R // 2:], x, x[:R // 2]])  # half a second of the other end on each side, see crowd in js/audio.js
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '112k', sys.argv[1]], input=x.astype(np.float32).tobytes(), check=True)
