<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
$conn = new mysqli("localhost", "hybrid_160422147", "ubaya", "hybrid_160422147");
if ($conn->connect_error) {
  die("Connection failed: " . $conn->connect_error);
}
extract($_POST);
$stmt = $conn->prepare("UPDATE produk SET nama=?, kategori=?, hargaBeli=?, hargaJual=?, stok=?, foto=?, deskripsi=? WHERE id=?");
$stmt->bind_param("ssiiissi", $nama, $kategori, $hargaBeli, $hargaJual, $stok, $foto, $deskripsi, $id);
if ($stmt->execute()) {
  $arr = ["result" => "success"];
} else {
  $arr = ["result" => "error", "message" => "Gagal update data produk"];
}
echo json_encode($arr);
$stmt->close();
$conn->close();
?>
