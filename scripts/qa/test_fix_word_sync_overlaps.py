import importlib.util
import io
import json
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parent / "fix-word-sync-overlaps.py"


def load_module():
    spec = importlib.util.spec_from_file_location("fix_word_sync_overlaps", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def make_verse(ayah, start, end):
    return {
        "ayahNumber": ayah,
        "timestampFromSec": start,
        "timestampToSec": end,
        "durationSec": round(end - start, 2),
        "segments": [{"wordIndex": 0, "startSec": start, "endSec": end}],
    }


class TestFixWordSyncOverlaps(unittest.TestCase):
    def setUp(self):
        self.mod = load_module()
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.timings = root / "timings"
        self.audit = root / "audit"
        self.reciter_dir = self.timings / "rec1"
        self.reciter_dir.mkdir(parents=True)
        self.audit.mkdir(parents=True)
        self.path = self.reciter_dir / "1.json"

        self.base_data = {
            "verseTimings": [
                make_verse(1, 0.0, 2.0),
                make_verse(2, 2.0, 4.0),
                make_verse(3, 4.0, 6.0),
            ],
            "repairs": [],
        }

    def run_main(self, argv, git_output=None, git_error=None):
        calls = []

        def fake_check_output(cmd, cwd=None):
            calls.append((cmd, cwd))
            if git_error is not None:
                raise git_error
            return git_output

        buf = io.StringIO()
        with (
            patch.object(self.mod, "TIMINGS", self.timings),
            patch.object(self.mod, "AUDIT", self.audit),
            patch.object(subprocess, "check_output", side_effect=fake_check_output),
            patch.object(sys, "argv", ["fix-word-sync-overlaps.py", *argv]),
            redirect_stdout(buf),
        ):
            self.mod.main()
        return buf.getvalue(), calls

    def test_revert_restores_base_ayah_and_drops_only_its_note(self):
        current = {
            "verseTimings": [
                make_verse(1, 0.0, 2.1),
                make_verse(2, 2.3, 4.0),
                make_verse(3, 4.2, 6.0),
            ],
            "repairs": [
                {"kind": "word-sync-ayah", "ayah": 1, "detail": "keep other ayah"},
                {"kind": "word-sync-ayah", "ayah": 2, "detail": "drop this"},
                {"kind": "other-repair", "ayah": 2, "detail": "keep other kind"},
            ],
        }
        self.path.write_text(json.dumps(current))

        out, calls = self.run_main(
            ["--revert=rec1/1/2"],
            git_output=json.dumps(self.base_data).encode(),
        )

        self.assertIn("reverted rec1/1/2", out)
        self.assertEqual(len(calls), 1)
        self.assertEqual(
            calls[0][0],
            ["git", "show", f"{self.mod.DEFAULT_BASE}:public/data/quran-timings/rec1/1.json"],
        )

        saved = json.loads(self.path.read_text())
        self.assertEqual(saved["verseTimings"][0], current["verseTimings"][0])
        self.assertEqual(saved["verseTimings"][1], self.base_data["verseTimings"][1])
        self.assertEqual(saved["verseTimings"][2], current["verseTimings"][2])
        self.assertEqual(
            saved["repairs"],
            [
                {"kind": "word-sync-ayah", "ayah": 1, "detail": "keep other ayah"},
                {"kind": "other-repair", "ayah": 2, "detail": "keep other kind"},
            ],
        )

    def test_revert_equal_to_base_is_not_reverted_and_keeps_notes(self):
        current = {
            "verseTimings": [
                make_verse(1, 0.0, 2.0),
                make_verse(2, 2.0, 4.0),
                make_verse(3, 4.0, 6.0),
            ],
            "repairs": [
                {"kind": "word-sync-ayah", "ayah": 2, "detail": "keep me"},
            ],
        }
        original_text = json.dumps(current)
        self.path.write_text(original_text)

        out, _ = self.run_main(
            ["--revert=rec1/1/2", "--base=abc1234"],
            git_output=json.dumps(self.base_data).encode(),
        )

        self.assertIn("NOT REVERTED rec1/1/2:", out)
        self.assertEqual(self.path.read_text(), original_text)

    def test_revert_missing_base_ayah_is_not_reverted_and_keeps_notes(self):
        current = {
            "verseTimings": [make_verse(2, 2.3, 4.0)],
            "repairs": [{"kind": "word-sync-ayah", "ayah": 2, "detail": "keep me"}],
        }
        original_text = json.dumps(current)
        self.path.write_text(original_text)

        out, _ = self.run_main(
            ["--revert=rec1/1/2"],
            git_output=json.dumps({"verseTimings": []}).encode(),
        )

        self.assertIn("NOT REVERTED rec1/1/2:", out)
        self.assertEqual(self.path.read_text(), original_text)

    def test_revert_git_error_is_not_reverted_and_keeps_notes(self):
        current = {
            "verseTimings": [make_verse(2, 2.3, 4.0)],
            "repairs": [{"kind": "word-sync-ayah", "ayah": 2, "detail": "keep me"}],
        }
        original_text = json.dumps(current)
        self.path.write_text(original_text)

        out, _ = self.run_main(
            ["--revert=rec1/1/2"],
            git_error=subprocess.CalledProcessError(128, ["git", "show"]),
        )

        self.assertIn("NOT REVERTED rec1/1/2:", out)
        self.assertEqual(self.path.read_text(), original_text)

    def test_dry_writes_nothing(self):
        current = {
            "verseTimings": [
                make_verse(1, 0.0, 2.0),
                make_verse(2, 2.3, 4.0),
                make_verse(3, 4.0, 6.0),
            ],
            "repairs": [{"kind": "word-sync-ayah", "ayah": 2, "detail": "drop this"}],
        }
        original_text = json.dumps(current)
        self.path.write_text(original_text)

        out, _ = self.run_main(
            ["--dry", "--revert=rec1/1/2"],
            git_output=json.dumps(self.base_data).encode(),
        )

        self.assertIn("reverted rec1/1/2", out)
        self.assertEqual(self.path.read_text(), original_text)


if __name__ == "__main__":
    unittest.main()
