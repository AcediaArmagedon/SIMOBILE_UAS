<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
$conn = new mysqli("localhost", "hybrid_160422147", "ubaya", "hybrid_160422147");
if ($conn->connect_error) {
  die("Connection failed: " . $conn->connect_error);
}
extract($_POST);
$stmt = $conn->prepare("INSERT INTO produk (nama, kategori, hargaBeli, hargaJual, stok, foto, deskripsi) VALUES (?, ?, ?, ?, ?, ?, ?)");
$stmt->bind_param("ssiiiss", $nama, $kategori, $hargaBeli, $hargaJual, $stok, $foto, $deskripsi);
if ($stmt->execute()) {
  $arr = ["result" => "success", "id" => $stmt->insert_id];
} else {
  $arr = ["result" => "error", "message" => "Gagal simpan data produk"];
}
echo json_encode($arr);
$stmt->close();
$conn->close();
?>
