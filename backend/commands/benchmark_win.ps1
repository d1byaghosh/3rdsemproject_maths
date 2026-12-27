
# --------------------------------
# CONFIGURATION
# --------------------------------

# Number of repetitions
$REPEATS = 1

# Fixed WSL paths
$WSL_BACKEND = "/mnt/d/atria/dsa-3/3rdsemproject/dataminor_for_graph/codes/backend"

$WSL_INPUT = "$WSL_BACKEND/random"
$WSL_SORT = "$WSL_BACKEND/sorting_algorithm"

# Sorting executables
$BUBBLE = "$WSL_SORT/bubble"
$MERGE = "$WSL_SORT/merge"
$SELECTION = "$WSL_SORT/selection"

# Output directory in Windows
$RESULT_DIR = "..\results"

# Temporary perf output file in WSL
$PERF_FILE = "/tmp/sorting_perf_$PID.txt"

# Create results directory
New-Item -ItemType Directory -Force -Path $RESULT_DIR | Out-Null

# CSV output paths
$BUBBLE_OUTPUT = Join-Path $RESULT_DIR "result_bubble.csv"
$MERGE_OUTPUT = Join-Path $RESULT_DIR "result_merge.csv"
$SELECTION_OUTPUT = Join-Path $RESULT_DIR "result_selection.csv"


# --------------------------------
# VERIFY EXECUTABLES
# --------------------------------

foreach ($exe in @($BUBBLE, $MERGE, $SELECTION)) {

    & wsl.exe test -x $exe

    if ($LASTEXITCODE -ne 0) {
        throw "Executable missing or not executable: $exe"
    }
}

# Verify input directory
& wsl.exe test -d $WSL_INPUT

if ($LASTEXITCODE -ne 0) {
    throw "Input directory not found: $WSL_INPUT"
}

# Verify perf
& wsl.exe perf stat -e task-clock -- true 2>&1 | Out-Null

if ($LASTEXITCODE -ne 0) {
    throw "perf stat is not working correctly in WSL."
}


# --------------------------------
# CREATE CSV HEADERS
# --------------------------------

"File,Task Clock (ms)" | Set-Content $BUBBLE_OUTPUT
"File,Task Clock (ms)" | Set-Content $MERGE_OUTPUT
"File,Task Clock (ms)" | Set-Content $SELECTION_OUTPUT


# --------------------------------
# FUNCTION TO MEASURE SORTING
# --------------------------------


function Measure-SortingTime {

    param (
        [string]$Executable,
        [string]$InputFile
    )

    # Store perf arguments separately
    $PERF_ARGS = @(
        "stat"
        "-x,"
        "-e"
        "task-clock"
        "-o"
        $PERF_FILE
        "--"
        $Executable
        $InputFile
    )

    # Execute perf
    & wsl.exe @PERF_ARGS *> $null

    if ($LASTEXITCODE -ne 0) {
        throw "perf stat execution failed for: $InputFile"
    }

    # Read perf output
    $PERF_LINES = @(& wsl.exe cat $PERF_FILE)

    if ($LASTEXITCODE -ne 0) {
        throw "Could not read perf output."
    }

    # Extract task-clock
    foreach ($line in $PERF_LINES) {

        $parts = $line -split ','

        if (
            $parts.Length -ge 3 -and
            $parts[2].Trim() -eq "task-clock"
        ) {

            $value = $parts[0].Trim()

            if ($value -match '^[0-9]+(\.[0-9]+)?$') {

                return [double]::Parse(
                    $value,
                    [System.Globalization.CultureInfo]::InvariantCulture
                )
            }
        }
    }

    throw "Could not extract task-clock from perf output."
}



# --------------------------------
# GET INPUT FILES
# --------------------------------

$FILES = @(
    Get-ChildItem `
        -Path (Join-Path $PSScriptRoot "..\random") `
        -Filter "*.txt" `
        -File
)


# --------------------------------
# PROCESS EVERY INPUT FILE
# --------------------------------

foreach ($FILE in $FILES) {

    $WSL_FILE = "$WSL_INPUT/$($FILE.Name)"

    Write-Host "`nProcessing: $($FILE.Name)" -ForegroundColor Cyan


    # =================================
    # BUBBLE SORT
    # =================================

    $TOTAL_TIME = 0

    for ($i = 1; $i -le $REPEATS; $i++) {

        $TIME = Measure-SortingTime $BUBBLE $WSL_FILE

        $TOTAL_TIME += $TIME
    }

    $AVG_TIME = [math]::Round($TOTAL_TIME / $REPEATS, 6)

    "$($FILE.Name),$AVG_TIME" | Add-Content $BUBBLE_OUTPUT

    Write-Host "Bubble Sort: $AVG_TIME ms"


    # =================================
    # MERGE SORT
    # =================================

    $TOTAL_TIME = 0

    for ($i = 1; $i -le $REPEATS; $i++) {

        $TIME = Measure-SortingTime $MERGE $WSL_FILE

        $TOTAL_TIME += $TIME
    }

    $AVG_TIME = [math]::Round($TOTAL_TIME / $REPEATS, 6)

    "$($FILE.Name),$AVG_TIME" | Add-Content $MERGE_OUTPUT

    Write-Host "Merge Sort: $AVG_TIME ms"


    # =================================
    # SELECTION SORT
    # =================================

    $TOTAL_TIME = 0

    for ($i = 1; $i -le $REPEATS; $i++) {

        $TIME = Measure-SortingTime $SELECTION $WSL_FILE

        $TOTAL_TIME += $TIME
    }

    $AVG_TIME = [math]::Round($TOTAL_TIME / $REPEATS, 6)

    "$($FILE.Name),$AVG_TIME" | Add-Content $SELECTION_OUTPUT

    Write-Host "Selection Sort: $AVG_TIME ms"

    Write-Host "Completed: $($FILE.Name)" -ForegroundColor Green
}


# --------------------------------
# CLEANUP
# --------------------------------

& wsl.exe rm -f $PERF_FILE


# --------------------------------
# FINISHED
# --------------------------------

Write-Host "`nBenchmark completed!" -ForegroundColor Cyan

Write-Host "Results saved in $RESULT_DIR"

Write-Host "Measurement: CPU task-clock (milliseconds)"
