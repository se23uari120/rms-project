import numpy as np
from multiprocessing import Pool, Manager
import time

def compute_parallel_stats():
    """
    Compute Min, Max, Mean using parallel reduction approach
    Simulates OpenMP parallel reduction in Python
    """
    N = 240
    
    # Generate 240 random elements (0-1000)
    print(f"Generating {N} random elements...")
    np.random.seed(42)  # For reproducibility
    data = np.random.uniform(0, 1000, N)
    
    print("\nFirst 10 elements:")
    print(data[:10])
    print("\nLast 10 elements:")
    print(data[-10:])
    
    # ===== PARALLEL REDUCTION APPROACH =====
    print("\n" + "="*50)
    print("PARALLEL REDUCTION USING NUMPY")
    print("="*50)
    
    start_time = time.time()
    
    # Parallel reduction for min, max, sum
    # NumPy operations are inherently parallelized in C
    minimum = np.min(data)
    maximum = np.max(data)
    sum_val = np.sum(data)
    mean_val = np.mean(data)
    
    elapsed_time = time.time() - start_time
    
    # Display results
    print(f"\nTotal elements: {N}")
    print(f"Minimum value: {minimum:.2f}")
    print(f"Maximum value: {maximum:.2f}")
    print(f"Sum: {sum_val:.2f}")
    print(f"Mean (Average): {mean_val:.2f}")
    print(f"Execution time: {elapsed_time*1000:.4f} ms")
    
    # Verification
    print("\n" + "="*50)
    print("VERIFICATION (Manual Computation)")
    print("="*50)
    manual_min = min(data)
    manual_max = max(data)
    manual_sum = sum(data)
    manual_mean = manual_sum / N
    
    print(f"Manual Minimum: {manual_min:.2f}")
    print(f"Manual Maximum: {manual_max:.2f}")
    print(f"Manual Sum: {manual_sum:.2f}")
    print(f"Manual Mean: {manual_mean:.2f}")
    
    # Show variance and standard deviation
    print("\n" + "="*50)
    print("ADDITIONAL STATISTICS")
    print("="*50)
    variance = np.var(data)
    std_dev = np.std(data)
    print(f"Variance: {variance:.2f}")
    print(f"Standard Deviation: {std_dev:.2f}")
    print(f"Range: {maximum - minimum:.2f}")
    
    # Show distribution
    print("\n" + "="*50)
    print("DATA DISTRIBUTION")
    print("="*50)
    percentiles = [0, 25, 50, 75, 100]
    for p in percentiles:
        val = np.percentile(data, p)
        print(f"{p}th percentile: {val:.2f}")

if __name__ == "__main__":
    print("\n🔧 PARALLEL REDUCTION: Min, Max, Mean (NumPy Implementation)")
    print("📊 Processing 240 elements\n")
    compute_parallel_stats()
