# chmod +x benchmark_ubn.sh && ./benchmark_ubn.sh

#!/bin/bash

# --------------------------------
# CONFIGURATION
# --------------------------------

REPEATS=5

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

INPUT_DIR="$BASE_DIR/random"
SORT_DIR="$BASE_DIR/sorting_algorithm"
RESULT_DIR="$BASE_DIR/results"

BUBBLE="$SORT_DIR/bubble"
MERGE="$SORT_DIR/merge"
SELECTION="$SORT_DIR/selection"

mkdir -p "$RESULT_DIR"

# CSV files
BUBBLE_OUTPUT="$RESULT_DIR/result_bubble.csv"
MERGE_OUTPUT="$RESULT_DIR/result_merge.csv"
SELECTION_OUTPUT="$RESULT_DIR/result_selection.csv"


# --------------------------------
# CHECK EXECUTABLES
# --------------------------------

for exe in "$BUBBLE" "$MERGE" "$SELECTION"; do
    if [[ ! -x "$exe" ]]; then
        echo "Executable missing: $exe"
        exit 1
    fi
done

if ! command -v perf >/dev/null 2>&1; then
    echo "perf is not installed."
    exit 1
fi


# --------------------------------
# CSV HEADERS
# --------------------------------

echo "File,Task Clock (ms)" > "$BUBBLE_OUTPUT"
echo "File,Task Clock (ms)" > "$MERGE_OUTPUT"
echo "File,Task Clock (ms)" > "$SELECTION_OUTPUT"


# --------------------------------
# BENCHMARK FUNCTION
# --------------------------------

measure_sort() {

    local executable="$1"
    local input="$2"

    local total=0

    for ((i=1; i<=REPEATS; i++)); do

        local output

        output=$(perf stat -x, -e task-clock \
            -- "$executable" "$input" 2>&1 >/dev/null)

        if [[ $? -ne 0 ]]; then
            echo "Error running $executable"
            echo "$output"
            exit 1
        fi

        local time

        time=$(echo "$output" | awk -F',' '
         $3 ~ /^task-clock/ {print $1; exit}
            \')

        if [[ -z "$time" ]]; then
            echo "Could not read task-clock."
            echo "$output"
            exit 1
        fi

        total=$(awk -v a="$total" -v b="$time" \
            'BEGIN {print a+b}')

    done

    awk -v total="$total" -v repeats="$REPEATS" \
        'BEGIN {printf "%.6f", total/repeats}'
}


# --------------------------------
# PROCESS ALL INPUT FILES
# --------------------------------

shopt -s nullglob

FILES=("$INPUT_DIR"/*.txt)

for FILE in "${FILES[@]}"; do

    FILENAME=$(basename "$FILE")

    echo ""
    echo "Processing: $FILENAME"

    # Bubble Sort
    TIME=$(measure_sort "$BUBBLE" "$FILE")
    echo "$FILENAME,$TIME" >> "$BUBBLE_OUTPUT"
    echo "Bubble Sort: $TIME ms"

    # Merge Sort
    TIME=$(measure_sort "$MERGE" "$FILE")
    echo "$FILENAME,$TIME" >> "$MERGE_OUTPUT"
    echo "Merge Sort: $TIME ms"

    # Selection Sort
    TIME=$(measure_sort "$SELECTION" "$FILE")
    echo "$FILENAME,$TIME" >> "$SELECTION_OUTPUT"
    echo "Selection Sort: $TIME ms"

    echo "Completed: $FILENAME"

done


# --------------------------------
# FINISHED
# --------------------------------

echo ""
echo "================================"
echo "Benchmark completed!"
echo "Results saved in: $RESULT_DIR"
echo "================================"
