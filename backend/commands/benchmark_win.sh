#chmod +x benchmark.sh && ./benchmark.sh




#!/bin/bash

OUTPUT="results.csv"
REPEATS=1

# Create CSV header
echo "File,Real Time,User Time" > "$OUTPUT"

for file in random/*.txt
do
    TOTAL_REAL=0
    TOTAL_USER=0

    for ((i=1; i<=REPEATS; i++))
    do
        RESULT=$(/usr/bin/time -f "%e %U" ./bubble "$file" 2>&1 > /dev/null)

        REAL=$(echo "$RESULT" | awk '{print $1}')
        USER=$(echo "$RESULT" | awk '{print $2}')

        TOTAL_REAL=$(awk -v a="$TOTAL_REAL" -v b="$REAL" 'BEGIN {print a+b}')
        TOTAL_USER=$(awk -v a="$TOTAL_USER" -v b="$USER" 'BEGIN {print a+b}')
    done

    AVG_REAL=$(awk -v a="$TOTAL_REAL" -v n="$REPEATS" 'BEGIN {printf "%.6f", a/n}')
    AVG_USER=$(awk -v a="$TOTAL_USER" -v n="$REPEATS" 'BEGIN {printf "%.6f", a/n}')

    echo "$(basename "$file"),$AVG_REAL,$AVG_USER" >> "$OUTPUT"

    echo "Completed: $(basename "$file")"
done

echo "Benchmark completed! Results saved in $OUTPUT"
