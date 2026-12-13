import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import ffmpeg_util  # noqa: E402


class TimeTests(unittest.TestCase):
    def test_parse_accepts_hms_ms_and_numbers(self):
        self.assertEqual(ffmpeg_util.parse_time("01:02:03.500"), 3723.5)
        self.assertEqual(ffmpeg_util.parse_time("02:03"), 123.0)
        self.assertEqual(ffmpeg_util.parse_time("12.25"), 12.25)
        self.assertEqual(ffmpeg_util.parse_time(7), 7.0)

    def test_parse_rejects_garbage(self):
        with self.assertRaises(ValueError):
            ffmpeg_util.parse_time("abc")
        with self.assertRaises(ValueError):
            ffmpeg_util.parse_time("-3")

    def test_format_round_trips(self):
        self.assertEqual(ffmpeg_util.format_time(3723.5), "01:02:03.500")
        self.assertEqual(ffmpeg_util.format_time(0), "00:00:00.000")
        self.assertEqual(ffmpeg_util.parse_time(ffmpeg_util.format_time(59.999)), 59.999)


class EncoderTests(unittest.TestCase):
    def test_prefers_amf_when_listed(self):
        listing = " V....D h264_amf             AMD AMF H.264 Encoder\n V....D libx264 ..."
        self.assertEqual(ffmpeg_util.pick_encoder(listing), "h264_amf")

    def test_falls_back_to_libx264(self):
        self.assertEqual(ffmpeg_util.pick_encoder(" V....D libx264 libx264 H.264"), "libx264")

    def test_encoder_args_carry_quality(self):
        amf = ffmpeg_util.video_encoder_args("h264_amf", qp=20)
        self.assertEqual(amf[:2], ["-c:v", "h264_amf"])
        self.assertIn("20", amf)
        x264 = ffmpeg_util.video_encoder_args("libx264", qp=20)
        self.assertEqual(x264[:2], ["-c:v", "libx264"])
        self.assertIn("-crf", x264)
        self.assertIn("20", x264)


if __name__ == "__main__":
    unittest.main()
