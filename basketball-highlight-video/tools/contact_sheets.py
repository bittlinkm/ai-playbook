"""One contact sheet per candidate, from the original video, for a visual check.

Usage: python contact_sheets.py <candidates.js> <video-dir> <out-dir> [frames=6]
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import candidates as cand_mod
import ffmpeg_util


def sample_times(start, end, frames):
    if frames < 2:
        raise ValueError("need at least two frames")
    step = (end - start) / (frames - 1)
    return [round(start + i * step, 3) for i in range(frames)]


def sheet(video, times, out):
    """Frames without the ceiling (top 38 %), 1344 px wide, two per row, left to right in time.

    No text overlay: drawtext needs fontconfig, which the Windows ffmpeg builds lack.
    """
    with tempfile.TemporaryDirectory() as tmp:
        for i, t in enumerate(times):
            ffmpeg_util.run(["-ss", f"{t:.3f}", "-i", str(video), "-map", "0:v:0", "-frames:v", "1",
                             "-vf", "crop=iw:ih*0.62:0:ih*0.38,scale=1344:-2", str(Path(tmp) / f"{i:02d}.png")])
        rows = (len(times) + 1) // 2
        ffmpeg_util.run(["-framerate", "1", "-i", str(Path(tmp) / "%02d.png"), "-vf", f"tile=2x{rows}:padding=6",
                         "-frames:v", "1", "-q:v", "3", str(out)])


def main(argv):
    if len(argv) < 3:
        sys.exit(__doc__)
    _, cands = cand_mod.read_js(argv[0])
    video_dir, out_dir = Path(argv[1]), Path(argv[2])
    frames = int(argv[3]) if len(argv) > 3 else 6
    out_dir.mkdir(parents=True, exist_ok=True)
    for c in cands:
        out = out_dir / f"{c['id']}.jpg"
        if out.exists():
            continue
        try:
            sheet(video_dir / c["video"], sample_times(c["start"], c["end"], frames), out)
        except subprocess.CalledProcessError as err:
            print(f"{c['id']}: failed ({err})", file=sys.stderr)
            continue
        print(out, flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
