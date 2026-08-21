import { state, saveState, DEFAULT_ALTS } from '../core/state.js';
import { updateDashboard, renderLaukPreferenceSelector } from '../rekomendasi/rekomendasi.js';

// 1. INISIALISASI MODUL KELOLA MENU
export function initKelolaMenu() {
    setupAlternativeModal();
    renderAlternativesTab();
}

// 2. RENDERING TAB KELOLA MENU (DENGAN SECURITY LOGIN ADMIN)
export function renderAlternativesTab() {
    const tabContent = document.getElementById("alternatifTabContent");
    if (!tabContent) return;
    
    if (!state.isAdmin) {
        // 2.1 Render Form Login Admin jika belum terautentikasi
        tabContent.innerHTML = `
            <div class="login-container">
                <div class="login-icon">
                    <i class="fas fa-lock"></i>
                </div>
                <h3>Login Admin</h3>
                <p style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 20px;">
                    Masukkan kredensial administrator untuk mengelola data menu makanan.
                </p>
                <form id="adminLoginForm">
                    <div class="form-group" style="text-align: left; margin-bottom: 12px;">
                        <label for="adminUsername">Username</label>
                        <input type="text" id="adminUsername" class="form-control" placeholder="Masukkan username" required value="admin">
                    </div>
                    <div class="form-group" style="text-align: left; margin-bottom: 20px;">
                        <label for="adminPassword">Password</label>
                        <input type="password" id="adminPassword" class="form-control" placeholder="••••••••" required>
                    </div>
                    <div id="loginErrorMessage" style="color: var(--danger); font-size: 0.8rem; margin-bottom: 12px; text-align: left;" class="d-none">
                        Username atau password salah!
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center; font-family: var(--font-main);">
                        <i class="fas fa-sign-in-alt"></i> Masuk
                    </button>
                </form>
            </div>
        `;
        
        const loginForm = document.getElementById("adminLoginForm");
        if (loginForm) {
            loginForm.onsubmit = (e) => {
                e.preventDefault();
                const user = document.getElementById("adminUsername").value.trim();
                const pass = document.getElementById("adminPassword").value.trim();
                const errMsg = document.getElementById("loginErrorMessage");
                
                if (user === "admin" && pass === "admin123") {
                    state.isAdmin = true;
                    sessionStorage.setItem("spk_ahp_is_admin", "true");
                    renderAlternativesTab();
                    updateDashboard();
                } else {
                    if (errMsg) errMsg.classList.remove("d-none");
                }
            };
        }
    } else {
        // 2.2 Render Interface Pengelolaan Menu Makanan jika sudah login
        tabContent.innerHTML = `
            <div class="card">
                <div class="alt-header-row">
                    <div>
                        <h2>Kelola Menu Makanan (Mode Admin)</h2>
                        <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px;">
                            Tambahkan, ubah, atau hapus menu makanan mahasiswa yang ingin dinilai dalam sistem ini.
                        </p>
                    </div>
                    <div style="display: flex; gap: 10px;">
                        <button id="addAlternativeBtn" class="btn btn-primary">
                            <i class="fas fa-plus"></i> Tambah Menu
                        </button>
                        <button id="adminLogoutBtn" class="btn btn-danger">
                            <i class="fas fa-sign-out-alt"></i> Keluar
                        </button>
                    </div>
                </div>
                
                <div id="alternativesGridContainer" class="alternatives-grid">
                    <!-- Rendered dynamically below -->
                </div>
            </div>
        `;
        
        const addBtn = document.getElementById("addAlternativeBtn");
        if (addBtn) {
            addBtn.onclick = () => {
                openAlternativeModal();
            };
        }
        
        const logoutBtn = document.getElementById("adminLogoutBtn");
        if (logoutBtn) {
            logoutBtn.onclick = () => {
                state.isAdmin = false;
                sessionStorage.removeItem("spk_ahp_is_admin");
                renderAlternativesTab();
                updateDashboard();
            };
        }
        
        const grid = document.getElementById("alternativesGridContainer");
        if (grid) {
            grid.innerHTML = state.alternatives.map(alt => `
                <div class="alternative-card" data-id="${alt.id}">
                    <div class="alt-name-price">
                        <div class="alt-card-name">${alt.name}</div>
                        <div class="alt-card-price">Rp ${alt.price.toLocaleString("id-ID")}</div>
                    </div>
                    <div class="alt-tags">
                        <span class="tag tag-lauk">Lauk: ${alt.lauk}</span>
                        <span class="tag tag-mood">Mood Cocok: ${Object.entries(alt.moodScores || {})
                            .filter(([_, score]) => score >= 7)
                            .map(([mood, _]) => mood)
                            .join(", ") || "Semua Mood"}</span>
                    </div>
                    <div class="alt-actions">
                        <button class="btn btn-secondary btn-sm edit-alt-btn" data-id="${alt.id}"><i class="fas fa-edit"></i> Edit</button>
                        <button class="btn btn-danger btn-sm delete-alt-btn" data-id="${alt.id}"><i class="fas fa-trash"></i> Hapus</button>
                    </div>
                </div>
            `).join("");
            
            grid.querySelectorAll(".edit-alt-btn").forEach(btn => {
                btn.onclick = () => {
                    openAlternativeModal(btn.dataset.id);
                };
            });
            
            grid.querySelectorAll(".delete-alt-btn").forEach(btn => {
                btn.onclick = () => {
                    if (confirm("Apakah Anda yakin ingin menghapus menu ini?")) {
                        state.alternatives = state.alternatives.filter(alt => alt.id !== btn.dataset.id);
                        state.manualMatrices = { Mood: null, Lauk: null, Harga: null };
                        saveState();
                        renderAlternativesTab();
                        renderLaukPreferenceSelector();
                        updateDashboard();
                    }
                };
            });
        }
    }
}

