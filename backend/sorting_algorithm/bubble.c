#include <stdio.h>

void sort(int arr[], int n)
{
    int i, j, temp;
    int swapped;

    for (i = 0; i < n - 1; i++)
    {
        swapped = 0;

        for (j = 0; j < n - 1 - i; j++)
        {
            if (arr[j] > arr[j + 1])
            {
                temp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = temp;

                swapped = 1;
            }
        }

        if (swapped == 0)
            break;
    }
}

int main(int argc, char *argv[])
{
    int arr[65537];
    int count = 0;

    if (argc != 2)
    {
        printf("Usage: ./sort1 filename\n");
        return 1;
    }

    FILE *fp = fopen(argv[1], "r");

    if (fp == NULL)
    {
        printf("Could not open file.");
        return 2;
    }

    while (count < 65537 &&
           fscanf(fp, "%i", &arr[count]) == 1)
    {
        count++;
    }

    fclose(fp);

    sort(arr, count);

    for (int i = 0; i < count; i++)
    {
        printf("%i\n", arr[i]);
    }

    return 0;
}
