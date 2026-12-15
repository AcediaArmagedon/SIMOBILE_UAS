-- Skema Database MySQL SIMOBILE (Referensi Backend PHP/MySQL sesuai Week 8, 9, 10)
CREATE TABLE IF NOT EXISTS `produk` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nama` varchar(100) NOT NULL,
  `kategori` varchar(50) NOT NULL,
  `hargaBeli` int NOT NULL,
  `hargaJual` int NOT NULL,
  `stok` int NOT NULL,
  `foto` varchar(500) DEFAULT '',
  `deskripsi` varchar(500) DEFAULT '',
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `transaksi` (
  `id` varchar(30) NOT NULL,
  `tanggal` datetime NOT NULL,
  `nama_pelanggan` varchar(100) NOT NULL,
  `telepon_pelanggan` varchar(30) DEFAULT '-',
  `alamat_pelanggan` varchar(255) DEFAULT '-',
  `cabang_id` int DEFAULT 1,
  `nama_cabang` varchar(100) DEFAULT 'Toko Makmur Jaya - Cabang Pusat (Rungkut)',
  `totalHarga` int NOT NULL,
  `totalKeuntungan` int NOT NULL,
  `metodePembayaran` varchar(30) NOT NULL,
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `transaksi_detail` (
  `id` int NOT NULL AUTO_INCREMENT,
  `transaksi_id` varchar(30) NOT NULL,
  `produkId` int NOT NULL,
  `namaProduk` varchar(100) NOT NULL,
  `hargaBeli` int NOT NULL,
  `hargaJual` int NOT NULL,
  `jumlah` int NOT NULL,
  `subtotal` int NOT NULL,
  PRIMARY KEY (`id`)
);
