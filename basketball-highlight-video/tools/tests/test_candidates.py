import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import candidates  # noqa: E402

STEP = 0.25


def signal(seconds, bursts, base=100.0, loud=2000.0):
    """RMS series with a steady floor and loud bursts at the given seconds."""
    values = [base] * int(seconds / STEP)
    for t in bursts:
        i = int(t / STEP)
        values[i] = loud
        values[i + 1] = loud * 0.8
    return values


class RmsTests(unittest.TestCase):
    def test_rms_per_step(self):
        samples = [100, -100] * 4 + [0] * 8  # rate 8, step 1 s -> two blocks
        self.assertEqual(candidates.rms_series(samples, rate=8, step=1.0), [100.0, 0.0])


class PeakTests(unittest.TestCase):
    def test_finds_each_burst_once(self):
        peaks = candidates.find_peaks(signal(300, [40, 120, 250]), step=STEP)
        self.assertEqual([round(p) for p in peaks], [40, 120, 250])

    def test_min_gap_keeps_the_louder_one(self):
        values = signal(200, [50, 53])
        values[int(53 / STEP)] = 5000.0
        peaks = candidates.find_peaks(values, step=STEP, min_gap=8)
        self.assertEqual([round(p) for p in peaks], [53])

    def test_quiet_signal_has_no_peaks(self):
        self.assertEqual(candidates.find_peaks(signal(200, []), step=STEP), [])


class WindowTests(unittest.TestCase):
    def test_windows_are_clamped_to_the_video(self):
        self.assertEqual(candidates.windows([4, 100, 299], duration=300), [(0, 7), (90, 103), (289, 300)])

    def test_overlapping_windows_merge(self):
        self.assertEqual(candidates.windows([100, 108], duration=300), [(90, 111)])


class OutputTests(unittest.TestCase):
    def test_writes_js_the_marker_page_can_load(self):
        videos = [{"video": "A.MP4", "proxy": "../proxies/A.mp4", "duration": 300.0}]
        cands = [{"id": "A-001", "video": "A.MP4", "start": 90.0, "end": 103.0, "peak": 100.0, "score": 9.5, "spieler": "?", "note": ""}]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "candidates.js"
            candidates.write_js(path, videos, cands)
            text = path.read_text(encoding="utf-8")
            self.assertEqual(candidates.read_js(path), (videos, cands))
        self.assertIn("window.VIDEOS = ", text)
        self.assertIn("window.CANDIDATES = [\n", text)
        # One candidate per line, so a reviewer can edit single lines.
        self.assertIn('\n  {"id": "A-001"', text)
        json.loads(text.split("window.CANDIDATES = ")[1].rstrip().rstrip(";"))


if __name__ == "__main__":
    unittest.main()
