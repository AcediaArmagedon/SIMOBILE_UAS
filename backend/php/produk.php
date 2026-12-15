<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
$conn = new mysqli("localhost", "hybrid_160422147", "ubaya", "hybrid_160422147");
if ($conn->connect_error) {
  die("Connection failed: " . $conn->connect_error);
}
if (isset($_GET['id'])) {
  $id = intval($_GET['id']);
  $sql = "SELECT * FROM produk WHERE id=$id";
  $result = $conn->query($sql);
  echo json_encode($result->fetch_assoc());
} else {
  $sql = "SELECT * FROM produk ORDER BY id DESC";
  $result = $conn->query($sql);
  $data = array();
  if ($result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
      $data[] = $row;
    }
  }
  echo json_encode($data);
}
$conn->close();
?>
