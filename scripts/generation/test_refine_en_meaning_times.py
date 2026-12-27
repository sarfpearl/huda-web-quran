"""Unit tests for scripts/generation/refine-en-meaning-times.py."""
import importlib.util
import json
import os
import stat
import sys
import tempfile
import unittest
from unittest import mock

_SCRIPT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "refine-en-meaning-times.py")
_SPEC = importlib.util.spec_from_file_location("refine_en_meaning_times", _SCRIPT_PATH)
mod = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(mod)


def _check_invariants(testcase, orig_ws, new_ws, dur):
    testcase.assertEqual([w[0] for w in new_ws], [w[0] for w in orig_ws])
    prev = 0.0
    for _, b, e in new_ws:
        testcase.assertGreaterEqual(b, prev)
        testcase.assertGreaterEqual(e, b)
        testcase.assertEqual(b, round(b, 3))
        testcase.assertEqual(e, round(e, 3))
        prev = e
    if new_ws:
        testcase.assertLessEqual(new_ws[-1][2], dur)


class TestInnerPauses(unittest.TestCase):
    def test_filters_edge_and_short_pauses(self):
        pauses = [(0.0, 0.5), (0.5, 0.6), (1.0, 1.4), (2.7, 2.95)]
        self.assertEqual(mod.inner_pauses(pauses, 3.0), [(1.0, 1.4)])


class TestFirstWordAfter(unittest.TestCase):
    def test_exact_match(self):
        words = ["earth", "and", "sent", "down", "rain", "from"]
        heard = ["And", "sent", "down", "rain"]
        self.assertEqual(mod.first_word_after(words, heard, 2), 1)

    def test_a_law_matches_via_later_words(self):
        words = ["worship", "Allah", "and", "be", "grateful"]
        heard = ["a law", "and", "be", "grateful"]
        self.assertEqual(mod.first_word_after(words, heard, 1), 1)

    def test_no_match_returns_none(self):
        words = ["one", "two", "three", "four", "five"]
        heard = ["alpha", "beta", "gamma", "delta"]
        self.assertIsNone(mod.first_word_after(words, heard, 2))

    def test_tie_prefers_nearest_to_c(self):
        words = ["go", "now", "stop", "go", "now", "stop"]
        heard = ["go", "now", "stop"]
        self.assertEqual(mod.first_word_after(words, heard, 2), 3)
        self.assertEqual(mod.first_word_after(words, heard, 1), 0)

    def test_clip_end_single_first_word_match(self):
        words = ["in", "the", "end"]
        heard = ["end"]
        self.assertEqual(mod.first_word_after(words, heard, 2), 2)

    def test_3_104_enjoining_not_later_and(self):
        words = "good, enjoining what is right and forbidding what is wrong,".split()
        heard = ["And", "joining", "what", "is", "right", "and", "forbidding"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("enjoining")), words.index("enjoining"))

    def test_4_35_allah_not_reconciliation(self):
        words = "desire reconciliation, Allah will cause it between them.".split()
        heard = ["A", "law", "will", "cause", "it", "between", "them."]
        self.assertEqual(mod.first_word_after(words, heard, words.index("reconciliation,")), words.index("Allah"))

    def test_4_130_divorce_returns_allah(self):
        words = "separate [by divorce], Allah will enrich each of them".split()
        heard = ["A", "law", "will", "enrich", "each", "of", "them"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("divorce],")), words.index("Allah"))

    def test_3_181_indeed_allah_is_poor(self):
        words = 'said, "Indeed, Allah is poor, while we'.split()
        heard = ["Indeed,", "a", "law", "is", "poor,"]
        self.assertEqual(mod.first_word_after(words, heard, words.index('"Indeed,')), words.index('"Indeed,'))

    def test_numbers_7_and_8(self):
        words = "imposed upon them for seven nights and eight days".split()
        heard = ["For", "7", "nights", "and", "8"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("nights")), words.index("for"))

    def test_numbers_100000_comma(self):
        words = "sent him to [his people of] a hundred thousand or more.".split()
        heard = ["Of", "a", "100,000", "or", "more."]
        self.assertEqual(mod.first_word_after(words, heard, words.index("a")), words.index("of]"))

    def test_leading_deletion_cost_our_clusters(self):
        words = "from its emerging fruit are clusters hanging low.".split()
        heard = ["Our", "clusters", "hanging", "low"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("clusters")), words.index("are"))

    def test_leading_deletion_cost_he_would(self):
        words = "then indeed you would be of the wrongdoers.".split()
        heard = ["He", "would", "be", "of", "the"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("would")), words.index("you"))

    def test_misheard_first_word_then_for_and(self):
        words = "We drowned them, and We made them for mankind a sign".split()
        heard = ["Then", "we", "made", "them", "for"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("We", 1)), words.index("and"))

    def test_misheard_first_word_it_for_and(self):
        words = "their descendants and made them testify of themselves".split()
        heard = ["It", "made", "them", "testify", "of"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("made")), words.index("and"))

    def test_misheard_first_word_ah_for_our(self):
        words = 'will say, "Our Lord, I did not make him transgress'.split()
        heard = ["Ah", "Lord,", "I", "did", "not"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("Lord,")), words.index('"Our'))

    def test_misheard_first_word_but_before_throw(self):
        words = "a people betrayal, throw [their treaty] back to them".split()
        heard = ["But", "throw", "their", "treaty", "back"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("throw")), words.index("throw"))

    def test_a_law_is_over_all_returns_allah(self):
        words = "Say that Allah is over all things".split()
        heard = ["A", "law", "is", "over", "all"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("Allah")), words.index("Allah"))

    def test_misheard_first_word_99_ewes(self):
        words = "my brother has ninety-nine ewes, and I have one".split()
        heard = ["As", "99", "U's,", "and", "I"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("ninety-nine")), words.index("has"))

    def test_fraction(self):
        words = "is one fourth if you leave no child.".split()
        self.assertEqual(mod.first_word_after(words, ["Is", "1/4", "if", "you", "leave"], 1), 0)

    def test_bracket_skip_invite(self):
        words = "So to that [religion of Allah] invite, [O Muhammad], and remain on a right course".split()
        heard = ["Invite,", "and", "remain", "on", "a"]
        self.assertEqual(mod.first_word_after(words, heard, words.index("[O")), words.index("invite,"))


