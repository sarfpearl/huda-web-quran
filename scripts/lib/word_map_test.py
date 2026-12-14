"""python3 -I scripts/lib/word_map_test.py — no Whisper needed."""
import os, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import word_map as wm  # noqa: E402


class WordMap(unittest.TestCase):
    def test_wlen_legacy_unchanged(self):
        # en/ta keep the old rule: Tamil block kept, punctuation dropped
        self.assertEqual(wm.wlen("Allah,", "en"), 5)
        self.assertEqual(wm.wlen("நான்", "ta"), 4)

    def test_wlen_counts_vowel_signs(self):
        # "माँगता": म ा ँ ग त ा — \w alone would drop the signs
        self.assertEqual(wm.wlen("माँगता", "hi"), 6)
        self.assertEqual(wm.wlen("(سزاوار)", "ur"), 6)

    def test_one_to_one(self):
        heard = [("Aku", 0.0, 0.2), ("berlindung", 0.2, 0.9)]
        out, ratio = wm.map_by_letters(["Aku", "berlindung"], heard, "id")
        self.assertEqual(ratio, 1.0)
        self.assertEqual(out, [["Aku", 0.0, 0.2], ["berlindung", 0.2, 0.9]])

    def test_split_and_joined_words(self):
        # Whisper heard "orang orang" for "orang-orang" and "kepadamereka" for two words
        heard = [("orang", 1.0, 1.3), ("orang", 1.3, 1.6), ("kepadamereka", 1.7, 2.5)]
        out, ratio = wm.map_by_letters(["orang-orang", "kepada", "mereka"], heard, "id")
        self.assertGreater(ratio, 0.9)
        self.assertEqual([w for w, _, _ in out], ["orang-orang", "kepada", "mereka"])
        self.assertAlmostEqual(out[0][1], 1.0)
        self.assertAlmostEqual(out[0][2], 1.6)
        self.assertTrue(1.7 <= out[1][2] <= out[2][1] + 1e-9 < 2.5)

    def test_low_match_falls_back(self):
        out, ratio = wm.map_by_letters(["abc", "def"], [("xyz", 0.0, 1.0)], "id")
        self.assertLess(ratio, wm.MIN_MATCH)
        self.assertEqual(len(out), 2)
        self.assertEqual(out[-1][2], 1.0)

    def test_monotonic_and_widen(self):
        ws = wm.widen_short([["a", 0.0, 0.5], ["کر", 0.5, 0.52], ["b", 0.52, 1.5]], 0.1)
        self.assertGreaterEqual(ws[1][2] - ws[1][1], 0.1 - 1e-9)
        for p, q in zip(ws, ws[1:]):
            self.assertLessEqual(p[2], q[1] + 1e-9)

    def test_respread_collapsed(self):
        # Whisper skipped 2.0-3.0 s and stopped at 4.0 s of a 6 s clip.
        ws = [["a", 0, 1], ["bb", 1, 2], ["cc", 2, 2], ["dd", 2, 2], ["ee", 2, 2.02], ["f", 3, 4], ["gg", 4, 4], ["hh", 4, 4]]
        out = wm.respread_collapsed(ws, "hi", 0, 6)
        self.assertEqual(out[:2], [["a", 0, 1], ["bb", 1, 2]])  # heard words kept
        self.assertEqual([w[1] for w in out[2:5]], [2, 2.333, 2.667])
        self.assertEqual(out[-1], ["hh", 5.0, 6.0])  # the tail runs to the speech end
        self.assertTrue(all(e - b >= wm.COLLAPSED for _, b, e in out))


if __name__ == "__main__":
    unittest.main()