// 3. SETUP BINDINGS MODAL ALTERNATIF
function setupAlternativeModal() {
    const modal = document.getElementById("alternativeModal");
    const closeBtn = document.getElementById("closeModalBtn");
    const form = document.getElementById("alternativeForm");
    
    if (!modal || !form) return;
    
    closeBtn.onclick = () => {
        modal.classList.remove("active");
    };
    
    modal.onclick = (e) => {
        if (e.target === modal) modal.classList.remove("active");
    };
    
    form.onsubmit = (e) => {
        e.preventDefault();
        
        const altId = document.getElementById("modalAltId").value;
        const name = document.getElementById("modalAltName").value.trim();
        const price = parseInt(document.getElementById("modalAltPrice").value) || 0;
        const lauk = document.getElementById("modalAltLauk").value;
        
        const moodScores = {
            "Marah": parseInt(document.getElementById("scoreMarah").value),
            "Sedih": parseInt(document.getElementById("scoreSedih").value),
            "Stress": parseInt(document.getElementById("scoreStress").value),
            "Netral": parseInt(document.getElementById("scoreNetral").value)
        };
        
        if (!name) {
            alert("Nama makanan tidak boleh kosong!");
            return;
        }
        
        if (altId) {
            const idx = state.alternatives.findIndex(a => a.id === altId);
            if (idx !== -1) {
                state.alternatives[idx] = { id: altId, name, price, lauk, moodScores };
            }
        } else {
            const newId = String(Date.now());
            state.alternatives.push({ id: newId, name, price, lauk, moodScores });
        }
        
        state.manualMatrices = { Mood: null, Lauk: null, Harga: null };
        saveState();
        modal.classList.remove("active");
        
        renderAlternativesTab();
        renderLaukPreferenceSelector();
        updateDashboard();
    };
}

// 4. MEMBUKA MODAL FORM EDIT / TAMBAH
export function openAlternativeModal(id = null) {
    const modal = document.getElementById("alternativeModal");
    const form = document.getElementById("alternativeForm");
    const title = document.getElementById("modalTitle");
    
    if (!modal || !form) return;
    
    form.reset();
    
    if (id) {
        const alt = state.alternatives.find(a => a.id === id);
        if (!alt) return;
        
        title.textContent = "Edit Menu Makanan";
        document.getElementById("modalAltId").value = alt.id;
        document.getElementById("modalAltName").value = alt.name;
        document.getElementById("modalAltPrice").value = alt.price;
        document.getElementById("modalAltLauk").value = alt.lauk;
        
        document.getElementById("scoreMarah").value = alt.moodScores?.["Marah"] || 5;
        document.getElementById("scoreSedih").value = alt.moodScores?.["Sedih"] || 5;
        document.getElementById("scoreStress").value = alt.moodScores?.["Stress"] || 5;
        document.getElementById("scoreNetral").value = alt.moodScores?.["Netral"] || 5;
    } else {
        title.textContent = "Tambah Menu Makanan Baru";
        document.getElementById("modalAltId").value = "";
        
        document.getElementById("scoreMarah").value = 5;
        document.getElementById("scoreSedih").value = 5;
        document.getElementById("scoreStress").value = 5;
        document.getElementById("scoreNetral").value = 5;
    }
    
    modal.classList.add("active");
}
