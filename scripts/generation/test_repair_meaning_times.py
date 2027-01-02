"""Unit tests for scripts/generation/repair-meaning-times.py (fake hearer, no audio)."""
import importlib.util
import json
import os
import tempfile
import unittest
from unittest import mock

_SCRIPT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "repair-meaning-times.py")
_SPEC = importlib.util.spec_from_file_location("repair_meaning_times", _SCRIPT_PATH)
mod = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(mod)


def _assert_monotonic(tc, orig_ws, new_ws, d=None):
    tc.assertEqual([w[0] for w in new_ws], [w[0] for w in orig_ws])
    prev = 0.0
    for _, b, e in new_ws:
        tc.assertGreaterEqual(b, prev)
        tc.assertGreaterEqual(e, b)
        prev = e
    if d is not None and new_ws:
        tc.assertLessEqual(new_ws[-1][2], d)


def _touch(path, content=b"mp3"):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(content)


def _fake_cut_wav(*args):
    out_wav = args[-1]
    with open(out_wav, "wb") as f:
        f.write(b"RIFF")
    return out_wav


class TestStuckDetection(unittest.TestCase):
    def test_ignores_short_ayahs_of_1_to_3_words(self):
        ws = [["a", 0.0, 0.5], ["b", 5.0, 6.0], ["c", 10.0, 11.0]]
        self.assertFalse(mod.is_stuck(ws, [], 15.0))
        self.assertEqual(mod.stuck_reasons(ws, [], 15.0), [])

    def test_detects_long_word_gap(self):
        ws = [["a", 0.0, 0.5], ["b", 0.5, 4.0], ["c", 4.0, 4.5], ["d", 4.5, 5.0]]
        self.assertTrue(mod.is_stuck(ws, [], 5.5))
        reasons = mod.stuck_reasons(ws, [], 5.5)
        self.assertEqual(reasons[0]["type"], "long_word")
        self.assertEqual(reasons[0]["index"], 1)

    def test_word_followed_by_4s_real_silence_is_not_stuck(self):
        ws = [["a", 0.0, 0.8], ["b", 0.8, 1.5], ["c", 5.5, 6.3], ["d", 6.3, 7.1]]
        sil = [(1.5, 5.5)]
        self.assertFalse(mod.is_stuck(ws, sil, 7.5))
        self.assertEqual(mod.stuck_reasons(ws, sil, 7.5), [])

    def test_word_held_3_5s_of_voice_is_stuck(self):
        ws = [["a", 0.0, 0.5], ["b", 0.5, 4.0], ["c", 4.4, 5.0], ["d", 5.0, 5.6]]
        sil = [(4.0, 4.4)]
        self.assertTrue(mod.is_stuck(ws, sil, 6.0))
        reasons = mod.stuck_reasons(ws, sil, 6.0)
        self.assertEqual(len(reasons), 1)
        self.assertEqual(reasons[0]["type"], "long_word")
        self.assertEqual(reasons[0]["index"], 1)
        self.assertAlmostEqual(reasons[0]["gap"], 3.5, places=3)

    def test_last_word_held_5s_is_stuck(self):
        ws = [["a", 0.0, 0.6], ["b", 0.6, 1.2], ["c", 1.2, 1.8], ["d", 1.8, 6.8]]
        self.assertTrue(mod.is_stuck(ws, [], 6.8))
        reasons = mod.stuck_reasons(ws, [], 6.8)
        self.assertEqual(len(reasons), 1)
        self.assertEqual(reasons[0]["type"], "long_word")
        self.assertEqual(reasons[0]["index"], 3)
        self.assertAlmostEqual(reasons[0]["gap"], 5.0, places=3)

    def test_last_word_followed_by_real_silence_is_not_stuck(self):
        ws = [["a", 0.0, 0.6], ["b", 0.6, 1.2], ["c", 1.2, 1.8], ["d", 1.8, 2.6]]
        sil = [(2.6, 7.0)]
        self.assertFalse(mod.is_stuck(ws, sil, 7.0))

    def test_detects_7_successive_starts_within_0_6s(self):
        ws = [[f"w{i}", round(i * 0.1, 3), round(i * 0.1 + 0.05, 3)] for i in range(7)]
        self.assertTrue(mod.is_stuck(ws, [], 1.5))
        reasons = mod.stuck_reasons(ws, [], 1.5)
        self.assertTrue(any(r["type"] == "bunch" for r in reasons))

    def test_healthy_ayah_not_stuck(self):
        ws = [[f"w{i}", i * 0.5, i * 0.5 + 0.45] for i in range(8)]
        self.assertFalse(mod.is_stuck(ws, [], 4.2))


