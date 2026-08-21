import { state } from '../core/state.js';
import { runAHP } from '../core/ahp.js';

let activeCalculationSubTab = "Kriteria"; // Kriteria, Mood, Lauk, Harga

// 1. RENDERING PANEL PERHITUNGAN AHP SECARA KESELURUHAN
export function renderPerhitunganTab() {
    const container = document.getElementById("perhitunganContainer");
    if (!container) return;
    
    const results = runAHP();
    const alts = state.alternatives;
    
    if (alts.length === 0) {
        container.innerHTML = `
            <div class="text-center" style="padding:40px; color:var(--text-muted);">
                Belum ada data untuk kalkulasi AHP. Tambahkan menu di tab "Kelola Menu".
            </div>
        `;
        return;
    }
    
    // Render tombol navigasi sub-tab matriks
    let html = `
        <div class="matrix-tabs">
            <button class="matrix-tab-btn ${activeCalculationSubTab === 'Kriteria' ? 'active' : ''}" data-subtab="Kriteria">Matriks Kriteria</button>
            <button class="matrix-tab-btn ${activeCalculationSubTab === 'Mood' ? 'active' : ''}" data-subtab="Mood">Alternatif (Mood)</button>
            <button class="matrix-tab-btn ${activeCalculationSubTab === 'Lauk' ? 'active' : ''}" data-subtab="Lauk">Alternatif (Lauk)</button>
            <button class="matrix-tab-btn ${activeCalculationSubTab === 'Harga' ? 'active' : ''}" data-subtab="Harga">Alternatif (Harga)</button>
        </div>
    `;
    
    if (activeCalculationSubTab === "Kriteria") {
        html += renderKriteriaMatrixDetail(results.criteria);
    } else {
        html += renderAlternativeMatrixDetail(activeCalculationSubTab, results.altMatrices[activeCalculationSubTab]);
    }
    
    container.innerHTML = html;
    
    // Bind click events ke tombol sub-tab
    container.querySelectorAll(".matrix-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            activeCalculationSubTab = btn.dataset.subtab;
            renderPerhitunganTab();
        });
    });
}

// Bind secara global ke window untuk kompatibilitas jika dipanggil inline
window.setCalculationSubTab = function(subTab) {
    activeCalculationSubTab = subTab;
    renderPerhitunganTab();
};

