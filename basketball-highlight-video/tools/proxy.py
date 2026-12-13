"""Make small H.264 proxies for browser playback and review.

Usage: python proxy.py <out-dir> <video>...
"""
import sys
from pathlib import Path

import ffmpeg_util


def proxy_path(video, out_dir):
    return Path(out_dir) / (Path(video).stem + ".mp4")


def proxy_args(video, out, encoder):
    return ["-hwaccel", "d3d11va", "-i", str(video), "-map", "0:v:0", "-map", "0:a:0", "-vf", "fps=30,scale=1280:-2",
            *ffmpeg_util.video_encoder_args(encoder, qp=26), "-c:a", "aac", "-b:a", "128k",
            "-movflags", "+faststart", str(out)]


def main(argv):
    if len(argv) < 2:
        sys.exit(__doc__)
    out_dir = Path(argv[0])
    out_dir.mkdir(parents=True, exist_ok=True)
    encoder = ffmpeg_util.available_encoder()
    for video in argv[1:]:
        out = proxy_path(video, out_dir)
        if out.exists():
            print(f"skip, exists: {out}")
            continue
        print(f"{video} -> {out} ({encoder})", flush=True)
        tmp = out.with_suffix(".part.mp4")
        ffmpeg_util.run(proxy_args(video, tmp, encoder))
        tmp.replace(out)


if __name__ == "__main__":
    main(sys.argv[1:])