class TestPieceCuttingAndJoining(unittest.TestCase):
    def test_cuts_at_pause_midpoints_min_6s_and_merges_short_tail(self):
        sil = [(3.0, 3.5), (6.0, 6.4), (12.5, 12.9), (18.8, 19.2)]
        pieces = mod.plan_pieces(sil, 20.0)
        # First valid midpoint >= 6s is 6.2; next >= 12.2 is 12.7; 19.0 gives 1.0s tail (< 2s) merged.
        self.assertEqual(pieces, [(0.0, 6.2), (6.2, 12.7), (12.7, 20.0)])

    def test_ignores_pauses_shorter_than_0_2s(self):
        sil = [(6.0, 6.15), (9.0, 9.3)]
        pieces = mod.plan_pieces(sil, 15.0)
        self.assertEqual(pieces, [(0.0, 9.15), (9.15, 15.0)])

    def test_offsets_added_and_clamped_when_joining(self):
        joined = mod.join_piece_words([
            (0.0, 6.2, [("alpha", 0.2, 0.8), ("beta", 1.0, 1.5)]),
            (6.2, 12.7, [("gamma", 0.3, 1.0), ("delta", 5.8, 7.0)]),
        ])
        self.assertEqual(joined, [
            ("alpha", 0.2, 0.8),
            ("beta", 1.0, 1.5),
            ("gamma", 6.5, 7.2),
            ("delta", 12.0, 12.7),
        ])


class TestEvaluateReheardAyah(unittest.TestCase):
    def test_low_match_keeps_old_times(self):
        old_ws = [
            ["alpha", 0.0, 4.0],
            ["beta", 4.0, 4.1],
            ["gamma", 4.1, 4.2],
            ["delta", 4.2, 4.5],
        ]
        bad_heard = [("zzzz", 0.1, 0.5), ("xxxx", 0.6, 1.0)]
        chosen, accepted, info = mod.evaluate_reheard_ayah(old_ws, bad_heard, [], 5.0, "bn")
        self.assertFalse(accepted)
        self.assertEqual(info["reason"], "low_match")
        self.assertEqual(chosen, old_ws)

    def test_still_stuck_keeps_old_times(self):
        old_ws = [
            ["alpha", 0.0, 4.0],
            ["beta", 4.0, 4.5],
            ["gamma", 4.5, 5.0],
            ["delta", 5.0, 5.5],
        ]
        # High match, but alpha still starts 4.0s before beta.
        heard = [("alpha", 0.0, 0.5), ("beta", 4.0, 4.5), ("gamma", 4.5, 5.0), ("delta", 5.0, 5.5)]
        chosen, accepted, info = mod.evaluate_reheard_ayah(old_ws, heard, [], 6.0, "id")
        self.assertFalse(accepted)
        self.assertEqual(info["reason"], "still_stuck")
        self.assertEqual(chosen, old_ws)

    def test_good_rehear_replaces_times_and_keeps_words(self):
        old_ws = [
            ["alpha", 0.0, 4.0],
            ["beta", 4.0, 4.2],
            ["gamma", 4.2, 4.4],
            ["delta", 4.4, 4.6],
        ]
        heard = [("alpha", 0.1, 0.9), ("beta", 1.0, 1.8), ("gamma", 1.9, 2.7), ("delta", 2.8, 3.6)]
        chosen, accepted, info = mod.evaluate_reheard_ayah(old_ws, heard, [], 4.6, "id")
        self.assertTrue(accepted)
        self.assertGreaterEqual(info["match"], 0.7)
        self.assertFalse(mod.is_stuck(chosen, [], 4.6))
        _assert_monotonic(self, old_ws, chosen, 4.6)


