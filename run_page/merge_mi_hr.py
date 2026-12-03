"""Merge Mi Fitness average heart rates into the running page data."""

import argparse
from contextlib import closing
from dataclasses import dataclass
from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
from tempfile import NamedTemporaryFile
from typing import TypedDict


RUN_PAGE = Path(__file__).resolve().parent
MAX_TIME_DIFFERENCE_S = 15 * 60
MAX_DISTANCE_DIFFERENCE = 0.15


@dataclass(frozen=True)
class KeepRun:
    run_id: str
    start_utc: datetime
    distance_m: float | None
    avg_hr: float | None


@dataclass(frozen=True)
class MiSession:
    sid: str
    start_utc: datetime
    distance_m: int
    avg_hr: int | None


class AppliedHeartRate(TypedDict):
    sid: str
    hr: float


def match_runs(
    keep_runs: list[KeepRun],
    mi_sessions: list[MiSession],
    overrides: dict[str, str | None],
    applied: dict[str, AppliedHeartRate] | None = None,
) -> dict[str, str]:
    """Return one-to-one Keep run ID to Xiaomi session ID matches."""
    available = {
        session.sid: session for session in mi_sessions if session.avg_hr is not None
    }
    matches = {}
    used_sids = set()
    for run in keep_runs:
        sid = overrides.get(run.run_id)
        if sid not in available:
            continue
        if sid in used_sids:
            raise ValueError(f"Multiple overrides use Xiaomi session {sid}")
        matches[run.run_id] = sid
        used_sids.add(sid)

    applied = applied or {}
    for run in keep_runs:
        entry = applied.get(run.run_id)
        if entry is not None and run.run_id not in overrides:
            sid = entry["sid"]
            if sid in available and sid not in used_sids:
                matches[run.run_id] = sid
                used_sids.add(sid)

    candidates = []
    for run in keep_runs:
        if run.run_id in overrides or run.distance_m is None or run.distance_m <= 0:
            continue
        for session in available.values():
            if session.sid in used_sids or session.distance_m <= 0:
                continue
            seconds = abs((run.start_utc - session.start_utc).total_seconds())
            if seconds > MAX_TIME_DIFFERENCE_S:
                continue
            distance_gap = abs(run.distance_m - session.distance_m) / max(
                run.distance_m, session.distance_m
            )
            if distance_gap <= MAX_DISTANCE_DIFFERENCE:
                score = seconds / 60 + 20 * distance_gap
                candidates.append((score, run.run_id, session.sid))

    for _, run_id, sid in sorted(candidates):
        if run_id not in matches and sid not in used_sids:
            matches[run_id] = sid
            used_sids.add(sid)
    return matches


def load_mi_sessions(path: Path) -> list[MiSession]:
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    if data["status"] != "ok" or data["version"] != 1:
        raise ValueError("Expected a successful version 1 Xiaomi export")
    sessions = [
        MiSession(
            sid=row["sid"],
            start_utc=datetime.strptime(row["start_utc"], "%Y-%m-%dT%H:%M:%SZ").replace(
                tzinfo=timezone.utc
            ),
            distance_m=row["distance_m"],
            avg_hr=row["avg_hr"],
        )
        for row in data["sessions"]
    ]
    if len({session.sid for session in sessions}) != len(sessions):
        raise ValueError("Xiaomi export contains duplicate session IDs")
    return sessions


def update_activities_json(path: Path, heart_rates: dict[str, float | None]) -> None:
    with path.open(encoding="utf-8") as file:
        activities = json.load(file)
    changed = False
    for activity in activities:
        run_id = str(activity["run_id"])
        if (
            run_id in heart_rates
            and activity.get("average_heartrate") != heart_rates[run_id]
        ):
            activity["average_heartrate"] = heart_rates[run_id]
            changed = True
    if changed:
        write_json(path, activities)


def write_json(path: Path, data) -> None:
    file = NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False)
    temp_path = Path(file.name)
    try:
        with file:
            json.dump(data, file)
        temp_path.replace(path)
    finally:
        temp_path.unlink(missing_ok=True)


def load_applied(path: Path) -> dict[str, AppliedHeartRate]:
    try:
        with path.open(encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return {}


def plan_heart_rates(keep_runs, matches, mi_sessions, applied):
    rates_by_sid = {
        session.sid: float(session.avg_hr)
        for session in mi_sessions
        if session.avg_hr is not None
    }
    changed_rates = {}
    next_applied = {}
    for run in keep_runs:
        run_id = run.run_id
        sid = matches.get(run_id)
        previous = applied.get(run_id)
        rate = run.avg_hr
        if previous is not None and sid == previous["sid"]:
            next_applied[run_id] = previous
            if rate is None:
                rate = previous["hr"]
        else:
            if previous is not None and rate == previous["hr"]:
                rate = None
            if sid is not None and rate is None:
                rate = rates_by_sid[sid]
                next_applied[run_id] = {"sid": sid, "hr": rate}
        if rate != run.avg_hr:
            changed_rates[run_id] = rate
    return changed_rates, next_applied


def read_pending(con):
    exists = con.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'mi_hr_pending'"
    ).fetchone()
    if exists:
        row = con.execute("SELECT payload FROM mi_hr_pending").fetchone()
        if row:
            return json.loads(row[0])
    return None


