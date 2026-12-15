
import csv
import math
import os

import matplotlib.pyplot as plt
import numpy as np


# Folder paths
RESULTS_DIR = r"dataminor_for_graph\codes\backend\results"
DIAGRAMS_DIR = r"dataminor_for_graph\codes\backend\diagrams"

# Create diagrams folder if it doesn't exist
os.makedirs(DIAGRAMS_DIR, exist_ok=True)


# Process every CSV file
for filename in os.listdir(RESULTS_DIR):

    if not filename.lower().endswith(".csv"):
        continue

    filepath = os.path.join(RESULTS_DIR, filename)

    print(f"Processing: {filename}")

    number = {}

    # Read CSV
    with open(filepath, mode='r', newline='', encoding='utf-8') as file:
        reader = csv.reader(file)
        next(reader, None)

        for row in reader:
            key = int(row[0].replace("random", "").replace(".txt", ""))
            number[key] = float(row[2])

    if len(number) < 2:
        print(f"Skipping {filename}: Not enough data")
        continue

    number = dict(sorted(number.items()))

    # Logarithmic calculations
    Y = X = N = X2 = XY = 0
    updatednumber = {}

    for key, value in number.items():

        if key <= 0 or value <= 0:
            continue

        log_key = math.log10(key)
        log_value = math.log10(value)

        Y += log_key
        XY += log_value * log_key
        X += log_value
        X2 += log_value * log_value
        N += 1

        updatednumber[log_key] = log_value

    if N < 2 or (N * X2 - X * X) == 0:
        print(f"Skipping {filename}: Invalid regression data")
        continue

    # Linear regression
    A = (N * XY - X * Y) / (N * X2 - X * X)
    B = (Y - X * A) / N

    a = 10 ** B

    # Filename without extension
    name = os.path.splitext(filename)[0]

    # --------------------------------
    # GRAPH 1: LOG GRAPH
    # --------------------------------

    x_line = np.linspace(
        min(updatednumber.keys()),
        max(updatednumber.keys()),
        100
    )

    y_line = A * x_line + B

    plt.figure()

    plt.plot(
        y_line, x_line,
        label=f'x = {A:.4f}y + {B:.4f}',
        color='blue',
        linewidth=2
    )

    plt.scatter(
        updatednumber.keys(),
        updatednumber.values(),
        color='red',
        label='Data Points'
    )

    plt.axhline(0, color='black', linewidth=0.8)
    plt.axvline(0, color='black', linewidth=0.8)

    plt.xlabel('log10(y)')
    plt.ylabel('log10(x)')
    plt.grid(True, linestyle='--', alpha=0.6)
    plt.legend()
    plt.title(f'{name} - Log Graph')

    plt.savefig(
        os.path.join(DIAGRAMS_DIR, f'{name}_log.png'),
        dpi=300,
        bbox_inches='tight'
    )

    plt.close()

    # --------------------------------
    # GRAPH 2: NORMAL GRAPH
    # --------------------------------

    x = np.linspace(
        min(number.values()),
        max(number.values()),
        100
    )

    y = a * x**A

    plt.figure()

    plt.plot(
        y, x,
        label=f'x = (y/{a:.4f})^(1/{A:.4f})',
        color='blue',
        linewidth=2
    )

    plt.scatter(
        number.keys(),
        number.values(),
        color='red',
        label='Data Points'
    )

    plt.axhline(0, color='black', linewidth=0.8)
    plt.axvline(0, color='black', linewidth=0.8)

    plt.xlabel('x')
    plt.ylabel('y')
    plt.grid(True, linestyle='--', alpha=0.6)
    plt.legend()
    plt.title(f'{name} - Normal Graph')

    plt.savefig(
        os.path.join(DIAGRAMS_DIR, f'{name}_normal.png'),
        dpi=300,
        bbox_inches='tight'
    )

    plt.close()

    print(f"Saved diagrams for {filename}")
    print(f"a = {a}, A = {A}, B = {B}")


print("\nAll CSV files processed!")
