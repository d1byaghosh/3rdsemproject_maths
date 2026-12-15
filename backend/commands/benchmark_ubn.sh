# chmod +x benchmark_ubn.sh && ./benchmark_ubn.sh

#!/bin/bash

OUTPUT="./results/result_ubn.csv"
REPEATS=1

# Create CSV header
echo "File,Real Time" > "$OUTPUT"

for file in random/*.txt
do
    [ -f "$file" ] || continue

    TOTAL_REAL=0

    for ((i=1; i<=REPEATS; i++))
    do
        START=$SECONDS

        ./bubble "$file" > /dev/null

        END=$SECONDS
        REAL=$((END - START))

        TOTAL_REAL=$((TOTAL_REAL + REAL))
    done

    AVG_REAL=$((TOTAL_REAL / REPEATS))

    echo "$(basename "$file"),$AVG_REAL" >> "$OUTPUT"

    echo "Completed: $(basename "$file")"
done

echo "Benchmark completed! Results saved in $OUTPUT"
