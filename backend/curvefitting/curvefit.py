
import argparse
import csv
import math
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


# --------------------------------
# FOLDER PATHS
# --------------------------------

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
parser = argparse.ArgumentParser()
parser.add_argument("--results-dir", required=True)
parser.add_argument("--diagrams-dir", required=True)
args = parser.parse_args()
RESULTS_DIR = os.path.abspath(args.results_dir)
DIAGRAMS_DIR = os.path.abspath(args.diagrams_dir)

# Create diagrams folder if it doesn't exist
os.makedirs(DIAGRAMS_DIR, exist_ok=True)

print("Results directory:", RESULTS_DIR)
print("Diagrams directory:", DIAGRAMS_DIR)


# --------------------------------
# PROCESS EVERY CSV FILE
# --------------------------------

for filename in os.listdir(RESULTS_DIR):

    if not filename.lower().endswith(".csv"):
        continue

    filepath = os.path.join(RESULTS_DIR, filename)

    print(f"\nProcessing: {filename}")

    number = {}

    # --------------------------------
    # READ CSV
    # --------------------------------

    with open(filepath, mode="r", newline="", encoding="utf-8") as file:

        reader = csv.reader(file)
        next(reader, None)

        for row in reader:

            key = int(row[0].replace("random", "").replace(".txt", ""))
            number[key] = float(row[1])

    if len(number) < 2:
        print(f"Skipping {filename}: Not enough data")
        continue

    number = dict(sorted(number.items()))


    # --------------------------------
    # LOGARITHMIC CALCULATIONS
    # --------------------------------

    Y = 0
    X = 0
    N = 0
    X2 = 0
    XY = 0

    updatednumber = {}

    for key, value in number.items():

        if key <= 0 or value <= 0:
            continue

        log_key = math.log10(key)
        log_value = math.log10(value)

        # X = log10(y)
        # Y = log10(x)

        X += log_value
        Y += log_key

        X2 += log_value * log_value
        XY += log_value * log_key

        N += 1

        updatednumber[key] = (log_value, log_key)


    # --------------------------------
    # CHECK REGRESSION DATA
    # --------------------------------

    denominator = N * X2 - X * X

    if N < 2 or abs(denominator) < 1e-12:

        print(f"Skipping {filename}: Invalid regression data")
        continue


    # --------------------------------
    # LINEAR REGRESSION
    # --------------------------------

    # Equation:
    # log10(x) = A * log10(y) + B

    A = (N * XY - X * Y) / denominator

    B = (Y - A * X) / N

    # Convert back to normal scale
    # x = a * y^A

    a = 10 ** B


    # Filename without extension
    name = os.path.splitext(filename)[0]


    # ================================================
    # GRAPH 1: LOG GRAPH
    # ================================================

    # Extract log values
    log_y_values = [v[0] for v in updatednumber.values()]
    log_x_values = [v[1] for v in updatednumber.values()]

    # Generate regression line using log10(y)
    x_line = np.linspace(
        min(log_y_values),
        max(log_y_values),
        100
    )

    # Regression equation
    y_line = A * x_line + B

    plt.figure(figsize=(10, 7))

    # Plot regression line
    plt.plot(
        x_line,
        y_line,
        label=f'log10(x) = {A:.4f}log10(y) + {B:.4f}',
        color="blue",
        linewidth=2
    )

    # Plot data points
    plt.scatter(
        log_y_values,
        log_x_values,
        color="red",
        s=45,
        label="Data Points"
    )

    plt.axhline(0, color="black", linewidth=0.8)
    plt.axvline(0, color="black", linewidth=0.8)

    plt.xlabel("log10(y)")
    plt.ylabel("log10(x)")

    plt.grid(True, linestyle="--", alpha=0.6)

    plt.legend()
    plt.title(f"{name} - Log Graph")

    plt.tight_layout()

    plt.savefig(
        os.path.join(DIAGRAMS_DIR, f"{name}_log.png"),
        dpi=300,
        bbox_inches="tight"
    )

    plt.close()


    # ================================================
    # GRAPH 2: NORMAL GRAPH
    # ================================================

    # Generate values for the regression curve
    y_line = np.linspace(
        min(value for key, value in number.items() if key > 0 and value > 0),
        max(value for key, value in number.items() if key > 0 and value > 0),
        200
    )

    # Original regression equation:
    # x = a * y^A

    x_line = a * y_line**A

    plt.figure(figsize=(10, 7))

    # Plot regression curve
    plt.plot(
        x_line,
        y_line,
        label=f'x = {a:.4f} * y^{A:.4f}',
        color="blue",
        linewidth=2
    )

    # Plot original data points
    valid_data = [
        (key, value)
        for key, value in number.items()
        if key > 0 and value > 0
    ]

    plt.scatter(
        [item[0] for item in valid_data],
        [item[1] for item in valid_data],
        color="red",
        s=45,
        label="Data Points"
    )

    plt.axhline(0, color="black", linewidth=0.8)
    plt.axvline(0, color="black", linewidth=0.8)

    plt.xlabel("x")
    plt.ylabel("y")

    plt.grid(True, linestyle="--", alpha=0.6)

    plt.legend()
    plt.title(f"{name} - Normal Graph")

    plt.tight_layout()

    plt.savefig(
        os.path.join(DIAGRAMS_DIR, f"{name}_normal.png"),
        dpi=300,
        bbox_inches="tight"
    )

    plt.close()


    # --------------------------------
    # PRINT RESULTS
    # --------------------------------

    print(f"Saved diagrams for {filename}")

    print(f"A = {A}")
    print(f"B = {B}")
    print(f"a = {a}")

    print(f"Regression equation: x = {a:.6f} * y^{A:.6f}")


# --------------------------------
# FINISHED
# --------------------------------

print("\nAll CSV files processed!")
#C:\Python314\python.exe curvefit.py
