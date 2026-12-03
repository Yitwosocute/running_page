from contextlib import closing, redirect_stdout
from datetime import datetime, timedelta, timezone
from io import StringIO
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from run_page.merge_mi_hr import KeepRun, MiSession, main, match_runs


START = datetime(2026, 11, 28, 14, 21, 28, tzinfo=timezone.utc)


class MatchingTests(unittest.TestCase):
    def test_inclusive_time_and_distance_limits(self):
        session = MiSession("mi", START, 1000, 130)
        for seconds, distance, expected in (
            (900, 850, {"1": "mi"}),
            (-900, 850, {"1": "mi"}),
            (901, 850, {}),
            (-901, 850, {}),
            (0, 849, {}),
        ):
            with self.subTest(seconds=seconds, distance=distance):
                run = KeepRun("1", START + timedelta(seconds=seconds), distance, None)
                self.assertEqual(match_runs([run], [session], {}), expected)

    def test_greedy_takes_the_lowest_score_and_reuses_neither_side(self):
        runs = [
            KeepRun("1", START, 900, None),
            KeepRun("2", START + timedelta(minutes=1), 1000, 150),
        ]
        sessions = [
            MiSession("near", START, 1000, 130),
            MiSession("other", START - timedelta(minutes=6), 900, 140),
            MiSession("no-heart-rate", START, 900, None),
        ]
        self.assertEqual(match_runs(runs, sessions, {}), {"2": "near", "1": "other"})

    def test_overrides_reserve_explicit_pairs_and_block_automatic_matching(self):
        runs = [
            KeepRun("1", START - timedelta(days=1), 2000, None),
            KeepRun("2", START, 1000, None),
            KeepRun("3", START, 1000, None),
            KeepRun("4", START, 1000, None),
        ]
        sessions = [
            MiSession("manual", START, 1000, 130),
            MiSession("other", START, 1000, 140),
        ]
        self.assertEqual(
            match_runs(runs, sessions, {"1": "manual", "2": None, "3": "missing"}),
            {"1": "manual", "4": "other"},
        )

    def test_duplicate_manual_pair_is_rejected(self):
        runs = [KeepRun(str(i), START, 1000, None) for i in range(2)]
        with self.assertRaisesRegex(ValueError, "Multiple overrides"):
            match_runs(
                runs, [MiSession("mi", START, 1000, 130)], {"0": "mi", "1": "mi"}
            )


class MergeTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.db = root / "data.db"
        self.activities = root / "activities.json"
        self.mi = root / "mi_hr.json"
        self.overrides = root / "mi_hr_overrides.json"
        self.applied = root / "mi_hr_applied.json"
        self.argv = [
            "--db",
            str(self.db),
            "--json",
            str(self.activities),
            "--mi",
            str(self.mi),
            "--overrides",
            str(self.overrides),
            "--applied",
            str(self.applied),
        ]
        rows = [
            (1, "Run", 9022.449, START, None),
            (2, "Run", 1000, START + timedelta(hours=1), 0),
            (3, "Run", 1000, START + timedelta(hours=2), 152.0),
            (4, "Ride", 1000, START, None),
            (5, "Run", 1000, START + timedelta(hours=3), None),
            (6, "Run", 1000, START + timedelta(hours=5), None),
        ]
        with closing(sqlite3.connect(self.db)) as con, con:
            con.execute(
                """CREATE TABLE activities (
                    run_id INTEGER PRIMARY KEY, type TEXT, distance REAL, start_date TEXT, average_heartrate REAL
                )"""
            )
            con.executemany(
                "INSERT INTO activities VALUES (?, ?, ?, ?, ?)",
                [
                    (run_id, typ, distance, start.strftime("%Y-%m-%d %H:%M:%S"), hr)
                    for run_id, typ, distance, start, hr in rows
                ],
            )
        self.original_json = [
            {
                "name": "Lauf \u00fcber Br\u00fccken",
                "run_id": run_id,
                "average_heartrate": hr,
                "type": typ,
            }
            for run_id, typ, _, _, hr in reversed(rows)
        ]
        self.activities.write_text(json.dumps(self.original_json), encoding="utf-8")

    def write_export(
        self,
        workouts=(
            ("first", -28, 9000, 131),
            ("second", 3600, 1000, 142),
            ("keep-has-hr", 7200, 1000, 155),
            ("no-heart-rate", 10800, 1000, None),
            ("no-keep", 14400, 1000, 160),
        ),
    ):
        sessions = []
        for sid, seconds, distance, hr in workouts:
            start = START + timedelta(seconds=seconds)
            sessions.append(
                {
                    "sid": sid,
                    "start_utc": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "distance_m": distance,
                    "duration_s": 1800,
                    "avg_hr": hr,
                    "max_hr": None,
                    "kind": "easy",
                    "ef": None,
                }
            )
        self.mi.write_text(
            json.dumps({"status": "ok", "version": 1, "sessions": sessions}),
            encoding="utf-8",
        )

    def heart_rates(self):
        with closing(sqlite3.connect(self.db)) as con:
            return dict(con.execute("SELECT run_id, average_heartrate FROM activities"))

    def json_heart_rates(self):
        return {
            row["run_id"]: row["average_heartrate"]
            for row in json.loads(self.activities.read_bytes())
        }

    def execute(self, sql, parameters=()):
        with closing(sqlite3.connect(self.db)) as con, con:
            con.execute(sql, parameters)

    def run_merge(self, *args):
        output = StringIO()
        with redirect_stdout(output):
            self.assertEqual(main([*self.argv, *args]), 0)
        return output.getvalue()

    def test_fills_only_empty_run_values_and_preserves_json(self):
        self.write_export()
        before = self.original_json
        self.assertIn(
            "Matched: 3 | Heart rates written: 1 | Unmatched Xiaomi sessions: 2 | Unmatched Keep runs in coverage: 1",
            self.run_merge(),
        )
        self.assertEqual(
            self.heart_rates(), {1: 131, 2: 0, 3: 152, 4: None, 5: None, 6: None}
        )
        self.assertEqual(
            json.loads(self.applied.read_bytes()), {"1": {"sid": "first", "hr": 131.0}}
        )
        expected = [item.copy() for item in before]
        expected[-1]["average_heartrate"] = 131.0
        self.assertEqual(
            self.activities.read_bytes(), json.dumps(expected).encode("utf-8")
        )

    def test_existing_pair_reserves_session_when_a_closer_run_appears(self):
        self.execute(
            "UPDATE activities SET start_date = '2026-11-28 14:24:28' WHERE run_id = 1"
        )
        self.write_export([("shared", 0, 9020, 150)])
        self.assertIn("Heart rates written: 1", self.run_merge())
        self.execute(
            "UPDATE activities SET start_date = '2026-11-28 14:21:28', distance = 9020 WHERE run_id = 6"
        )
        self.assertIn("Heart rates written: 0", self.run_merge())
        self.assertEqual((self.heart_rates()[1], self.heart_rates()[6]), (150, None))
        self.assertEqual(self.json_heart_rates(), self.heart_rates())

        self.overrides.write_text(json.dumps({"6": "shared"}), encoding="utf-8")
        self.run_merge()
        self.assertEqual((self.heart_rates()[1], self.heart_rates()[6]), (None, 150))
        self.assertEqual(self.json_heart_rates(), self.heart_rates())
        self.assertEqual(
            json.loads(self.applied.read_bytes()), {"6": {"sid": "shared", "hr": 150.0}}
        )

    def test_override_can_change_the_session_for_an_applied_run(self):
        self.write_export([("first", 0, 9000, 131), ("other", 3600, 1000, 145)])
        self.run_merge()
        self.overrides.write_text(json.dumps({"1": "other"}), encoding="utf-8")
        self.assertIn("Heart rates written: 1", self.run_merge())
        self.assertEqual(self.heart_rates()[1], 145)
        self.assertEqual(self.json_heart_rates(), self.heart_rates())
        self.assertEqual(
            json.loads(self.applied.read_bytes()), {"1": {"sid": "other", "hr": 145.0}}
        )

    def test_no_longer_exported_heart_rate_is_cleared(self):
        for workouts in ([], [("first", 0, 9000, None)]):
            with self.subTest(workouts=workouts):
                self.write_export([("first", 0, 9000, 131)])
                self.run_merge()
                self.write_export(workouts)
                self.assertIn("Heart rates cleared: 1", self.run_merge())
                self.assertIsNone(self.heart_rates()[1])
                self.assertEqual(self.json_heart_rates(), self.heart_rates())
                self.assertEqual(json.loads(self.applied.read_bytes()), {})

    def test_blocked_pair_preserves_a_replaced_heart_rate(self):
        self.write_export([("first", 0, 9000, 131)])
        self.run_merge()
        self.execute("UPDATE activities SET average_heartrate = 155 WHERE run_id = 1")
        self.overrides.write_text(json.dumps({"1": None}), encoding="utf-8")
        self.assertIn("Heart rates cleared: 0", self.run_merge())
        self.assertEqual(self.heart_rates()[1], 155)
        self.assertEqual(self.json_heart_rates(), self.heart_rates())
        self.assertEqual(json.loads(self.applied.read_bytes()), {})

    def test_repeat_is_idempotent_and_restores_a_value_cleared_by_keep(self):
        self.write_export()
        self.run_merge()
        db_bytes, json_bytes = self.db.read_bytes(), self.activities.read_bytes()
        json_mtime = self.activities.stat().st_mtime_ns
        applied_bytes = self.applied.read_bytes()
        applied_mtime = self.applied.stat().st_mtime_ns
        self.assertIn("Heart rates written: 0", self.run_merge())
        self.assertEqual(
            (self.db.read_bytes(), self.activities.read_bytes()), (db_bytes, json_bytes)
        )
        self.assertEqual(self.activities.stat().st_mtime_ns, json_mtime)
        self.assertEqual(self.applied.read_bytes(), applied_bytes)
        self.assertEqual(self.applied.stat().st_mtime_ns, applied_mtime)
        self.execute("UPDATE activities SET average_heartrate = NULL WHERE run_id = 1")
        self.activities.write_text(json.dumps(self.original_json), encoding="utf-8")
        self.assertIn("Heart rates written: 1", self.run_merge())
        self.assertEqual(self.heart_rates()[1], 131)
        self.assertEqual(self.activities.read_bytes(), json_bytes)

    def test_dry_run_reads_override_and_leaves_files_unchanged(self):
        self.write_export()
        self.overrides.write_text(
            json.dumps({"1": None, "6": "first"}), encoding="utf-8"
        )
        before = self.db.read_bytes(), self.activities.read_bytes()
        self.assertIn(
            "Matched: 3 | Heart rates would write: 1", self.run_merge("--dry-run")
        )
        self.assertEqual((self.db.read_bytes(), self.activities.read_bytes()), before)
        self.assertFalse(self.applied.exists())

    def test_missing_export_skips_even_when_other_inputs_are_missing(self):
        self.db.unlink()
        self.activities.unlink()
        self.assertIn("Xiaomi export not found", self.run_merge())
        self.assertFalse(self.db.exists())
        self.assertFalse(self.activities.exists())

    def test_retry_finishes_json_writes_after_database_fill_commits(self):
        self.write_export()
        before = self.activities.read_bytes()
        with patch.object(
            Path, "replace", side_effect=PermissionError("fixture cannot replace JSON")
        ):
            with self.assertRaises(PermissionError):
                main(self.argv)
        self.assertEqual(self.heart_rates()[1], 131)
        self.assertEqual(self.activities.read_bytes(), before)
        self.assertFalse(self.applied.exists())

        self.assertIn("Heart rates written: 0", self.run_merge())
        self.assertEqual(self.json_heart_rates(), self.heart_rates())
        self.assertEqual(
            json.loads(self.applied.read_bytes()), {"1": {"sid": "first", "hr": 131.0}}
        )

    def test_retry_uses_the_current_database_value_after_applied_write_fails(self):
        self.write_export([("first", 0, 9000, 131)])
        replace = Path.replace

        def fail_applied_write(path, target):
            if target == self.applied:
                raise PermissionError("fixture cannot replace applied JSON")
            return replace(path, target)

        with patch.object(Path, "replace", fail_applied_write):
            with self.assertRaises(PermissionError):
                main(self.argv)
        self.assertEqual(self.json_heart_rates()[1], 131)
        self.assertFalse(self.applied.exists())
        self.execute("UPDATE activities SET average_heartrate = 155 WHERE run_id = 1")

        self.assertIn("Heart rates written: 0", self.run_merge())
        self.assertEqual(self.json_heart_rates()[1], 155)
        self.assertEqual(
            json.loads(self.applied.read_bytes()), {"1": {"sid": "first", "hr": 131.0}}
        )

    def test_retry_finishes_json_writes_after_database_clear_commits(self):
        self.write_export([("first", 0, 9000, 131)])
        self.run_merge()
        self.write_export([])
        with patch.object(
            Path, "replace", side_effect=PermissionError("fixture cannot replace JSON")
        ):
            with self.assertRaises(PermissionError):
                main(self.argv)
        self.assertIsNone(self.heart_rates()[1])
        self.assertEqual(self.json_heart_rates()[1], 131)

        self.assertIn("Heart rates written: 0", self.run_merge())
        self.assertEqual(self.json_heart_rates(), self.heart_rates())
        self.assertEqual(json.loads(self.applied.read_bytes()), {})


if __name__ == "__main__":
    unittest.main()