class TestPauseStep(unittest.TestCase):
    def test_unheard_pause_leaves_times_unchanged(self):
        ws = [["earth", 0.0, 0.8], ["and", 0.8, 1.3], ["sent", 1.6, 2.1], ["down", 2.1, 2.7]]
        targets = mod.find_pause_targets(ws, [(0.8, 1.3)], 3.0)
        self.assertEqual(len(targets), 1)
        new_ws, info = mod.apply_pause_fixes(ws, targets, {0: [("unrelated", 0.1, 0.5)]}, 3.0)
        self.assertEqual(new_ws, ws)
        self.assertEqual(len(info["unheard"]), 1)
        self.assertEqual(info["moved"], [])

    def test_check_all_pauses_reports_disagreement(self):
        ws = [["first", 0.0, 0.5], ["second", 1.22, 1.7], ["third", 1.7, 2.2], ["fourth", 2.2, 2.8]]
        # Pause ends at 1.2; "second" starts at 1.22 (within 0.15s).
        self.assertEqual(mod.find_pause_targets(ws, [(0.55, 1.2)], 3.0, check_all=False), [])
        targets = mod.find_pause_targets(ws, [(0.55, 1.2)], 3.0, check_all=True)
        self.assertEqual(len(targets), 1)
        new_ws, info = mod.apply_pause_fixes(
            ws, targets, {0: [("third", 0.3, 0.6), ("fourth", 0.6, 0.9)]}, 3.0
        )
        self.assertEqual(len(info["disagreed"]), 1)
        self.assertEqual(info["disagreed"][0]["expected_word"], "second")
        self.assertEqual(info["disagreed"][0]["heard_word"], "third")
        _assert_monotonic(self, ws, new_ws, 3.0)

    def test_pause_fix_does_not_call_delay_unanchored(self):
        ws = [["earth", 0.0, 0.8], ["and", 0.8, 1.5], ["sent", 1.5, 2.0], ["down", 2.0, 2.6]]
        targets = mod.find_pause_targets(ws, [(0.8, 1.2)], 3.0)
        with mock.patch.object(mod.refine_mod, "delay_unanchored", side_effect=AssertionError("forbidden")):
            new_ws, info = mod.apply_pause_fixes(
                ws, targets, {0: [("and", 0.3, 0.5), ("sent", 0.5, 0.8), ("down", 0.8, 1.1)]}, 3.0, [(0.8, 1.2)]
            )
        self.assertTrue(info["moved"])
        self.assertEqual(info["late"], [])
        self.assertEqual(info["undone"], [])
        _assert_monotonic(self, ws, new_ws, 3.0)

    def test_partial_hearing_late_first_word_keeps_old_times(self):
        ws = [
            ["one", 0.0, 0.8],
            ["two", 0.8, 1.2],
            ["three", 1.9, 2.2],
            ["four", 2.2, 2.5],
            ["five", 2.5, 2.9],
            ["six", 2.9, 3.4],
        ]
        sil = [(1.2, 1.5)]
        targets = mod.find_pause_targets(ws, sil, 3.6)
        self.assertEqual(len(targets), 1)
        # First 2 words ("three", "four") missed; "five" starts at 0.90 s (> 0.36 + 0.35).
        new_ws, info = mod.apply_pause_fixes(
            ws, targets, {0: [("five", 0.90, 1.20), ("six", 1.25, 1.60)]}, 3.6, sil
        )
        self.assertEqual(new_ws, ws)
        self.assertEqual(info["moved"], [])
        self.assertEqual(len(info["late"]), 1)
        self.assertEqual(info["late"][0]["first_word"], "five")

    def test_anchor_making_ayah_newly_stuck_is_undone(self):
        ws = [
            ["first", 0.0, 1.0],
            ["second", 1.0, 1.2],
            ["third", 3.3, 3.6],
            ["fourth", 3.6, 4.0],
            ["fifth", 4.0, 4.4],
            ["sixth", 4.4, 4.9],
        ]
        sil = [(1.2, 1.5), (2.5, 3.0)]
        self.assertFalse(mod.is_stuck(ws, sil, 5.5))
        targets = mod.find_pause_targets(ws, sil, 5.5)
        # Heard "sixth" right after voice start (not late), but moving it to 1.5 makes it run > 3 s.
        new_ws, info = mod.apply_pause_fixes(
            ws, targets, {0: [("sixth", 0.40, 0.80)]}, 5.5, sil
        )
        self.assertEqual(new_ws, ws)
        self.assertEqual(info["moved"], [])
        self.assertEqual(len(info["undone"]), 1)
        self.assertTrue(info["undone"][0]["new_stuck"])

    def test_anchor_creating_tiny_gap_is_undone_but_other_anchor_kept(self):
        # Pause 0 (0.21-0.52) mishears "gardens", which squeezes the four words before it into the time before it (< 0.05 s gaps).
        # Pause 1 (1.7-2.0) hears "rivers" cleanly and moves it from 2.3 to 2.0.
        ws_tight = [
            ["Indeed", 0.0, 0.1],
            ["those", 0.7, 0.75],
            ["believers", 0.75, 0.82],
            ["righteous", 0.82, 0.9],
            ["gardens", 0.9, 1.1],
            ["beneath", 1.1, 1.5],
            ["rivers", 2.3, 2.8],
        ]
        sil_tight = [(0.21, 0.52), (1.7, 2.0)]
        targets_tight = mod.find_pause_targets(ws_tight, sil_tight, 3.0)
        self.assertEqual(len(targets_tight), 2)
        new_ws, info = mod.apply_pause_fixes(
            ws_tight,
            targets_tight,
            {
                0: [("gardens", 0.38, 0.60), ("beneath", 0.62, 0.90)],
                1: [("rivers", 0.38, 0.65)],
            },
            3.0,
            sil_tight,
        )
        self.assertEqual(len(info["undone"]), 1)
        self.assertTrue(info["undone"][0]["new_tiny_gaps"])
        self.assertAlmostEqual(new_ws[1][1], 0.7, places=3)  # undone pause kept old time
        self.assertAlmostEqual(new_ws[6][1], 2.0, places=3)  # good anchor still applied
        _assert_monotonic(self, ws_tight, new_ws, 3.0)

    def test_long_words_rushed_before_a_pause_are_undone(self):
        # No gap falls under 0.05 s here, but four long words in 0.4 s cannot be said.
        ws = [
            ["Indeed", 0.0, 0.1], ["those", 0.89, 0.94], ["believers", 0.94, 1.01],
            ["righteous", 1.01, 1.09], ["gardens", 1.09, 1.29], ["beneath", 1.29, 1.69],
            ["rivers", 2.49, 2.99],
        ]
        sil = [(0.4, 0.71)]
        targets = mod.find_pause_targets(ws, sil, 3.19)
        self.assertEqual(len(targets), 1)
        new_ws, info = mod.apply_pause_fixes(
            ws, targets, {0: [("gardens", 0.38, 0.60), ("beneath", 0.62, 0.90)]}, 3.19, sil
        )
        self.assertEqual(new_ws, ws)
        self.assertEqual(info["undone"][0]["new_tiny_gaps"], [])
        self.assertTrue(info["undone"][0]["new_rushed"])

    def test_guards_skip_dashes_and_cover_the_last_words(self):
        dashed = [["below", 0.0, 0.5], ["--", 0.5, 0.5], ["heaven", 0.5, 1.0]]
        self.assertEqual(mod._tiny_gaps(dashed), set())
        words = ["Indeed", "those", "believers", "righteous", "gardens", "beneath"]
        even = [[w, i * 0.5, i * 0.5 + 0.5] for i, w in enumerate(words)]
        self.assertEqual(mod._rushed_runs(even, [], 3.0), set())
        late = [[w, b, b] for w, b in zip(words, [0.0, 0.8, 1.6, 2.4, 2.6, 2.8])]
        self.assertIn(3, mod._rushed_runs(late, [], 3.0))

    def test_check_all_pauses_does_not_move_same_word_within_0_15s(self):
        # "second" starts at 1.32, which is 0.12 s after pause end 1.2 (<= 0.15, yet > 0.1).
        ws = [["first", 0.0, 0.5], ["second", 1.32, 1.8], ["third", 1.8, 2.3], ["fourth", 2.3, 2.8]]
        sil = [(0.55, 1.2)]
        targets = mod.find_pause_targets(ws, sil, 3.0, check_all=True)
        self.assertEqual(len(targets), 1)
        self.assertTrue(targets[0]["aligned"])
        new_ws, info = mod.apply_pause_fixes(
            ws, targets, {0: [("second", 0.36, 0.70), ("third", 0.72, 1.0)]}, 3.0, sil
        )
        self.assertEqual(new_ws, ws)
        self.assertEqual(info["moved"], [])
        self.assertEqual(info["disagreed"], [])


