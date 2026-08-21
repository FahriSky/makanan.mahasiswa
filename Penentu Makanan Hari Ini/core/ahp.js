import { state, RANDOM_INDEX } from './state.js';

// 1. FUNGSI UTAMA NORMALISASI MATRIKS
export function normalizeMatrix(matrix) {
    const n = matrix.length;
    const colSums = new Array(n).fill(0);
    for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
            colSums[j] += matrix[i][j];
        }
    }
    
    const normalized = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            normalized[i][j] = colSums[j] === 0 ? 0 : matrix[i][j] / colSums[j];
        }
    }
    return { normalized, colSums };
}

// 2. MENGHITUNG PRIORITY VECTOR (BOBOT PRIORITAS)
export function calculatePriorityVector(normalizedMatrix) {
    const n = normalizedMatrix.length;
    const weights = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
        let rowSum = 0;
        for (let j = 0; j < n; j++) {
            rowSum += normalizedMatrix[i][j];
        }
        weights[i] = rowSum / n;
    }
    return weights;
}

// 3. MENGHITUNG LAMBDA MAX
export function calculateLambdaMax(matrix, weights) {
    const n = matrix.length;
    const weightedSum = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            weightedSum[i] += matrix[i][j] * weights[j];
        }
    }
    let lambdaSum = 0;
    let validElements = 0;
    for (let i = 0; i < n; i++) {
        if (weights[i] > 0) {
            lambdaSum += weightedSum[i] / weights[i];
            validElements++;
        }
    }
    return validElements === 0 ? 0 : lambdaSum / validElements;
}

// 4. MENGHITUNG RASIO KONSISTENSI (CR)
export function calculateConsistency(matrix, weights) {
    const n = matrix.length;
    if (n <= 2) {
        return { n, lambdaMax: n, CI: 0, RI: 0, CR: 0, isConsistent: true };
    }
    const lambdaMax = calculateLambdaMax(matrix, weights);
    const ci = (lambdaMax - n) / (n - 1);
    const ri = RANDOM_INDEX[n] || 1.49;
    const cr = ri === 0 ? 0 : ci / ri;
    
    return {
        n,
        lambdaMax,
        CI: ci,
        RI: ri,
        CR: cr,
        isConsistent: cr < 0.1
    };
}

// 5. MENGUBAH NILAI SLIDER MENJADI SKALA AHP (1/9 S.D 9)
export function sliderToAhpValue(val) {
    const numVal = parseInt(val) || 0;
    const clampedVal = Math.max(-8, Math.min(8, numVal));
    if (clampedVal < 0) {
        return 1 - clampedVal; // -1 -> 2, -2 -> 3, ..., -8 -> 9
    } else if (clampedVal > 0) {
        return 1 / (1 + clampedVal); // 1 -> 1/2, 2 -> 1/3, ..., 8 -> 1/9
    }
    return 1; // 0 -> 1 (sama penting)
}

// 6. GENERASI MATRIKS PERBANDINGAN KRITERIA DARI SLIDER
export function getCriteriaMatrix() {
    const m_l = sliderToAhpValue(state.criteriaSliders.mood_lauk);
    const h_m = sliderToAhpValue(state.criteriaSliders.mood_harga); // Slider 2: Kiri (Harga) vs Kanan (Mood)
    const m_h = 1 / h_m; // m_h = Mood / Harga
    const l_h = sliderToAhpValue(state.criteriaSliders.lauk_harga);
    
    // Matriks Kriteria 3x3: [Mood, Lauk, Harga]
    const matrix = [
        [1, m_l, m_h],
        [1/m_l, 1, l_h],
        [1/m_h, 1/l_h, 1]
    ];
    return matrix;
}

