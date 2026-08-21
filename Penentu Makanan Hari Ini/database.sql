-- DDL Tabel riwayat_rekomendasi untuk MySQL
CREATE TABLE IF NOT EXISTS `riwayat_rekomendasi` (
  `id_riwayat` INT AUTO_INCREMENT PRIMARY KEY,
  `tanggal` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `mood_input` VARCHAR(50) NOT NULL,
  `budget_input` INT NOT NULL,
  `menu_rekomendasi` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
