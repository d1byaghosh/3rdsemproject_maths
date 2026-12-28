import argparse
import random
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    output_dir = args.output_dir.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    for count in range(1000, 50000, 2000):
        path = output_dir / f"random{count}.txt"
        with path.open("w", encoding="utf-8", newline="\n") as file:
            for _ in range(count):
                file.write(f"{random.randint(0, count)}\n")
        print(f"{count} random integers saved to {path}")


if __name__ == "__main__":
    main()
