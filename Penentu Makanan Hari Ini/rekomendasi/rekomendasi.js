import { state, saveState } from '../core/state.js';
import { runAHP } from '../core/ahp.js';

// 1. INSIALISASI MODUL REKOMENDASI
export function initRekomendasi() {
    renderMoodSelector();
    setupCalculateButton();
    setupCriteriaModalControls();
    
    // Sinkronisasi Budget Anggaran
    const budgetInput = document.getElementById("maxBudgetInput");
    if (budgetInput) {
        budgetInput.value = state.maxBudget;
        budgetInput.addEventListener("input", (e) => {
            state.maxBudget = parseInt(e.target.value) || 0;
            saveState();
        });
    }
    
    updateDashboard();
}

// 2. SETUP TOMBOL HITUNG REKOMENDASI
function setupCalculateButton() {
    const calcBtn = document.getElementById("calculateBtn");
    if (calcBtn) {
        calcBtn.addEventListener("click", () => {
            updateDashboard();
            const banner = document.getElementById("recommendationBannerContainer");
            if (banner && window.innerWidth < 992) {
                banner.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
}

// 3. CONTROL POPUP MODAL KRITERIA (SETELAH PILIH MOOD)
function setupCriteriaModalControls() {
    const closeBtn = document.getElementById("closeCriteriaModalBtn");
    const critModal = document.getElementById("criteriaModal");
    
    if (closeBtn && critModal) {
        closeBtn.addEventListener("click", () => {
            if (closeBtn.disabled) return;

            critModal.classList.remove("active");
            const budgetInput = document.getElementById("maxBudgetInput");
            if (budgetInput) budgetInput.focus();
        });
        
        critModal.addEventListener("click", (e) => {
            if (e.target === critModal) {
                if (!closeBtn.disabled) {
                    critModal.classList.remove("active");
                }
            }
        });
    }
}

// 4. RENDERING MOOD SELECTOR CARDS (4 MOOD: MARAH, SEDIH, STRESS, NETRAL)
export function renderMoodSelector() {
    const container = document.getElementById("moodSelectorContainer");
    if (!container) return;
    
    const moods = [
        { name: "Marah", emoji: "😡", desc: "Sedang emosi/kesal, butuh makanan pembakar energi" },
        { name: "Sedih", emoji: "😢", desc: "Sedang muram, butuh comfort food hangat yang menenangkan" },
        { name: "Stress", emoji: "🤯", desc: "Pikiran penat, butuh makanan segar/pedas pereda stres" },
        { name: "Netral", emoji: "😐", desc: "Kondisi biasa saja, fleksibel untuk pilihan menu apa pun" }
    ];
    
    container.innerHTML = moods.map(mood => `
        <div class="mood-option ${state.selectedMood === mood.name ? 'active' : ''}" data-mood="${mood.name}">
            <span class="mood-emoji">${mood.emoji}</span>
            <div class="mood-details">
                <span class="mood-name">${mood.name}</span>
                <span class="mood-desc">${mood.desc}</span>
            </div>
        </div>
    `).join("");
    
    // Bind Click Events
    container.querySelectorAll(".mood-option").forEach(opt => {
        opt.addEventListener("click", () => {
            container.querySelectorAll(".mood-option").forEach(o => o.classList.remove("active"));
            opt.classList.add("active");
            
            state.selectedMood = opt.dataset.mood;
            saveState();
            
            // Pop up kriteria otomatis begitu mood dipilih
            const notice = document.getElementById("selectedMoodNotice");
            if (notice) notice.textContent = state.selectedMood;
            
            const critModal = document.getElementById("criteriaModal");
            if (critModal) {
                critModal.classList.add("active");
            }
        });
    });
}

// 5. HELPER FUNCTION DUMMY UNTUK COMPATIBILITY (TIDAK LAGI MEMAKAI SELECTOR LAUK)
export function renderLaukPreferenceSelector() {
    // Preferensi jenis lauk telah dihapus sesuai permintaan user
}

// 6. RENDERING HASIL REKOMENDASI UTAMA & PERINGKAT (DASHBOARD)
export function updateDashboard() {
    const results = runAHP();
    const rankListContainer = document.getElementById("rankingsListContainer");
    const recBannerContainer = document.getElementById("recommendationBannerContainer");
    
    if (!rankListContainer) return;
    
    const validRanking = results.ranking;
    
    if (validRanking.length === 0) {
        rankListContainer.innerHTML = `
            <div class="text-center" style="padding:40px; color:var(--text-muted);">
                Belum ada alternatif menu makanan. Tambahkan di tab "Kelola Menu".
            </div>
        `;
        if (recBannerContainer) recBannerContainer.innerHTML = "";
        return;
    }
    
    // 6.1 Tampilkan Banner Rekomendasi Utama
    const bestChoice = validRanking.find(item => !item.overBudget);
    
    if (bestChoice && recBannerContainer) {
        recBannerContainer.innerHTML = `
            <div class="recommendation-banner">
                <div class="rec-badge">Rekomendasi Utama</div>
                <div class="rec-title">${bestChoice.name}</div>
                <div class="rec-meta">
                    <span><i class="fas fa-utensils"></i> ${bestChoice.lauk}</span>
                    <span><i class="fas fa-tag"></i> Rp ${bestChoice.price.toLocaleString("id-ID")}</span>
                    <span><i class="fas fa-percentage"></i> Skor AHP: ${(bestChoice.score * 100).toFixed(1)}%</span>
                </div>
                <div style="font-size:0.875rem; color:var(--text-secondary); max-width:500px; line-height:1.5;">
                    Berdasarkan kriteria <strong>Mood ${state.selectedMood}</strong> dan anggaran <strong>Rp ${state.maxBudget.toLocaleString("id-ID")}</strong>, menu ini memiliki nilai kecocokan tertinggi.
                </div>
            </div>
        `;
    } else if (recBannerContainer) {
        recBannerContainer.innerHTML = `
            <div class="recommendation-banner" style="background:linear-gradient(135deg, rgba(255, 82, 82, 0.15) 0%, rgba(255, 255, 255, 0.02) 100%); border-color: rgba(255, 82, 82, 0.3);">
                <div class="rec-badge" style="background:var(--danger)">Peringatan</div>
                <div class="rec-title" style="font-size:1.4rem;">Semua Menu Melebihi Anggaran!</div>
                <p style="font-size:0.875rem; color:var(--text-secondary);">Coba naikkan batas anggaran Anda atau tambahkan alternatif menu makanan yang lebih murah.</p>
            </div>
        `;
    }
    
    // 6.2 Tampilkan Daftar Peringkat Alternatif Menu (Maksimal 2 Hasil Terbaik)
    const topRanking = validRanking.slice(0, 2);
    const maxScore = Math.max(...topRanking.map(r => r.score));
    
    rankListContainer.innerHTML = topRanking.map((item, idx) => {
        const progressPct = maxScore > 0 ? (item.score / maxScore) * 100 : 0;
        const overBudgetBadge = item.overBudget ? `<span class="tag" style="background:rgba(255, 82, 82, 0.1); border-color:var(--danger); color:var(--danger); margin-left:8px;">Over Budget</span>` : "";
        
        return `
            <div class="ranking-item ${idx === 0 && !item.overBudget ? 'rank-1' : ''} ${item.overBudget ? 'over-budget' : ''}" style="${item.overBudget ? 'opacity: 0.5;' : ''}">
                <div class="rank-number">${idx + 1}</div>
                <div class="rank-details">
                    <div class="rank-name-row">
                        <span class="rank-name">${item.name} ${overBudgetBadge}</span>
                        <span class="rank-score">${(item.score * 100).toFixed(1)}%</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill" style="width: ${progressPct}%; ${idx === 0 && !item.overBudget ? 'background:var(--primary-gradient);' : 'background:#a0a5c1;'}"></div>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-top:5px; font-size:0.75rem;">
                        <span class="rank-price-tag">Rp ${item.price.toLocaleString("id-ID")}</span>
                        <span style="color:var(--text-muted);">Lauk: ${item.lauk}</span>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}
