// Entry Point Aplikasi Utama (ES Modules)
import { loadState } from './core/state.js';
import { initRekomendasi, updateDashboard } from './rekomendasi/rekomendasi.js';
import { initKriteria, updateKriteriaTab } from './kriteria/kriteria.js';
import { renderPerhitunganTab } from './perhitungan/perhitungan.js';
import { initKelolaMenu, renderAlternativesTab } from './kelola_menu/kelola_menu.js';

document.addEventListener("DOMContentLoaded", () => {
    // 1. Muat state aplikasi dari penyimpanan lokal
    loadState();
    
    // 2. Inisialisasi masing-masing sub-modul
    initRekomendasi();
    initKriteria();
    initKelolaMenu();
    
    // 3. Inisialisasi Event Navigasi Tab SPA
    setupTabNavigation();
});

// Setup penanganan navigasi tab
function setupTabNavigation() {
    const tabs = document.querySelectorAll(".tab-btn");
    
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            // Nonaktifkan tab lama, aktifkan tab baru
            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            
            const target = tab.dataset.tab;
            document.querySelectorAll(".tab-content").forEach(content => {
                content.classList.remove("active");
            });
            
            const activeContent = document.getElementById(target);
            if (activeContent) {
                activeContent.classList.add("active");
            }
            
            // Re-render isi tab yang memerlukan update waktu-nyata saat diakses
            if (target === "dashboard") {
                updateDashboard();
            } else if (target === "alternatif") {
                renderAlternativesTab();
            } else if (target === "perhitungan") {
                renderPerhitunganTab();
            } else if (target === "kriteria") {
                updateKriteriaTab();
            }
        });
    });
}