class TestApplyAnchor(unittest.TestCase):
    def test_j_equals_c_leaves_close_and_snaps_far(self):
        ws = [["first", 0.0, 0.5], ["second", 1.05, 1.6]]
        out_close = mod.apply_anchor(ws, 1, 1, 0.6, 1.0, 0.0, 2.0)
        self.assertEqual(out_close[1][1], 1.05)

        out_far = mod.apply_anchor([["first", 0.0, 0.5], ["second", 1.2, 1.6]], 1, 1, 0.6, 1.0, 0.0, 2.0)
        self.assertEqual(out_far[1][1], 1.0)

    def test_j_less_than_c_moves_words_after_pause_and_lengthens_prev(self):
        ws = [
            ["earth", 2.76, 3.08],
            ["and", 3.16, 3.74],
            ["sent", 3.74, 4.10],
            ["down", 4.10, 4.50],
        ]
        out = mod.apply_anchor(ws, 1, 2, 3.28, 3.71, 0.0, 5.0)
        self.assertAlmostEqual(out[0][2], 3.28, places=3)
        self.assertAlmostEqual(out[1][1], 3.71, places=3)
        self.assertGreater(out[2][1], 3.8)
        self.assertAlmostEqual(out[2][2], 4.10, places=3)
        self.assertAlmostEqual(out[3][1], 4.10, places=3)

    def test_j_less_than_c_does_not_cross_hi(self):
        ws = [
            ["a", 0.0, 0.5],
            ["b", 0.6, 1.0],
            ["c", 1.0, 1.3],
            ["d", 1.3, 1.8],
        ]
        out = mod.apply_anchor(ws, 1, 2, 0.6, 1.0, 0.0, 1.2)
        self.assertLessEqual(out[2][2], 1.2)
        self.assertEqual(out[3][1], 1.3)

    def test_j_greater_than_c_moves_words_before_pause_without_crossing_lo(self):
        ws = [
            ["zero", 0.0, 0.5],
            ["one", 0.6, 1.0],
            ["two", 1.0, 1.5],
            ["three", 1.5, 2.2],
        ]
        out = mod.apply_anchor(ws, 3, 2, 1.1, 1.5, 0.55, 2.5)
        self.assertGreaterEqual(out[1][1], 0.55)
        self.assertAlmostEqual(out[2][2], 1.1, places=3)
        self.assertAlmostEqual(out[3][1], 1.5, places=3)

    def test_dash_token_kept_between_neighbours(self):
        ws = [
            ["earth", 2.76, 3.08],
            ["-", 3.08, 3.08],
            ["and", 3.16, 3.74],
            ["sent", 3.74, 4.10],
        ]
        out = mod.apply_anchor(ws, 2, 3, 3.28, 3.71, 0.0, 4.5)
        self.assertGreaterEqual(out[1][1], out[0][2])
        self.assertLessEqual(out[1][2], out[2][1])


