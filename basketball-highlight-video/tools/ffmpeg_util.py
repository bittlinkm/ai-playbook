"""Shared helpers: time format, encoder choice, running ffmpeg."""
import re
import subprocess

_TIME = re.compile(r"^(?:(\d+):)?(?:(\d+):)?(\d+(?:\.\d+)?)$")


def parse_time(value):
    """Seconds from a number, "ss.mmm", "mm:ss" or "hh:mm:ss.mmm"."""
    if isinstance(value, (int, float)):
        seconds = float(value)
    else:
        match = _TIME.match(str(value).strip())
        if not match:
            raise ValueError(f"not a time: {value!r}")
        parts = [p for p in match.groups() if p is not None]
        seconds = 0.0
        for part in parts:
            seconds = seconds * 60 + float(part)
    if seconds < 0:
        raise ValueError(f"negative time: {value!r}")
    return round(seconds, 3)


def format_time(seconds):
    ms = round(seconds * 1000)
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"


def pick_encoder(encoder_listing):
    """h264_amf (AMD GPU) when ffmpeg lists it, else libx264."""
    return "h264_amf" if re.search(r"\sh264_amf\s", encoder_listing) else "libx264"


def video_encoder_args(encoder, qp):
    if encoder == "h264_amf":
        return ["-c:v", "h264_amf", "-quality", "quality", "-rc", "cqp", "-qp_i", str(qp), "-qp_p", str(qp + 2)]
    return ["-c:v", "libx264", "-preset", "medium", "-crf", str(qp)]


def available_encoder():
    listing = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    encoder = pick_encoder(listing)
    if encoder == "h264_amf":
        # Listed is not the same as usable: try one frame.
        probe = ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=black:s=256x256:d=0.1", "-frames:v", "1",
                 "-c:v", "h264_amf", "-f", "null", "-"]
        if subprocess.run(probe, capture_output=True).returncode != 0:
            encoder = "libx264"
    return encoder


def run(args):
    """Run ffmpeg with the given arguments (without the program name)."""
    subprocess.run(["ffmpeg", "-hide_banner", "-v", "error", "-y", *args], check=True)


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def frame_size(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                          "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True).stdout
    width, height = out.strip().splitlines()[0].split(",")[:2]
    return int(width), int(height)
