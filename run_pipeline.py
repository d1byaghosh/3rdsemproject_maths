from __future__ import annotations

import subprocess
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path


CODES_DIR = Path(__file__).resolve().parent
BACKEND_DIR = CODES_DIR / "backend"
RUN_ID = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ") + "-" + uuid.uuid4().hex[:8]
RUN_DIR = BACKEND_DIR / "runs" / RUN_ID
INPUT_DIR = RUN_DIR / "random"
RESULTS_DIR = RUN_DIR / "results"
DIAGRAMS_DIR = RUN_DIR / "diagrams"
EXPECTED_SIZES = range(1000, 50000, 2000)


def run_step(name: str, command: list[str]) -> None:
    print(f"\n== {name} ==", flush=True)
    try:
        subprocess.run(command, check=True, cwd=CODES_DIR)
    except FileNotFoundError as error:
        print(f"Pipeline failed at {name}: command not found: {error.filename}", file=sys.stderr)
        raise SystemExit(1) from error
    except subprocess.CalledProcessError as error:
        print(f"Pipeline failed at {name} (exit code {error.returncode}).", file=sys.stderr)
        raise SystemExit(error.returncode or 1) from error


def main() -> int:
    RUN_DIR.mkdir(parents=True, exist_ok=False)
    print(f"Run directory: {RUN_DIR}", flush=True)

    run_step(
        "Generate random inputs",
        [sys.executable, str(BACKEND_DIR / "random" / "creator_random.py"), "--output-dir", str(INPUT_DIR)],
    )
    expected_inputs = [INPUT_DIR / f"random{size}.txt" for size in EXPECTED_SIZES]
    missing_inputs = [path.name for path in expected_inputs if not path.is_file() or path.stat().st_size == 0]
    if missing_inputs:
        print(f"Pipeline failed after input generation: missing or empty files: {', '.join(missing_inputs)}", file=sys.stderr)
        return 1

    if sys.platform == "win32":
        benchmark = BACKEND_DIR / "commands" / "benchmark_win.ps1"
        command = ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(benchmark), str(RUN_DIR)]
        benchmark_name = "Windows WSL benchmark"
    else:
        benchmark = BACKEND_DIR / "commands" / "benchmark_ubn.sh"
        command = ["bash", str(benchmark), str(RUN_DIR)]
        benchmark_name = "Linux benchmark"
    run_step(benchmark_name, command)

    expected_csvs = [RESULTS_DIR / f"result_{name}.csv" for name in ("bubble", "merge", "selection")]
    for path in expected_csvs:
        if not path.is_file():
            print(f"Pipeline failed after benchmark: expected file is missing: {path}", file=sys.stderr)
            return 1
        rows = path.read_text(encoding="utf-8").splitlines()
        if len(rows) != len(expected_inputs) + 1 or rows[0] != "File,Task Clock (ms)":
            print(f"Pipeline failed after benchmark: invalid header or row count in {path}", file=sys.stderr)
            return 1

    run_step(
        "Fit curves and save graphs",
        [
            sys.executable,
            str(BACKEND_DIR / "curvefitting" / "curvefit.py"),
            "--results-dir",
            str(RESULTS_DIR),
            "--diagrams-dir",
            str(DIAGRAMS_DIR),
        ],
    )
    expected_graphs = [DIAGRAMS_DIR / f"result_{algorithm}_{scale}.png" for algorithm in ("bubble", "merge", "selection") for scale in ("log", "normal")]
    missing_graphs = [str(path) for path in expected_graphs if not path.is_file() or path.stat().st_size == 0]
    if missing_graphs:
        print(f"Pipeline failed after curve fitting: missing graphs: {', '.join(missing_graphs)}", file=sys.stderr)
        return 1

    print(f"\nPipeline completed successfully.\nRun ID: {RUN_ID}\nResults: {RESULTS_DIR}\nGraphs: {DIAGRAMS_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