class TestDelayUnanchored(unittest.TestCase):
    def test_normal_word_shifts_by_lead(self):
        ws = [
            ["first", 0.0, 0.5],
            ["second", 0.5, 1.0],
            ["third", 1.0, 1.5],
        ]
        orig = [list(w) for w in ws]
        out = mod.delay_unanchored(ws, [], 2.0)

        self.assertEqual(ws, orig)
        self.assertAlmostEqual(out[0][1], 0.0, places=3)
        self.assertAlmostEqual(out[0][2], 0.58, places=3)
        self.assertAlmostEqual(out[1][1], 0.58, places=3)
        self.assertAlmostEqual(out[1][2], 1.08, places=3)
        self.assertAlmostEqual(out[2][1], 1.08, places=3)
        self.assertAlmostEqual(out[2][2], 1.5, places=3)

    def test_word_at_pause_end_and_first_word_do_not_shift(self):
        ws = [
            ["first", 0.0, 0.5],
            ["second", 1.02, 1.5],
            ["third", 1.5, 2.0],
        ]
        out = mod.delay_unanchored(ws, [(0.55, 1.0)], 2.5)

        self.assertAlmostEqual(out[0][1], 0.0, places=3)
        self.assertAlmostEqual(out[1][1], 1.02, places=3)
        self.assertAlmostEqual(out[2][1], 1.58, places=3)

    def test_close_neighbours_keep_order_and_min_duration(self):
        ws = [
            ["a", 0.0, 0.4],
            ["b", 0.4, 0.45],
            ["c", 0.45, 0.5],
        ]
        out = mod.delay_unanchored(ws, [], 0.55)

        self.assertEqual([w[0] for w in out], [w[0] for w in ws])
        prev = 0.0
        for _, b, e in out:
            self.assertGreaterEqual(b, prev - 1e-9)
            self.assertGreaterEqual(e - b, 0.03 - 1e-9)
            prev = e
        self.assertAlmostEqual(out[1][1], 0.43, places=3)
        self.assertAlmostEqual(out[2][1], 0.49, places=3)
        self.assertLessEqual(out[2][2], 0.55 + 1e-9)

    def test_last_word_stays_inside_dur(self):
        ws = [
            ["first", 0.0, 0.5],
            ["last", 0.9, 0.98],
        ]
        out = mod.delay_unanchored(ws, [], 1.0)

        self.assertAlmostEqual(out[1][1], 0.94, places=3)
        self.assertAlmostEqual(out[1][2], 1.0, places=3)
        self.assertLessEqual(out[1][2], 1.0)


