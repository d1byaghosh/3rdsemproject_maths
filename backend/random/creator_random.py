import random
for count in range(1000,50000,2000): 
    filename = "random"+str(count)+".txt"

    with open(filename, "w") as file:
        for _ in range(count):
            file.write(str(random.randint(0, count)) + "\n")

    print(f"{count} random integers saved to {filename}")
