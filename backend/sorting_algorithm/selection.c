#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[])
{
    if (argc != 2) {
        fprintf(stderr, "Usage: %s filename\n", argv[0]);
        return 1;
    }
    FILE *file = fopen(argv[1], "r");
    if (!file) {
        perror("Could not open input file");
        return 2;
    }
    size_t capacity = 1024, count = 0;
    int *values = malloc(capacity * sizeof(*values));
    if (!values) {
        fclose(file);
        perror("malloc");
        return 3;
    }
    while (1) {
        int value;
        int read = fscanf(file, "%d", &value);
        if (read != 1)
            break;
        if (count == capacity) {
            capacity *= 2;
            int *grown = realloc(values, capacity * sizeof(*values));
            if (!grown) {
                free(values);
                fclose(file);
                perror("realloc");
                return 3;
            }
            values = grown;
        }
        values[count++] = value;
    }
    if (ferror(file)) {
        perror("Could not read input file");
        free(values);
        fclose(file);
        return 4;
    }
    fclose(file);
    for (size_t i = 0; i < count; ++i) {
        size_t smallest = i;
        for (size_t j = i + 1; j < count; ++j)
            if (values[j] < values[smallest])
                smallest = j;
        int temp = values[i];
        values[i] = values[smallest];
        values[smallest] = temp;
    }
    for (size_t i = 0; i < count; ++i)
        printf("%d\n", values[i]);
    free(values);
    return 0;
}
