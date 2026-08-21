<?php
// koneksi.php - Database connection setup for PHP Native
$host     = "localhost";
$username = "root";
$password = "";
$dbname   = "db_makanan"; // Ubah sesuai nama database MySQL Anda

// Buat koneksi ke database MySQL
$conn = new mysqli($host, $username, $password, $dbname);

// Periksa koneksi
if ($conn->connect_error) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'status'  => 'error',
        'message' => 'Koneksi database gagal: ' . $conn->connect_error
    ]);
    exit();
}

// Set charset ke utf8mb4
$conn->set_charset("utf8mb4");
?>
