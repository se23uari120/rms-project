#include <iostream>
#include <vector>
#include <cstdlib>
#include <ctime>
#include <omp.h>
#include <climits>
#include <cfloat>

int main() {
    const int N = 240;
    std::vector<double> data(N);
    
    // Initialize random seed
    srand(time(0));
    
    // Generate 240 random elements (0-1000)
    std::cout << "Generating " << N << " random elements...\n";
    #pragma omp parallel for
    for (int i = 0; i < N; i++) {
        data[i] = (double)(rand() % 1001);
    }
    
    // Display first 10 and last 10 elements
    std::cout << "\nFirst 10 elements: ";
    for (int i = 0; i < 10; i++) {
        std::cout << data[i] << " ";
    }
    std::cout << "\nLast 10 elements: ";
    for (int i = N - 10; i < N; i++) {
        std::cout << data[i] << " ";
    }
    std::cout << "\n\n";
    
    // Variables for reduction
    double minimum = DBL_MAX;
    double maximum = DBL_MIN;
    double sum = 0.0;
    
    // Parallel region with reduction for min, max, and sum
    std::cout << "Computing statistics using OpenMP parallel reduction...\n";
    #pragma omp parallel for reduction(min:minimum) reduction(max:maximum) reduction(+:sum)
    for (int i = 0; i < N; i++) {
        if (data[i] < minimum) minimum = data[i];
        if (data[i] > maximum) maximum = data[i];
        sum += data[i];
    }
    
    double mean = sum / N;
    
    // Display results
    std::cout << "\n========== RESULTS ==========\n";
    std::cout << "Total elements: " << N << "\n";
    std::cout << "Minimum value: " << minimum << "\n";
    std::cout << "Maximum value: " << maximum << "\n";
    std::cout << "Sum: " << sum << "\n";
    std::cout << "Mean (Average): " << mean << "\n";
    std::cout << "=============================\n";
    
    return 0;
}