class TestMainCLI(unittest.TestCase):
    def _setup_fixture(self, tmp):
        in_dir = os.path.join(tmp, "in")
        out_dir = os.path.join(tmp, "out")
        audio_dir = os.path.join(tmp, "audio")
        os.makedirs(in_dir)
        os.makedirs(audio_dir)
        report_path = os.path.join(tmp, "report.json")
        cache_path = os.path.join(tmp, "cache.json")

        data = {
            "0": [["Bism", 0, 0.5], ["illah", 0.5, 1.0]],
            "1": [["stay", 0, 0.4], ["same", 0.4, 0.9]],
            "2": [
                ["alpha", 0.0, 4.0],
                ["beta", 4.0, 4.2],
                ["gamma", 4.2, 4.4],
                ["delta", 4.4, 4.6],
                ["epsilon", 4.6, 5.0],
                ["zeta", 5.0, 5.5],
            ],
        }
        with open(os.path.join(in_dir, "1.json"), "w", encoding="utf-8") as f:
            json.dump(data, f, separators=(",", ":"), ensure_ascii=False)

        _touch(os.path.join(audio_dir, "001001.mp3"), b"a1")
        _touch(os.path.join(audio_dir, "001002.mp3"), b"a2")
        return in_dir, out_dir, audio_dir, report_path, cache_path, data

    def test_full_run_preserves_zero_and_untouched_caches_and_resumes(self):
        with tempfile.TemporaryDirectory() as tmp:
            in_dir, out_dir, audio_dir, report_path, cache_path, data = self._setup_fixture(tmp)

            def fake_probe(mp3):
                if mp3.endswith("001001.mp3"):
                    return 1.0, []
                return 14.0, [(6.0, 6.4)]

            hear_calls = []

            def fake_hear(wav, lang):
                hear_calls.append(os.path.basename(wav))
                if os.path.basename(wav).endswith("_000.wav"):
                    return [("alpha", 0.2, 1.6), ("beta", 2.0, 3.6), ("gamma", 4.0, 5.9)]
                return [("delta", 0.2, 2.0), ("epsilon", 2.6, 4.6), ("zeta", 5.4, 7.4)]

            with (
                mock.patch.object(mod, "_probe_audio", side_effect=fake_probe),
                mock.patch.object(mod, "_cut_piece_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_cut_pause_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_whisper_hear", side_effect=fake_hear),
            ):
                rc = mod.main([
                    "--lang", "bn",
                    "--in", in_dir,
                    "--out", out_dir,
                    "--audio", audio_dir,
                    "--report", report_path,
                    "--cache", cache_path,
                ])

            self.assertEqual(rc, 0)
            self.assertGreaterEqual(len(hear_calls), 2)

            out_path = os.path.join(out_dir, "1.json")
            with open(out_path, encoding="utf-8") as f:
                raw = f.read()
            self.assertNotIn(" ", raw)
            self.assertFalse(raw.endswith("\n"))
            out_data = json.loads(raw)

            self.assertEqual(out_data["0"], data["0"])
            self.assertEqual(out_data["1"], data["1"])
            self.assertFalse(mod.is_stuck(out_data["2"], [(6.0, 6.4)], 14.0))
            _assert_monotonic(self, data["2"], out_data["2"], 14.0)

            with open(cache_path, encoding="utf-8") as f:
                cache = json.load(f)
            self.assertTrue(all(k.startswith("bn:1:2:") for k in cache))

            # Resume skips surah already in --out without probing or hearing.
            with (
                mock.patch.object(mod, "_probe_audio", side_effect=AssertionError("should resume")),
                mock.patch.object(mod, "_whisper_hear", side_effect=AssertionError("should resume")),
            ):
                rc2 = mod.main([
                    "--lang", "bn",
                    "--in", in_dir,
                    "--out", out_dir,
                    "--audio", audio_dir,
                    "--report", report_path,
                    "--cache", cache_path,
                ])
            self.assertEqual(rc2, 0)

            # Force with warm cache does not call Whisper again.
            with (
                mock.patch.object(mod, "_probe_audio", side_effect=fake_probe),
                mock.patch.object(mod, "_cut_piece_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_cut_pause_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_whisper_hear", side_effect=AssertionError("cache hit")),
            ):
                rc3 = mod.main([
                    "--lang", "bn",
                    "--in", in_dir,
                    "--out", out_dir,
                    "--audio", audio_dir,
                    "--report", report_path,
                    "--cache", cache_path,
                    "--force",
                ])
            self.assertEqual(rc3, 0)

    def test_dry_run_never_hears_or_writes_out(self):
        with tempfile.TemporaryDirectory() as tmp:
            in_dir, out_dir, audio_dir, report_path, cache_path, _ = self._setup_fixture(tmp)

            def fake_probe(mp3):
                if mp3.endswith("001001.mp3"):
                    return 1.0, []
                return 14.0, [(6.0, 6.4)]

            with (
                mock.patch.object(mod, "_probe_audio", side_effect=fake_probe),
                mock.patch.object(mod, "_cut_piece_clip", side_effect=AssertionError("no cut")),
                mock.patch.object(mod, "_cut_pause_clip", side_effect=AssertionError("no cut")),
                mock.patch.object(mod, "_whisper_hear", side_effect=AssertionError("no hear")),
            ):
                rc = mod.main([
                    "--lang", "hi",
                    "--in", in_dir,
                    "--out", out_dir,
                    "--audio", audio_dir,
                    "--report", report_path,
                    "--cache", cache_path,
                    "--dry-run",
                ])

            self.assertEqual(rc, 0)
            self.assertFalse(os.path.exists(os.path.join(out_dir, "1.json")))
            with open(report_path, encoding="utf-8") as f:
                rep = json.load(f)
            self.assertEqual(rep["1:2"]["step_a"]["status"], "needs_work")
            self.assertEqual(rep["1:2"]["step_a"]["pieces"], 2)

    def test_ayahs_with_force_keeps_other_repaired_ayahs_in_out(self):
        with tempfile.TemporaryDirectory() as tmp:
            in_dir, out_dir, audio_dir, report_path, cache_path, data = self._setup_fixture(tmp)
            os.makedirs(out_dir, exist_ok=True)
            repaired_1 = [["stay", 0.0, 0.35], ["same", 0.35, 0.88]]
            existing_out = {
                "0": data["0"],
                "1": repaired_1,
                "2": data["2"],
            }
            out_path = os.path.join(out_dir, "1.json")
            with open(out_path, "w", encoding="utf-8") as f:
                json.dump(existing_out, f, separators=(",", ":"), ensure_ascii=False)

            def fake_probe(_mp3):
                return 14.0, [(6.0, 6.4)]

            def fake_hear(wav, _lang):
                if os.path.basename(wav).endswith("_000.wav"):
                    return [("alpha", 0.2, 1.6), ("beta", 2.0, 3.6), ("gamma", 4.0, 5.9)]
                return [("delta", 0.2, 2.0), ("epsilon", 2.6, 4.6), ("zeta", 5.4, 7.4)]

            with (
                mock.patch.object(mod, "_probe_audio", side_effect=fake_probe),
                mock.patch.object(mod, "_cut_piece_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_cut_pause_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_whisper_hear", side_effect=fake_hear),
            ):
                rc = mod.main([
                    "--lang", "bn",
                    "--in", in_dir,
                    "--out", out_dir,
                    "--audio", audio_dir,
                    "--report", report_path,
                    "--cache", cache_path,
                    "--ayahs", "1:2",
                    "--force",
                ])

            self.assertEqual(rc, 0)
            with open(out_path, encoding="utf-8") as f:
                after = json.load(f)
            self.assertEqual(after["1"], repaired_1)
            self.assertFalse(mod.is_stuck(after["2"], [(6.0, 6.4)], 14.0))

            # Full --force without --ayahs starts from --in again.
            with (
                mock.patch.object(mod, "_probe_audio", return_value=(1.0, [])),
                mock.patch.object(mod, "_cut_piece_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_cut_pause_clip", side_effect=_fake_cut_wav),
                mock.patch.object(mod, "_whisper_hear", side_effect=fake_hear),
            ):
                rc2 = mod.main([
                    "--lang", "bn",
                    "--in", in_dir,
                    "--out", out_dir,
                    "--audio", audio_dir,
                    "--report", report_path,
                    "--cache", cache_path,
                    "--force",
                ])
            self.assertEqual(rc2, 0)
            with open(out_path, encoding="utf-8") as f:
                after_full = json.load(f)
            self.assertEqual(after_full["1"], data["1"])


if __name__ == "__main__":
    unittest.main()
