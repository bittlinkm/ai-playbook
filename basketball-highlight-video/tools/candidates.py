"""Find candidate moments from loud claps and cheers near the camera.

Usage: python candidates.py <work-dir> <proxy-dir> <video>...

Writes <work-dir>/candidates.js and copies marker.html next to it.
"""
import json
import math
import shutil
import statistics
import subprocess
import sys
from array import array
from pathlib import Path

import ffmpeg_util

RATE = 8000
STEP = 0.25


def rms_series(samples, rate, step):
    block = int(rate * step)
    out = []
    for i in range(0, len(samples) - block + 1, block):
        chunk = samples[i:i + block]
        out.append(round(math.sqrt(sum(s * s for s in chunk) / block), 3))
    return out


def find_peaks(values, step, factor=4.0, min_gap=8.0, baseline_window=30.0):
    """Times of values well above the rolling median, at most one per min_gap seconds."""
    half = max(1, int(baseline_window / step / 2))
    floor = statistics.median(values) if values else 0
    hits = []
    for i, v in enumerate(values):
        lo, hi = max(0, i - half), min(len(values), i + half + 1)
        base = max(statistics.median(values[lo:hi]), floor * 0.5, 1.0)
        if v >= factor * base:
            hits.append((v / base, i))
    chosen = []
    for score, i in sorted(hits, reverse=True):
        if all(abs(i - j) * step >= min_gap for _, j in chosen):
            chosen.append((score, i))
    return [round(i * step, 2) for _, i in sorted(chosen, key=lambda c: c[1])]


def peak_scores(values, peaks, step, baseline_window=30.0):
    half = max(1, int(baseline_window / step / 2))
    scores = []
    for p in peaks:
        i = int(round(p / step))
        base = max(statistics.median(values[max(0, i - half):i + half + 1]), 1.0)
        scores.append(round(values[i] / base, 1))
    return scores


def windows(peaks, duration, before=10, after=3):
    out = []
    for p in peaks:
        start, end = max(0, p - before), min(duration, p + after)
        if out and start <= out[-1][1]:
            out[-1] = (out[-1][0], end)
        else:
            out.append((start, end))
    return out


def audio_samples(video):
    args = ["ffmpeg", "-hide_banner", "-v", "error", "-i", str(video), "-map", "0:a:0", "-ac", "1", "-ar", str(RATE),
            "-af", "highpass=f=1500", "-f", "s16le", "-"]
    raw = subprocess.run(args, capture_output=True, check=True).stdout
    samples = array("h")
    samples.frombytes(raw[: len(raw) // 2 * 2])
    return samples


def write_js(path, videos, cands):
    lines = ["window.VIDEOS = " + json.dumps(videos, ensure_ascii=False) + ";", "window.CANDIDATES = ["]
    lines += ["  " + json.dumps(c, ensure_ascii=False) + ("," if i < len(cands) - 1 else "") for i, c in enumerate(cands)]
    lines.append("];")
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


def read_js(path):
    text = Path(path).read_text(encoding="utf-8-sig")
    head, tail = text.split("window.CANDIDATES = ", 1)
    videos = json.loads(head.split("window.VIDEOS = ", 1)[1].strip().rstrip(";"))
    return videos, json.loads(tail.strip().rstrip(";"))


def main(argv):
    if len(argv) < 3:
        sys.exit(__doc__)
    work, proxies = Path(argv[0]), Path(argv[1])
    work.mkdir(parents=True, exist_ok=True)
    videos, cands = [], []
    for n, video in enumerate(map(Path, argv[2:]), start=1):
        dur = ffmpeg_util.duration(video)
        proxy = proxies / (video.stem + ".mp4")
        videos.append({"video": video.name, "proxy": Path("..", proxy).as_posix() if not proxy.is_absolute() else proxy.as_uri(),
                       "duration": round(dur, 2)})
        values = rms_series(audio_samples(video), RATE, STEP)
        peaks = find_peaks(values, STEP)
        scores = dict(zip(peaks, peak_scores(values, peaks, STEP)))
        for k, (start, end) in enumerate(windows(peaks, dur), start=1):
            inside = [p for p in peaks if start <= p <= end]
            cands.append({"id": f"v{n}-{k:03d}", "video": video.name, "start": round(start, 2), "end": round(end, 2),
                          "peak": inside[-1], "score": max(scores[p] for p in inside), "spieler": "?", "note": ""})
        print(f"{video.name}: {len(peaks)} peaks", flush=True)
    write_js(work / "candidates.js", videos, cands)
    shutil.copy(Path(__file__).with_name("marker.html"), work / "marker.html")
    print(f"{len(cands)} candidates -> {work / 'candidates.js'}")


if __name__ == "__main__":
    main(sys.argv[1:])