def sync_activities(con, path, run_ids):
    if run_ids:
        heart_rates = {
            str(run_id): rate
            for run_id, rate in con.execute(
                "SELECT run_id, average_heartrate FROM activities"
            )
            if str(run_id) in run_ids
        }
        update_activities_json(path, heart_rates)


def finish_pending(con, args, pending):
    sync_activities(con, args.json, set(pending["run_ids"]))
    applied = pending["applied"]
    if applied != load_applied(args.applied):
        write_json(args.applied, applied)
    con.execute("DELETE FROM mi_hr_pending")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=RUN_PAGE / "data.db")
    parser.add_argument(
        "--json", type=Path, default=RUN_PAGE.parent / "src/static/activities.json"
    )
    parser.add_argument("--mi", type=Path, default=RUN_PAGE / "mi_hr.json")
    parser.add_argument(
        "--overrides", type=Path, default=RUN_PAGE / "mi_hr_overrides.json"
    )
    parser.add_argument("--applied", type=Path, default=RUN_PAGE / "mi_hr_applied.json")
    parser.add_argument(
        "--dry-run", action="store_true", help="Report matches without writing"
    )
    args = parser.parse_args(argv)

    try:
        mi_sessions = load_mi_sessions(args.mi)
    except FileNotFoundError:
        print(f"Xiaomi export not found at {args.mi}. Skipping heart rate merge.")
        return 0
    try:
        with args.overrides.open(encoding="utf-8") as file:
            overrides = json.load(file)
    except FileNotFoundError:
        overrides = {}

    mode = "ro" if args.dry_run else "rw"
    with closing(
        sqlite3.connect(f"{args.db.resolve().as_uri()}?mode={mode}", uri=True)
    ) as con, con:
        con.execute("BEGIN" if args.dry_run else "BEGIN IMMEDIATE")
        pending = read_pending(con)
        applied = (
            pending["applied"] if pending is not None else load_applied(args.applied)
        )
        if pending is not None and not args.dry_run:
            finish_pending(con, args, pending)
        keep_runs = [
            KeepRun(
                str(run_id),
                datetime.fromisoformat(start).replace(tzinfo=timezone.utc),
                distance,
                hr,
            )
            for run_id, start, distance, hr in con.execute(
                "SELECT run_id, start_date, distance, average_heartrate FROM activities WHERE type = 'Run'"
            )
        ]
        matches = match_runs(keep_runs, mi_sessions, overrides, applied)
        changed_rates, next_applied = plan_heart_rates(
            keep_runs, matches, mi_sessions, applied
        )
        if not args.dry_run:
            affected = matches.keys() | (applied.keys() - next_applied.keys())
            if changed_rates or next_applied != applied:
                con.executemany(
                    "UPDATE activities SET average_heartrate = ? WHERE run_id = ? AND type = 'Run'",
                    [(rate, run_id) for run_id, rate in changed_rates.items()],
                )
                # Commit recovery information with the heart rates. A retry can
                # finish both JSON writes even if it starts with a changed export.
                con.execute(
                    "CREATE TABLE IF NOT EXISTS mi_hr_pending (payload TEXT NOT NULL)"
                )
                con.execute(
                    "INSERT INTO mi_hr_pending VALUES (?)",
                    (
                        json.dumps(
                            {"run_ids": sorted(affected), "applied": next_applied}
                        ),
                    ),
                )
                con.commit()
                con.execute("BEGIN IMMEDIATE")
                pending = read_pending(con)
                if pending is not None:
                    finish_pending(con, args, pending)
            else:
                sync_activities(con, args.json, affected)

    unmatched_keep = 0
    if mi_sessions:
        first_mi_start = min(session.start_utc for session in mi_sessions)
        last_mi_start = max(session.start_utc for session in mi_sessions)
        unmatched_keep = sum(
            first_mi_start <= run.start_utc <= last_mi_start
            and run.run_id not in matches
            for run in keep_runs
        )
    write_label = "would write" if args.dry_run else "written"
    fills = sum(rate is not None for rate in changed_rates.values())
    clears = len(changed_rates) - fills
    print(
        f"Matched: {len(matches)} | Heart rates {write_label}: {fills} | "
        f"Unmatched Xiaomi sessions: {len(mi_sessions) - len(matches)} | "
        f"Unmatched Keep runs in coverage: {unmatched_keep} | Heart rates cleared: {clears}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
