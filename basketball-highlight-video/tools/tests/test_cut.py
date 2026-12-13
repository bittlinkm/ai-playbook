import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import cut  # noqa: E402


class FocusTests(unittest.TestCase):
    def test_full_frame_is_scaled(self):
        self.assertEqual(cut.focus_filter("ganz", 2688, 1512), "scale=1920:1080")

    def test_sides_crop_bottom_aligned_without_upscaling(self):
        self.assertEqual(cut.focus_filter("links", 2688, 1512), "crop=1920:1080:0:432")
        self.assertEqual(cut.focus_filter("mitte", 2688, 1512), "crop=1920:1080:384:432")
        self.assertEqual(cut.focus_filter("rechts", 2688, 1512), "crop=1920:1080:768:432")

    def test_unknown_focus_fails(self):
        with self.assertRaises(ValueError):
            cut.focus_filter("oben", 2688, 1512)


class ClipTests(unittest.TestCase):
    def clip(self, **kw):
        base = {"video": "A.MP4", "start": 100.0, "end": 112.5, "focus": "links"}
        base.update(kw)
        return base

    def test_clip_args_cut_precisely_from_the_original(self):
        args = cut.clip_args(self.clip(), Path("src"), Path("out/001.mp4"), "libx264", 2688, 1512)
        self.assertEqual(args[args.index("-ss") + 1], "00:01:40.000")
        self.assertLess(args.index("-ss"), args.index("-i"))
        self.assertEqual(args[args.index("-i") + 1], str(Path("src") / "A.MP4"))
        self.assertEqual(args[args.index("-t") + 1], "12.500")
        self.assertIn("crop=1920:1080:0:432", args[args.index("-vf") + 1])
        self.assertIn("afade=t=out:st=12.300:d=0.2", args[args.index("-af") + 1])
        self.assertEqual(args[-1], str(Path("out/001.mp4")))

    def test_muted_clip_keeps_a_silent_audio_track(self):
        # concat with -c copy needs the same streams in every clip.
        args = cut.clip_args(self.clip(mute=True), Path("src"), Path("o.mp4"), "libx264", 2688, 1512)
        self.assertIn("0:a:0", args)
        self.assertTrue(args[args.index("-af") + 1].startswith("volume=0"))

    def test_mute_defaults_to_off_and_must_be_a_flag(self):
        self.assertIs(cut.validate([self.clip()])[0]["mute"], False)
        with self.assertRaises(ValueError):
            cut.validate([self.clip(mute="ja")])

    def test_validate_rejects_bad_clips(self):
        with self.assertRaises(ValueError):
            cut.validate([self.clip(end=100.0)])
        with self.assertRaises(ValueError):
            cut.validate([self.clip(focus="oben")])
        with self.assertRaises(ValueError):
            cut.validate([])

    def test_validate_sorts_chronologically_and_parses_times(self):
        clips = cut.validate([self.clip(video="B.MP4", start=5, end=9), self.clip(start="00:01:00", end="00:01:10")])
        self.assertEqual([(c["video"], c["start"]) for c in clips], [("A.MP4", 60.0), ("B.MP4", 5.0)])

    def test_focus_defaults_to_full_frame(self):
        clip = self.clip()
        del clip["focus"]
        self.assertEqual(cut.validate([clip])[0]["focus"], "ganz")


class LoadTests(unittest.TestCase):
    def test_reads_files_with_a_bom(self):
        # Windows tools (PowerShell, Notepad) like to write one.
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "highlights.json"
            path.write_text('{"clips": [{"video": "A.MP4", "start": 1, "end": 2}]}', encoding="utf-8-sig")
            self.assertEqual(cut.load_clips(path)[0]["end"], 2.0)


class ConcatTests(unittest.TestCase):
    def test_concat_list_quotes_paths(self):
        text = cut.concat_list([Path("C:/x/001.mp4"), Path("C:/x/it's.mp4")])
        self.assertEqual(text, "file 'C:/x/001.mp4'\nfile 'C:/x/it'\\''s.mp4'\n")


if __name__ == "__main__":
    unittest.main()