// 7. PENILAIAN ALTERNATIF DENGAN ATRIBUT SECARA OTOMATIS
export function getAlternativeMatrix(criterion) {
    const alts = state.alternatives;
    const n = alts.length;
    
    if (n === 0) return [];
    
    // Buat matriks n x n
    const matrix = Array.from({ length: n }, () => new Array(n).fill(1));
    
    if (criterion === "Harga") {
        // Harga: Semakin murah, semakin baik
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) {
                    matrix[i][j] = 1;
                } else {
                    const priceI = alts[i].price;
                    const priceJ = alts[j].price;
                    matrix[i][j] = priceJ / priceI; // Rasio harga terbalik (cheaper is better)
                }
            }
        }
    } else if (criterion === "Mood") {
        // Mood: Berdasarkan kecocokan mood
        const mood = state.selectedMood;
        const scores = alts.map(alt => alt.moodScores[mood] || 5);
        
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) {
                    matrix[i][j] = 1;
                } else {
                    matrix[i][j] = scores[i] / scores[j];
                }
            }
        }
    } else if (criterion === "Lauk") {
        // Jenis Lauk: Sesuai preferensi lauk
        const pref = state.preferredLauk;
        const scores = alts.map(alt => {
            if (pref === "Semua") return 5;
            return alt.lauk === pref ? 9 : 1;
        });
        
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) {
                    matrix[i][j] = 1;
                } else {
                    matrix[i][j] = scores[i] / scores[j];
                }
            }
        }
    }
    
    return matrix;
}

// 8. PIPELINE UTAMA AHP & SINTESIS PERINGKAT AKHIR
export function runAHP() {
    const alts = state.alternatives;
    if (alts.length === 0) return { ranking: [], criteria: null, altMatrices: {} };
    
    // STEP 1: Matriks Kriteria
    const criteriaMatrix = getCriteriaMatrix();
    const critNorm = normalizeMatrix(criteriaMatrix);
    const criteriaWeights = calculatePriorityVector(critNorm.normalized);
    const criteriaConsistency = calculateConsistency(criteriaMatrix, criteriaWeights);
    
    const criteriaResult = {
        matrix: criteriaMatrix,
        weights: criteriaWeights,
        consistency: criteriaConsistency
    };
    
    // STEP 2: Matriks Alternatif per Kriteria
    const criteriaNames = ["Mood", "Lauk", "Harga"];
    const altWeights = [];
    const altMatricesResult = {};
    
    criteriaNames.forEach((crit, critIdx) => {
        let matrix;
        if (state.manualMode[crit] && state.manualMatrices[crit] && state.manualMatrices[crit].length === alts.length) {
            matrix = state.manualMatrices[crit];
        } else {
            matrix = getAlternativeMatrix(crit);
        }
        
        const norm = normalizeMatrix(matrix);
        const weights = calculatePriorityVector(norm.normalized);
        const consistency = calculateConsistency(matrix, weights);
        
        altMatricesResult[crit] = {
            rawMatrix: matrix,
            normalizedMatrix: norm.normalized,
            weights: weights,
            consistency: consistency
        };
        
        altWeights.push(weights);
    });
    
    // STEP 3: Sintesis Skor Akhir
    const ranking = alts.map((alt, altIdx) => {
        let score = 0;
        criteriaWeights.forEach((critWeight, critIdx) => {
            score += critWeight * altWeights[critIdx][altIdx];
        });
        
        const overBudget = alt.price > state.maxBudget;
        
        return {
            id: alt.id,
            name: alt.name,
            price: alt.price,
            lauk: alt.lauk,
            score: score,
            overBudget: overBudget
        };
    });
    
    // Urutkan: Non-Overbudget di atas, skor tinggi di atas
    ranking.sort((a, b) => {
        if (a.overBudget && !b.overBudget) return 1;
        if (!a.overBudget && b.overBudget) return -1;
        return b.score - a.score;
    });
    
    ranking.forEach((item, idx) => {
        item.rank = idx + 1;
    });
    
    return {
        ranking,
        criteria: criteriaResult,
        altMatrices: altMatricesResult
    };
}
