#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"
RUN_DIR="${1:?usage: benchmark_ubn.sh RUN_DIR}"
INPUT_DIR="$RUN_DIR/random"
BIN_DIR="$RUN_DIR/bin"
RESULT_DIR="$RUN_DIR/results"
REPEATS=5
PERF_FILE="${TMPDIR:-/tmp}/sorting_perf_$$.txt"
trap 'rm -f -- "$PERF_FILE"' EXIT

mkdir -p -- "$BIN_DIR" "$RESULT_DIR"
for algorithm in bubble merge selection; do
    gcc -O2 "$BACKEND_DIR/sorting_algorithm/$algorithm.c" -o "$BIN_DIR/$algorithm"
done

if ! perf stat -e task-clock true >/dev/null 2>&1; then
    echo "Error: 'perf stat -e task-clock true' failed; check perf availability and permissions." >&2
    exit 1
fi

for algorithm in bubble merge selection; do
    printf 'File,Task Clock (ms)\n' > "$RESULT_DIR/result_${algorithm}.csv"
done

shopt -s nullglob
FILES=("$INPUT_DIR"/*.txt)
if ((${#FILES[@]} == 0)); then
    echo "Error: no .txt inputs found in $INPUT_DIR" >&2
    exit 1
fi
mapfile -t FILES < <(
    for file in "${FILES[@]}"; do
        name="$(basename -- "$file")"
        size="${name#random}"
        size="${size%.txt}"
        printf '%020d\t%s\n' "$size" "$file"
    done | sort -n | cut -f2-
)

measure_sort() {
    local executable="$1" input="$2" value
    local -a times=()
    for ((i = 1; i <= REPEATS; i++)); do
        if ! perf stat -x, -e task-clock -o "$PERF_FILE" -- "$executable" "$input" >/dev/null; then
            echo "Error: perf measurement failed for $(basename -- "$input") using $(basename -- "$executable")." >&2
            return 1
        fi
        value="$(awk -F, '$3 ~ /^[[:space:]]*task-clock/ {gsub(/[[:space:]]/, "", $1); print $1; exit}' "$PERF_FILE")"
        if [[ ! "$value" =~ ^[0-9]+([.][0-9]+)?$ ]]; then
            echo "Error: could not parse task-clock for $(basename -- "$input")." >&2
            cat "$PERF_FILE" >&2
            return 1
        fi
        times+=("$value")
    done
    printf '%s\n' "${times[@]}" | sort -n | sed -n '3p' | awk '{printf "%.6f", $1}'
}

for file in "${FILES[@]}"; do
    filename="$(basename -- "$file")"
    echo "Processing: $filename"
    for algorithm in bubble merge selection; do
        time="$(measure_sort "$BIN_DIR/$algorithm" "$file")"
        printf '%s,%s\n' "$filename" "$time" >> "$RESULT_DIR/result_${algorithm}.csv"
        case "$algorithm" in
            bubble) label="Bubble Sort" ;;
            merge) label="Merge Sort" ;;
            selection) label="Selection Sort" ;;
        esac
        printf '%s: %s ms\n' "$label" "$time"
    done
    printf 'Completed: %s\n' "$filename"
done

echo "Benchmark completed!"
echo "Results saved in: $RESULT_DIR"
echo "Measurement: CPU task-clock (milliseconds)"