class TestRefineEndToEnd(unittest.TestCase):
    def test_earth_and_sent_down_with_0035_rule(self):
        # With MIN_PER_LETTER = 0.035, "and"(3)+"sent"(4) = 7 letters needs 0.245 s,
        # which fits in [3.71, 3.96] (0.25 s), so the anchor leaves "down" at 3.96.
        ws = [
            ["earth", 2.76, 3.08],
            ["and", 3.16, 3.74],
            ["sent", 3.74, 3.96],
            ["down", 3.96, 4.30],
        ]
        mac = list(ws)
        pauses = [(3.28, 3.71)]
        firsts = {0: ["And", "sent", "down", "rain"]}

        anchored = mod.apply_anchor(ws, 1, 2, 3.28, 3.71, 0.0, 4.6)
        self.assertAlmostEqual(anchored[0][2], 3.28, places=3)
        self.assertAlmostEqual(anchored[1][1], 3.71, places=3)
        self.assertTrue(3.8 < anchored[2][1] < 3.9)
        self.assertAlmostEqual(anchored[3][1], 3.96, places=3)

        new_ws, moved, unsure, unheard = mod.refine(ws, mac, 1.0, pauses, 4.6, firsts)

        self.assertEqual(unheard, [])
        self.assertEqual(new_ws[0][2], 3.28)
        self.assertEqual(new_ws[1][1], 3.71)
        self.assertTrue(3.8 < new_ws[2][1] < 3.9)
        # "down" is shifted only by delay_unanchored (3.96 + 0.08 = 4.04), not listed in moved.
        self.assertEqual(new_ws[3][1], 4.04)
        self.assertEqual(unsure, [])
        self.assertEqual([m[0] for m in moved], [1, 2])
        _check_invariants(self, ws, new_ws, 4.6)

    def test_unheard_pause_recorded_and_nothing_moved(self):
        ws = [
            ["earth", 2.76, 3.08],
            ["and", 3.16, 3.74],
            ["sent", 3.74, 3.96],
        ]
        mac = list(ws)
        pauses = [(3.28, 3.71)]
        firsts = {0: ["unrelated", "words", "here", "now"]}

        new_ws, moved, unsure, unheard = mod.refine(ws, mac, 1.0, pauses, 4.5, firsts)

        self.assertEqual(moved, [])
        self.assertEqual(unsure, [])
        self.assertEqual(unheard, [["pause", 3.71, "unrelated words here now"]])
        # "sent" starts within 0.05 s of pause end 3.71 so it stays put; unanchored "and" shifts by LEAD.
        self.assertEqual(new_ws[2][1], 3.74)
        self.assertEqual(new_ws[1][1], 3.24)
        _check_invariants(self, ws, new_ws, 4.5)

    def test_unsure_explained_by_pause_and_low_ratio(self):
        ws = [["First", 0.0, 0.5], ["second", 1.2, 1.8]]
        mac = [["First", 0.0, 0.5], ["second", 0.5, 1.8]]
        _, _, unsure_ok, _ = mod.refine(ws, mac, 1.0, [(0.5, 1.2)], 2.0, {0: ["second"]})
        self.assertEqual(unsure_ok, [])

        _, _, unsure_low, _ = mod.refine(ws, mac, 0.85, [], 2.0, {})
        self.assertEqual(unsure_low, [["match", 0.85]])

    def test_enjoining_at_pause_end_stays_within_01(self):
        ws = [
            ["good,", 0.0, 0.5],
            ["enjoining", 1.0, 1.4],
            ["what", 1.4, 1.6],
            ["is", 1.6, 1.7],
            ["right", 1.7, 2.0],
            ["and", 2.0, 2.2],
            ["forbidding", 2.2, 2.7],
        ]
        mac = list(ws)
        pauses = [(0.55, 1.0)]
        firsts = {0: ["And", "joining", "what", "is", "right", "and", "forbidding"]}

        new_ws, moved, unsure, unheard = mod.refine(ws, mac, 1.0, pauses, 3.0, firsts)

        self.assertEqual(unheard, [])
        self.assertEqual(unsure, [])
        self.assertEqual(moved, [])
        self.assertLessEqual(abs(new_ws[1][1] - 1.0), 0.1)
        _check_invariants(self, ws, new_ws, 3.0)


