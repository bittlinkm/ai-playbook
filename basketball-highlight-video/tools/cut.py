"""Cut the marked clips from the originals and join them into one video.

Usage: python cut.py <highlights.json> <video-dir> <out.mp4>

highlights.json: {"clips": [{"video": "A.MP4", "start": 12.5, "end": "00:00:30", "focus": "ganz|links|mitte|rechts",
                             "mute": false}]}
"""
import json
import sys
import tempfile
from pathlib import Path

import ffmpeg_util

OUT_W, OUT_H = 1920, 1080
FOCI = ("ganz", "links", "mitte", "rechts")
FADE = 0.2


def focus_filter(focus, width, height):
    if focus == "ganz":
        return f"scale={OUT_W}:{OUT_H}"
    if focus not in FOCI:
        raise ValueError(f"unknown focus: {focus!r}, use one of {FOCI}")
    x = {"links": 0, "mitte": (width - OUT_W) // 2, "rechts": width - OUT_W}[focus]
    # Bottom-aligned: the court is in the lower part, the ceiling goes.
    return f"crop={OUT_W}:{OUT_H}:{x}:{height - OUT_H}"


def validate(clips):
    if not clips:
        raise ValueError("no clips")
    out = []
    for n, raw in enumerate(clips, start=1):
        clip = dict(raw)
        clip["start"] = ffmpeg_util.parse_time(clip["start"])
        clip["end"] = ffmpeg_util.parse_time(clip["end"])
        clip.setdefault("focus", "ganz")
        clip.setdefault("mute", False)
        if not isinstance(clip["mute"], bool):
            raise ValueError(f"clip {n}: mute must be true or false")
        if clip["end"] <= clip["start"]:
            raise ValueError(f"clip {n}: end {clip['end']} is not after start {clip['start']}")
        if clip["focus"] not in FOCI:
            raise ValueError(f"clip {n}: unknown focus {clip['focus']!r}")
        out.append(clip)
    return sorted(out, key=lambda c: (c["video"], c["start"]))


def load_clips(path):
    return validate(json.loads(Path(path).read_text(encoding="utf-8-sig"))["clips"])


def clip_args(clip, video_dir, out, encoder, width, height):
    length = clip["end"] - clip["start"]
    fades = f"afade=t=in:d={FADE},afade=t=out:st={length - FADE:.3f}:d={FADE}"
    # Muted clips keep a silent track, so concat can copy all clips alike.
    audio = "volume=0" if clip.get("mute") else fades
    return ["-ss", ffmpeg_util.format_time(clip["start"]), "-i", str(Path(video_dir) / clip["video"]),
            "-t", f"{length:.3f}", "-map", "0:v:0", "-map", "0:a:0",
            "-vf", focus_filter(clip["focus"], width, height) + ",setsar=1,format=yuv420p",
            "-af", audio,
            *ffmpeg_util.video_encoder_args(encoder, qp=20), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-write_tmcd", "0", str(out)]


def concat_list(paths):
    return "".join("file '" + Path(p).as_posix().replace("'", "'\\''") + "'\n" for p in paths)


def main(argv):
    if len(argv) != 3:
        sys.exit(__doc__)
    clips = load_clips(argv[0])
    video_dir, out = Path(argv[1]), Path(argv[2])
    out.parent.mkdir(parents=True, exist_ok=True)
    encoder = ffmpeg_util.available_encoder()
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        parts = []
        for n, clip in enumerate(clips, start=1):
            part = Path(tmp) / f"{n:03d}.mp4"
            width, height = ffmpeg_util.frame_size(video_dir / clip["video"])
            mute = " ohne Ton" if clip["mute"] else ""
            print(f"{n}/{len(clips)} {clip['video']} {ffmpeg_util.format_time(clip['start'])} {clip['focus']}{mute}", flush=True)
            ffmpeg_util.run(clip_args(clip, video_dir, part, encoder, width, height))
            parts.append(part.resolve())
        listing = Path(tmp) / "list.txt"
        listing.write_text(concat_list(parts), encoding="utf-8")
        ffmpeg_util.run(["-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", "-movflags", "+faststart", str(out)])
    total = sum(c["end"] - c["start"] for c in clips)
    print(f"{out}: {len(clips)} clips, {total:.1f} s")


if __name__ == "__main__":
    main(sys.argv[1:])
