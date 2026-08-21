// 1. DATA DEFAULT ALTERNATIF (MENU MAKANAN - HANYA 2 ALTERNATIF)
export const DEFAULT_ALTS = [
    {
        id: "1",
        name: "Ayam Geprek",
        price: 15000,
        lauk: "Ayam",
        moodScores: {
            "Marah": 9,
            "Sedih": 7,
            "Stress": 8,
            "Netral": 5
        }
    },
    {
        id: "2",
        name: "Nasi Padang (Rendang)",
        price: 22000,
        lauk: "Daging",
        moodScores: {
            "Marah": 6,
            "Sedih": 8,
            "Stress": 9,
            "Netral": 7
        }
    }
];

// Random Index (RI) Saaty untuk n = 1 sampai 10
export const RANDOM_INDEX = {
    1: 0.00,
    2: 0.00,
    3: 0.58,
    4: 0.90,
    5: 1.12,
    6: 1.24,
    7: 1.32,
    8: 1.41,
    9: 1.45,
    10: 1.49
};

// 2. STATE GLOBAL APLIKASI
export let state = {
    alternatives: [],
    criteriaSliders: {
        mood_lauk: 0, // 0 = sama penting, -8 = mood sangat dominan (9), +8 = lauk sangat dominan (1/9)
        mood_harga: 0,
        lauk_harga: 0
    },
    selectedMood: "Netral",
    preferredLauk: "Semua",
    maxBudget: 25000,
    isAdmin: false,
    
    manualMode: {
        criteria: false,
        Mood: false,
        Lauk: false,
        Harga: false
    },
    
    manualMatrices: {
        Mood: null,
        Lauk: null,
        Harga: null
    }
};

// 3. FUNGSI LOAD & SAVE STATE
export function loadState() {
    state.isAdmin = sessionStorage.getItem("spk_ahp_is_admin") === "true";

    const saved = localStorage.getItem("spk_ahp_state");
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            const adminStatus = state.isAdmin;
            
            Object.assign(state, parsed);
            state.isAdmin = adminStatus;
            state.preferredLauk = "Semua";
            
            if (!state.alternatives || state.alternatives.length === 0) {
                state.alternatives = [...DEFAULT_ALTS];
            } else {
                state.alternatives.forEach(alt => {
                    if (alt.lauk === "Seafood") {
                        alt.lauk = "Ikan";
                    }
                    if (!alt.moodScores || !alt.moodScores["Marah"]) {
                        alt.moodScores = {
                            "Marah": alt.moodScores?.["Stres/Sedih"] || 6,
                            "Sedih": alt.moodScores?.["Stres/Sedih"] || 7,
                            "Stress": alt.moodScores?.["Stres/Sedih"] || 8,
                            "Netral": alt.moodScores?.["Senang"] || 5
                        };
                    }
                });
            }
        } catch (e) {
            console.error("Error parsing saved state, using default", e);
            state.alternatives = [...DEFAULT_ALTS];
        }
    } else {
        state.alternatives = [...DEFAULT_ALTS];
    }
}

export function saveState() {
    localStorage.setItem("spk_ahp_state", JSON.stringify(state));
}
