#include <stdio.h>
#include <stdlib.h>

static void merge(int values[], int scratch[], int first, int middle, int last)
{
    int left = first;
    int right = middle;
    int out = first;

    while (left < middle && right < last)
        scratch[out++] = values[left] <= values[right] ? values[left++] : values[right++];
    while (left < middle)
        scratch[out++] = values[left++];
    while (right < last)
        scratch[out++] = values[right++];
    for (int i = first; i < last; ++i)
        values[i] = scratch[i];
}

static void merge_sort(int values[], int scratch[], int first, int last)
{
    if (last - first < 2)
        return;
    int middle = first + (last - first) / 2;
    merge_sort(values, scratch, first, middle);
    merge_sort(values, scratch, middle, last);
    merge(values, scratch, first, middle, last);
}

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
    int *scratch = malloc(count * sizeof(*scratch));
    if (count && !scratch) {
        perror("malloc");
        free(values);
        return 3;
    }
    merge_sort(values, scratch, 0, (int)count);
    for (size_t i = 0; i < count; ++i)
        printf("%d\n", values[i]);
    free(scratch);
    free(values);
    return 0;
}
