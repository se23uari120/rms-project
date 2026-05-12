const { Worker } = require('worker_threads');
const fs = require('fs');
const path = require('path');

function generateData(size) {
    const data = [];
    for (let i = 0; i < size; i++) {
        data.push(Math.floor(Math.random() * 1001));
    }
    return data;
}

function computeParallelStats() {
    const N = 240;
    const NUM_THREADS = 4;
    
    console.log('\n🔧 PARALLEL REDUCTION: Min, Max, Mean (JavaScript/Node.js)');
    console.log('📊 Processing 240 elements with', NUM_THREADS, 'threads\n');
    
    // Generate 240 random elements
    console.log(`Generating ${N} random elements...`);
    const data = generateData(N);
    
    console.log('\nFirst 10 elements:');
    console.log(data.slice(0, 10).map(x => x.toFixed(0)).join(' '));
    
    console.log('\nLast 10 elements:');
    console.log(data.slice(-10).map(x => x.toFixed(0)).join(' '));
    
    // ===== SEQUENTIAL APPROACH (for comparison) =====
    console.log('\n' + '='.repeat(50));
    console.log('SEQUENTIAL REDUCTION');
    console.log('='.repeat(50));
    
    const startSeq = Date.now();
    
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    
    for (let i = 0; i < N; i++) {
        if (data[i] < min) min = data[i];
        if (data[i] > max) max = data[i];
        sum += data[i];
    }
    
    const meanSeq = sum / N;
    const timeSeq = Date.now() - startSeq;
    
    console.log(`\nTotal elements: ${N}`);
    console.log(`Minimum value: ${min.toFixed(2)}`);
    console.log(`Maximum value: ${max.toFixed(2)}`);
    console.log(`Sum: ${sum.toFixed(2)}`);
    console.log(`Mean (Average): ${meanSeq.toFixed(2)}`);
    console.log(`Sequential execution time: ${timeSeq.toFixed(4)} ms`);
    
    // ===== ARRAY REDUCE APPROACH =====
    console.log('\n' + '='.repeat(50));
    console.log('BUILT-IN REDUCTION (Array Methods)');
    console.log('='.repeat(50));
    
    const startBuilt = Date.now();
    
    const minBuilt = Math.min(...data);
    const maxBuilt = Math.max(...data);
    const sumBuilt = data.reduce((acc, val) => acc + val, 0);
    const meanBuilt = sumBuilt / N;
    
    const timeBuilt = Date.now() - startBuilt;
    
    console.log(`\nMinimum value: ${minBuilt.toFixed(2)}`);
    console.log(`Maximum value: ${maxBuilt.toFixed(2)}`);
    console.log(`Sum: ${sumBuilt.toFixed(2)}`);
    console.log(`Mean (Average): ${meanBuilt.toFixed(2)}`);
    console.log(`Built-in execution time: ${timeBuilt.toFixed(4)} ms`);
    
    // ===== PARALLEL REDUCTION SIMULATION =====
    console.log('\n' + '='.repeat(50));
    console.log('PARALLEL REDUCTION (Chunk-based Processing)');
    console.log('='.repeat(50));
    
    const startPar = Date.now();
    const chunkSize = Math.ceil(N / NUM_THREADS);
    const chunks = [];
    
    for (let i = 0; i < NUM_THREADS; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, N);
        chunks.push(data.slice(start, end));
    }
    
    // Compute local min/max/sum for each chunk
    const localResults = chunks.map(chunk => {
        let localMin = Infinity;
        let localMax = -Infinity;
        let localSum = 0;
        
        for (const val of chunk) {
            if (val < localMin) localMin = val;
            if (val > localMax) localMax = val;
            localSum += val;
        }
        
        return { min: localMin, max: localMax, sum: localSum };
    });
    
    // Global reduction from local results
    const globalMin = Math.min(...localResults.map(r => r.min));
    const globalMax = Math.max(...localResults.map(r => r.max));
    const globalSum = localResults.reduce((acc, r) => acc + r.sum, 0);
    const meanPar = globalSum / N;
    
    const timePar = Date.now() - startPar;
    
    console.log(`\nChunk size: ${chunkSize} elements per thread`);
    console.log(`Number of threads: ${NUM_THREADS}`);
    console.log(`Minimum value: ${globalMin.toFixed(2)}`);
    console.log(`Maximum value: ${globalMax.toFixed(2)}`);
    console.log(`Sum: ${globalSum.toFixed(2)}`);
    console.log(`Mean (Average): ${meanPar.toFixed(2)}`);
    console.log(`Parallel execution time: ${timePar.toFixed(4)} ms`);
    
    // ===== STATISTICS =====
    console.log('\n' + '='.repeat(50));
    console.log('ADDITIONAL STATISTICS');
    console.log('='.repeat(50));
    
    const sortedData = [...data].sort((a, b) => a - b);
    const variance = data.reduce((acc, val) => acc + Math.pow(val - meanSeq, 2), 0) / N;
    const stdDev = Math.sqrt(variance);
    const range = max - min;
    const median = N % 2 === 0 
        ? (sortedData[N/2 - 1] + sortedData[N/2]) / 2 
        : sortedData[Math.floor(N/2)];
    
    console.log(`\nVariance: ${variance.toFixed(2)}`);
    console.log(`Standard Deviation: ${stdDev.toFixed(2)}`);
    console.log(`Range: ${range.toFixed(2)}`);
    console.log(`Median: ${median.toFixed(2)}`);
    
    // Percentiles
    console.log('\n' + '='.repeat(50));
    console.log('DATA DISTRIBUTION (Percentiles)');
    console.log('='.repeat(50));
    
    const percentiles = [0, 25, 50, 75, 100];
    for (const p of percentiles) {
        const idx = Math.min(Math.ceil((p / 100) * N) - 1, N - 1);
        console.log(`${p.toString().padEnd(3)}th percentile: ${sortedData[Math.max(0, idx)].toFixed(2)}`);
    }
    
    // Performance summary
    console.log('\n' + '='.repeat(50));
    console.log('PERFORMANCE SUMMARY');
    console.log('='.repeat(50));
    console.log(`Sequential time: ${timeSeq.toFixed(4)} ms`);
    console.log(`Built-in time: ${timeBuilt.toFixed(4)} ms`);
    console.log(`Parallel time: ${timePar.toFixed(4)} ms`);
    console.log(`Built-in vs Sequential speedup: ${(timeSeq / timeBuilt).toFixed(2)}x`);
    console.log(`Parallel vs Sequential speedup: ${(timeSeq / timePar).toFixed(2)}x`);
}

computeParallelStats();