// 2. RENDERING MATRIKS KRITERIA
function renderKriteriaMatrixDetail(critResult) {
    if (!critResult) return "";
    
    const labels = ["Mood", "Jenis Lauk", "Harga"];
    const matrix = critResult.matrix;
    const weights = critResult.weights;
    const cons = critResult.consistency;
    
    let html = `
        <div class="matrix-section">
            <div class="matrix-title"><i class="fas fa-th"></i> Matriks Perbandingan Berpasangan Kriteria</div>
            <div class="matrix-table-wrapper">
                <table class="matrix-table">
                    <thead>
                        <tr>
                            <th>Kriteria</th>
                            <th>Mood</th>
                            <th>Jenis Lauk</th>
                            <th>Harga</th>
                            <th style="background: rgba(255, 111, 60, 0.1);">Bobot Prioritas</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    for (let i = 0; i < 3; i++) {
        html += `<tr><td class="header-cell">${labels[i]}</td>`;
        for (let j = 0; j < 3; j++) {
            html += `<td>${matrix[i][j].toFixed(3)}</td>`;
        }
        html += `<td class="highlight-cell">${(weights[i] * 100).toFixed(1)}% (${weights[i].toFixed(4)})</td></tr>`;
    }
    
    html += `
                    </tbody>
                </table>
            </div>
            
            <div class="consistency-card ${cons.isConsistent ? 'consistent' : 'inconsistent'}">
                <div>
                    <div>Status Konsistensi Matriks Kriteria: ${cons.isConsistent ? 'KONSISTEN' : 'TIDAK KONSISTEN'}</div>
                    <div class="consistency-details">
                        CR: <strong>${cons.CR.toFixed(4)}</strong> | λmax: ${cons.lambdaMax.toFixed(3)} | CI: ${cons.CI.toFixed(3)} | RI: ${cons.RI.toFixed(2)}
                    </div>
                </div>
            </div>
            
            <div class="explanation-panel">
                <h4>Penjelasan Langkah Perhitungan Kriteria:</h4>
                <ol>
                    <li><strong>Perbandingan:</strong> Slider kriteria memetakan dominansi kriteria (misal: Skala 3 berarti Kiri 3 kali lebih penting dari Kanan).</li>
                    <li><strong>Normalisasi:</strong> Setiap nilai sel dibagi dengan jumlah kolomnya masing-masing.</li>
                    <li><strong>Bobot Prioritas:</strong> Dihitung dengan merata-rata baris matriks yang ternormalisasi.</li>
                    <li><strong>Consistency Ratio (CR):</strong> Dihitung untuk memastikan perbandingan bersifat logis/konsisten. Jika CR < 0.1, maka penilaian valid.</li>
                </ol>
            </div>
        </div>
    `;
    
    return html;
}

// 3. RENDERING MATRIKS ALTERNATIF PER KRITERIA
function renderAlternativeMatrixDetail(criterion, altResult) {
    if (!altResult) return "";
    
    const alts = state.alternatives;
    const n = alts.length;
    const raw = altResult.rawMatrix;
    const weights = altResult.weights;
    
    let html = `
        <div class="matrix-section">
            <div class="matrix-title">
                <span><i class="fas fa-pizza-slice"></i> Matriks Perbandingan Alternatif (${criterion})</span>
                <span class="tag" style="background: rgba(255, 255, 255, 0.05); margin-left: 8px;">Kalkulasi Otomatis</span>
            </div>
            
            <div class="matrix-table-wrapper">
                <table class="matrix-table">
                    <thead>
                        <tr>
                            <th>Menu</th>
    `;
    
    alts.forEach(alt => {
        html += `<th>${alt.name}</th>`;
    });
    
    html += `
                            <th style="background: rgba(255, 111, 60, 0.1);">Bobot</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    for (let i = 0; i < n; i++) {
        html += `<tr><td class="header-cell">${alts[i].name}</td>`;
        for (let j = 0; j < n; j++) {
            html += `<td>${raw[i][j].toFixed(3)}</td>`;
        }
        html += `<td class="highlight-cell">${(weights[i] * 100).toFixed(1)}%</td></tr>`;
    }
    
    html += `
                    </tbody>
                </table>
            </div>
            
            <div class="consistency-card consistent">
                <div>
                    <div>Status Konsistensi Matriks: KONSISTEN</div>
                    <div class="consistency-details">
                        Metode perhitungan otomatis menggunakan rasio atribut menjamin matriks 100% konsisten (CR = 0.0000).
                    </div>
                </div>
            </div>
            
            <div class="explanation-panel">
                <h4>Rumus Matriks Otomatis untuk Kriteria "${criterion}":</h4>
                <p>
    `;
    
    if (criterion === "Harga") {
        html += `
            <strong>Harga (Cheaper is Better):</strong> Perbandingan sel dihitung dengan rumus: $a_{ij} = Price_j / Price_i$. <br>
            Sebagai contoh, jika Menu A seharga Rp 10.000 dan Menu B seharga Rp 20.000, maka perbandingannya adalah $20.000 / 10.000 = 2$, yang artinya Menu A dua kali lebih disukai daripada Menu B karena harganya setengah lebih murah.
        `;
    } else if (criterion === "Mood") {
        html += `
            <strong>Mood (Sesuai Kecocokan):</strong> Setiap menu memiliki skor kecocokan mood (skala 1-9) untuk mood saat ini (${state.selectedMood}). <br>
            Perbandingan sel dihitung dengan rumus: $a_{ij} = Score_i / Score_j$. Menu dengan kecocokan mood yang lebih tinggi akan mendapatkan prioritas lebih besar.
        `;
    } else if (criterion === "Lauk") {
        html += `
            <strong>Jenis Lauk (Sesuai Preferensi):</strong> Jika menu memiliki jenis lauk sesuai preferensi (${state.preferredLauk}), menu tersebut diberi skor kecocokan 9. Jika tidak, diberi skor 1. <br>
            Perbandingan sel dihitung dengan rumus: $a_{ij} = Score_i / Score_j$.
        `;
    }
    
    html += `
                </p>
            </div>
        </div>
    `;
    
    return html;
}
