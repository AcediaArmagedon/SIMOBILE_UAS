<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
$conn = new mysqli("localhost", "hybrid_160422147", "ubaya", "hybrid_160422147");
if ($conn->connect_error) {
  die("Connection failed: " . $conn->connect_error);
}
extract($_POST);
$stmt = $conn->prepare("DELETE FROM produk WHERE id=?");
$stmt->bind_param("i", $id);
if ($stmt->execute()) {
  $arr = ["result" => "success"];
} else {
  $arr = ["result" => "error", "message" => "Gagal menghapus data produk"];
}
echo json_encode($arr);
$stmt->close();
$conn->close();
?>
