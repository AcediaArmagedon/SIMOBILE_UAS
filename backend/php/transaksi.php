<?php
// Week 8 Nested JSON: Mengembalikan daftar transaksi beserta objek pelanggan & array items di dalamnya
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
$conn = new mysqli("localhost", "hybrid_160422147", "ubaya", "hybrid_160422147");
if ($conn->connect_error) {
  die("Connection failed: " . $conn->connect_error);
}
$sql = "SELECT * FROM transaksi ORDER BY tanggal DESC";
$result = $conn->query($sql);
$data = array();
if ($result->num_rows > 0) {
  while ($row = $result->fetch_assoc()) {
    $tid = $row['id'];
    $row['pelanggan'] = array(
      "nama" => $row['nama_pelanggan'],
      "telepon" => $row['telepon_pelanggan'],
      "alamat" => $row['alamat_pelanggan']
    );
    $row['cabang'] = array(
      "id" => intval($row['cabang_id']),
      "nama" => $row['nama_cabang'],
      "alamat" => "Surabaya"
    );
    $sqlItems = "SELECT * FROM transaksi_detail WHERE transaksi_id='$tid'";
    $resItems = $conn->query($sqlItems);
    $items = array();
    if ($resItems && $resItems->num_rows > 0) {
      while ($item = $resItems->fetch_assoc()) {
        $items[] = $item;
      }
    }
    $row['items'] = $items;
    $data[] = $row;
  }
}
echo json_encode($data);
$conn->close();
?>
