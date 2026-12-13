import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import contact_sheets  # noqa: E402
import proxy  # noqa: E402


class SheetTests(unittest.TestCase):
    def test_sample_times_spread_over_the_window(self):
        self.assertEqual(contact_sheets.sample_times(10, 20, 6), [10.0, 12.0, 14.0, 16.0, 18.0, 20.0])

    def test_sample_times_need_two_frames(self):
        with self.assertRaises(ValueError):
            contact_sheets.sample_times(10, 20, 1)


class ProxyTests(unittest.TestCase):
    def test_proxy_args_make_small_h264_with_audio(self):
        args = proxy.proxy_args(Path("A.MP4"), Path("p/A.mp4"), "libx264")
        self.assertEqual(args[args.index("-i") + 1], "A.MP4")
        # GPU decode first, it falls back to the CPU on its own.
        self.assertLess(args.index("-hwaccel"), args.index("-i"))
        self.assertIn("fps=30,scale=1280:-2", args)
        self.assertIn("0:v:0", args)
        self.assertIn("0:a:0", args)
        self.assertIn("+faststart", args)
        self.assertEqual(args[-1], str(Path("p/A.mp4")))

    def test_proxy_name(self):
        self.assertEqual(proxy.proxy_path(Path("x/A.MP4"), Path("p")), Path("p/A.mp4"))


if __name__ == "__main__":
    unittest.main()
