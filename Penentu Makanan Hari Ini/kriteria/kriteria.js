import { state, saveState } from '../core/state.js';
import { runAHP, sliderToAhpValue } from '../core/ahp.js';
import { updateDashboard } from '../rekomendasi/rekomendasi.js';

// 1. INISIALISASI MODUL KRITERIA
export function initKriteria() {
    setupCriteriaSliders();
    updateKriteriaTab();
}

// 2. SETUP SLIDERS & BIND EVENTS
export function setupCriteriaSliders() {
    const sliders = [
        { id: "slider_mood_lauk", key: "mood_lauk" },
        { id: "slider_mood_harga", key: "mood_harga" },
        { id: "slider_lauk_harga", key: "lauk_harga" }
    ];
    
    sliders.forEach(s => {
        const el = document.getElementById(s.id);
        const indicator = document.getElementById(`${s.id}_val`);
        if (!el) return;
        
        el.value = state.criteriaSliders[s.key];
        updateSliderIndicator(indicator, el.value);
        
        // Input Event (update real-time saat diseret)
        el.oninput = (e) => {
            const val = parseInt(e.target.value);
            state.criteriaSliders[s.key] = val;
            updateSliderIndicator(indicator, val);
            saveState();
            
            updateKriteriaTab();
            updateDashboard(); // Perbarui skor akhir di dashboard secara instan
        };
    });
}

// Helper untuk memperbarui teks label di atas slider (Skala 1 s.d 9)
function updateSliderIndicator(indicatorEl, val) {
    if (!indicatorEl) return;
    const numVal = parseInt(val) || 0;
    const clampedVal = Math.max(-8, Math.min(8, numVal));
    const scale = 1 + Math.abs(clampedVal);
    
    if (clampedVal < 0) {
        indicatorEl.textContent = `Kiri Lebih Penting: Skala ${scale}`;
    } else if (clampedVal > 0) {
        indicatorEl.textContent = `Kanan Lebih Penting: Skala ${scale}`;
    } else {
        indicatorEl.textContent = `Sama Penting (Skala 1)`;
    }
}

// 3. RENDERING KARTU BOBOT & STATUS KONSISTENSI KRITERIA
export function updateKriteriaTab() {
    const results = runAHP();
    const critResult = results.criteria;
    if (!critResult) return;
    
    const weights = critResult.weights;
    const cons = critResult.consistency;
    
    // Render Weight Cards
    const weightsContainer = document.getElementById("criteriaWeightsContainer");
    if (weightsContainer) {
        weightsContainer.innerHTML = `
            <div class="weight-card">
                <div class="weight-label">Mood</div>
                <div class="weight-value">${(weights[0] * 100).toFixed(1)}%</div>
            </div>
            <div class="weight-card">
                <div class="weight-label">Jenis Lauk</div>
                <div class="weight-value">${(weights[1] * 100).toFixed(1)}%</div>
            </div>
            <div class="weight-card">
                <div class="weight-label">Harga</div>
                <div class="weight-value">${(weights[2] * 100).toFixed(1)}%</div>
            </div>
        `;
    }
    
    // Render Consistency Ratio Status
    const consistencyContainer = document.getElementById("consistencyContainer");
    if (consistencyContainer) {
        const isCons = cons.isConsistent;
        consistencyContainer.className = `consistency-card ${isCons ? 'consistent' : 'inconsistent'}`;
        
        consistencyContainer.innerHTML = `
            <div>
                <div>Matriks Perbandingan Kriteria: ${isCons ? 'KONSISTEN' : 'TIDAK KONSISTEN'}</div>
                <div class="consistency-details">
                    Rasio Konsistensi (CR): <strong>${cons.CR.toFixed(4)}</strong> ${isCons ? '(< 0.10) OK' : '(>= 0.10) Ulangi penilaian!'} <br>
                    λmax: ${cons.lambdaMax.toFixed(3)} | CI: ${cons.CI.toFixed(3)} | RI: ${cons.RI.toFixed(2)}
                </div>
            </div>
            <span class="consistency-badge">${isCons ? 'Konsisten' : 'Revisi'}</span>
        `;
    }
    
    // Control status tombol Simpan & Lanjutkan berdasarkan konsistensi (CR <= 0.10)
    const closeBtn = document.getElementById("closeCriteriaModalBtn");
    if (closeBtn) {
        const isCons = cons.isConsistent;
        if (isCons) {
            closeBtn.disabled = false;
            closeBtn.classList.remove("disabled");
            closeBtn.style.opacity = "1";
            closeBtn.style.cursor = "pointer";
            closeBtn.style.pointerEvents = "auto";
            closeBtn.style.background = "";
            closeBtn.innerHTML = `<i class="fas fa-check"></i> Simpan & Lanjutkan`;
        } else {
            closeBtn.disabled = true;
            closeBtn.classList.add("disabled");
            closeBtn.style.opacity = "0.45";
            closeBtn.style.cursor = "not-allowed";
            closeBtn.style.pointerEvents = "none";
            closeBtn.style.background = "#3a3d52";
            closeBtn.innerHTML = `<i class="fas fa-exclamation-triangle"></i> Revisi Penilaian (CR > 0.10)`;
        }
    }
}