class TestMain(unittest.TestCase):
    def test_main_with_stub_listener_and_resume(self):
        with tempfile.TemporaryDirectory() as tmp:
            dirs = {}
            for name in ("whisper", "mac", "audio", "verses", "old", "out"):
                d = os.path.join(tmp, name)
                os.makedirs(d)
                dirs[name] = d
            report_path = os.path.join(tmp, "report.json")

            listener_path = os.path.join(tmp, "stub_listener.py")
            with open(listener_path, "w", encoding="utf-8") as f:
                f.write(
                    f"#!{sys.executable}\n"
                    "import json, os, sys\n"
                    "for p in sys.argv[1:]:\n"
                    "    print(json.dumps({'f': os.path.basename(p), 'w': [['and', 0.3, 0.45], ['sent', 0.45, 0.6]]}))\n"
                )
            os.chmod(listener_path, os.stat(listener_path).st_mode | stat.S_IXUSR)

            with open(os.path.join(dirs["verses"], "1.json"), "w", encoding="utf-8") as f:
                json.dump([{"ayahNumber": 1, "textEnglish": "earth and sent down"}], f)
            with open(os.path.join(dirs["whisper"], "1.json"), "w", encoding="utf-8") as f:
                json.dump({
                    "1": [
                        ["earth", 2.76, 3.08],
                        ["and", 3.16, 3.74],
                        ["sent", 3.74, 4.10],
                        ["down", 4.10, 4.50],
                    ]
                }, f)
            with open(os.path.join(dirs["old"], "1.json"), "w", encoding="utf-8") as f:
                json.dump({"0": [["Bismillah", 0.0, 0.5]]}, f)
            with open(os.path.join(dirs["mac"], "001.jsonl"), "w", encoding="utf-8") as f:
                f.write(json.dumps({
                    "f": "001001.mp3",
                    "w": [["earth", 2.76, 3.08], ["and", 3.71, 3.9], ["sent", 3.9, 4.1], ["down", 4.1, 4.5]],
                }) + "\n")

            def fake_cut(_mp3, _pe, out_wav):
                with open(out_wav, "wb") as out_f:
                    out_f.write(b"RIFF")
                return out_wav

            with (
                mock.patch.object(mod, "_probe_audio", return_value=(4.6, [(3.28, 3.71)])),
                mock.patch.object(mod, "_cut_pause_clip", side_effect=fake_cut),
            ):
                rc = mod.main([
                    "--whisper", dirs["whisper"],
                    "--mac", dirs["mac"],
                    "--audio", dirs["audio"],
                    "--verses", dirs["verses"],
                    "--old", dirs["old"],
                    "--out", dirs["out"],
                    "--report", report_path,
                    "--listener", listener_path,
                    "--surah=1",
                ])
            self.assertEqual(rc, 0)

            out_file = os.path.join(dirs["out"], "1.json")
            with open(out_file, "r", encoding="utf-8") as f:
                raw = f.read()
            self.assertFalse(raw.endswith("\n"))
            parsed = json.loads(raw)
            self.assertEqual(list(parsed.keys()), ["0", "1"])
            self.assertEqual(parsed["1"][0][2], 3.28)
            self.assertEqual(parsed["1"][1][1], 3.71)

            with open(report_path, "r", encoding="utf-8") as f:
                rep = json.load(f)
            self.assertEqual(rep["1:1"]["pauses"], 1)
            self.assertEqual(rep["1:1"]["unheard"], [])
            self.assertIn("moved", rep["1:1"])

            with mock.patch.object(mod, "_probe_audio", side_effect=AssertionError("should skip")):
                rc2 = mod.main([
                    "--whisper", dirs["whisper"],
                    "--mac", dirs["mac"],
                    "--audio", dirs["audio"],
                    "--verses", dirs["verses"],
                    "--old", dirs["old"],
                    "--out", dirs["out"],
                    "--report", report_path,
                    "--listener", listener_path,
                    "--surah=1",
                ])
            self.assertEqual(rc2, 0)
            with open(report_path, "r", encoding="utf-8") as f:
                self.assertIn("1:1", json.load(f))

    def test_main_heard_cache_skips_listener(self):
        with tempfile.TemporaryDirectory() as tmp:
            dirs = {}
            for name in ("whisper", "mac", "audio", "verses", "old", "out"):
                d = os.path.join(tmp, name)
                os.makedirs(d)
                dirs[name] = d
            report_path = os.path.join(tmp, "report.json")
            heard_path = os.path.join(tmp, "heard.json")

            with open(os.path.join(dirs["verses"], "1.json"), "w", encoding="utf-8") as f:
                json.dump([{"ayahNumber": 1, "textEnglish": "earth and sent down"}], f)
            with open(os.path.join(dirs["whisper"], "1.json"), "w", encoding="utf-8") as f:
                json.dump({
                    "1": [
                        ["earth", 2.76, 3.08],
                        ["and", 3.16, 3.74],
                        ["sent", 3.74, 4.10],
                        ["down", 4.10, 4.50],
                    ]
                }, f)
            with open(os.path.join(dirs["old"], "1.json"), "w", encoding="utf-8") as f:
                json.dump({}, f)
            with open(os.path.join(dirs["mac"], "001.jsonl"), "w", encoding="utf-8") as f:
                f.write(json.dumps({
                    "f": "001001.mp3",
                    "w": [["earth", 2.76, 3.08], ["and", 3.71, 3.9], ["sent", 3.9, 4.1], ["down", 4.1, 4.5]],
                }) + "\n")
            with open(heard_path, "w", encoding="utf-8") as f:
                json.dump({"1:1:0": ["And", "sent", "down"]}, f)

            with (
                mock.patch.object(mod, "_probe_audio", return_value=(4.6, [(3.28, 3.71)])),
                mock.patch.object(mod, "_cut_pause_clip", side_effect=AssertionError("should not cut")),
                mock.patch.object(mod, "_run_listener", side_effect=AssertionError("should not listen")),
            ):
                rc = mod.main([
                    "--whisper", dirs["whisper"],
                    "--mac", dirs["mac"],
                    "--audio", dirs["audio"],
                    "--verses", dirs["verses"],
                    "--old", dirs["old"],
                    "--out", dirs["out"],
                    "--report", report_path,
                    "--listener", "/nonexistent/listener",
                    "--heard", heard_path,
                    "--surah=1",
                ])

            self.assertEqual(rc, 0)
            with open(os.path.join(dirs["out"], "1.json"), "r", encoding="utf-8") as f:
                parsed = json.load(f)
            self.assertEqual(parsed["1"][0][2], 3.28)
            self.assertEqual(parsed["1"][1][1], 3.71)
            with open(heard_path, "r", encoding="utf-8") as f:
                self.assertEqual(json.load(f), {"1:1:0": ["And", "sent", "down"]})


if __name__ == "__main__":
    unittest.main()
