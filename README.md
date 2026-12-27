# VoltASEAN: Atlas Kelistrikan ASEAN (2015-2024)

Aplikasi dashboard visualisasi data interaktif berbasis web menggunakan **HTML, CSS, JavaScript (React 19 + Next.js 15 App Router), Chart.js 4, dan D3-Geo** untuk menganalisis transisi energi, peta geospasial kelistrikan (GIS Point & Poligon), porsi energi terbarukan, bauran sumber pembangkit, serta intensitas karbon pada 10 negara ASEAN periode **2015-2024**.

## Link Deployment & Repository

- **URL Aplikasi (Vercel):** [https://voltasean.vercel.app](https://voltasean.vercel.app)
- **Repository GitHub:** [https://github.com/Ghilbranalf/voltasean](https://github.com/Ghilbranalf/voltasean)

## Tujuan Dashboard

1. Menyajikan gambaran transisi energi sektor kelistrikan Indonesia sepanjang satu dekade terakhir (2015-2024) dalam bentuk visualisasi interaktif yang mudah dipahami.
2. Membandingkan kinerja energi terbarukan, kapasitas pembangkitan listrik, emisi GRK, dan intensitas karbon Indonesia terhadap sembilan negara ASEAN lainnya.
3. Menampilkan sebaran spasial pembangkit listrik nyata beserta batas administratif provinsi/daerah, nama kota, zona klaster pembangkit (poligon), dan komposisi sumber energi per negara dan per tahun.

## Sumber & Deskripsi Dataset

- **Sumber Dataset Terbuka:**
  - [Our World in Data Energy Dataset (`owid/energy-data`)](https://github.com/owid/energy-data) (Ember Yearly Electricity Data & Energy Institute Statistical Review) untuk data kelistrikan 10 negara ASEAN periode 2015-2024.
  - [Global Power Plant Database (World Resources Institute / WRI)](https://github.com/wri/global-power-plant-database) untuk **273 point koordinat nyata pembangkit listrik** (`latitude`, `longitude`, kapasitas MW, dan jenis bahan bakar) di 10 negara ASEAN.
  - [geoBoundaries (ADM1)](https://www.geoboundaries.org/) & [Natural Earth](https://www.naturalearthdata.com/) untuk poligon batas 10 negara ASEAN (`1:50m`), **272 poligon batas provinsi/daerah (`Admin-1`)**, dan **386 titik nama kota utama**.
- **Cakupan Data:** 10 negara ASEAN (Brunei Darussalam, Filipina, Indonesia, Kamboja, Laos, Malaysia, Myanmar, Singapura, Thailand, dan Vietnam) selama rentang tahun **2015-2024** (total 100 baris observasi tahunan).
- **Berkas Data Lokal:** Tersedia pada folder `public/data/`:
  - [`asean-energy-2015-2024.json`](public/data/asean-energy-2015-2024.json) & [`asean-energy-2015-2024.csv`](public/data/asean-energy-2015-2024.csv) (dapat diunduh langsung lewat tombol **Unduh CSV** di dashboard).
  - [`asean-geo.json`](public/data/asean-geo.json) (poligon batas 10 negara ASEAN).
  - [`asean-admin1.json`](public/data/asean-admin1.json) (272 poligon batas provinsi/daerah ASEAN).
  - [`asean-cities.json`](public/data/asean-cities.json) (386 kota utama ASEAN).
  - [`asean-power-plants.json`](public/data/asean-power-plants.json) (273 titik pembangkit listrik WRI).
- **Atribut Utama yang Digunakan:**
  - `electricity_generation` & `electricity_demand`: total pembangkitan dan permintaan listrik tahunan (TWh) beserta neraca ekspor/impor grid.
  - `fossil_electricity` & `renewables_electricity`: produksi listrik dari sumber fosil vs. energi terbarukan (TWh).
  - `renewables_share_elec`, `fossil_share_elec`, & `coal_share_elec`: proporsi energi terbarukan, fosil, dan batu bara (%).
  - `per_capita_electricity`: konsumsi listrik per kapita (`kWh/orang`).
  - `greenhouse_gas_emissions` & `carbon_intensity_elec`: emisi GRK sektor listrik (`MtCO2e`) dan intensitas karbon (`gCO2/kWh`).
  - `coal_electricity`, `gas_electricity`, `oil_electricity`, `hydro_electricity`, `biofuel_electricity`, `other_renewable_exc_biofuel_electricity`, `solar_electricity`, `wind_electricity`: rincian produksi listrik per sumber (TWh).

## Penjelasan Visualisasi

Dashboard menyediakan **Timeline Scrubber & tombol Putar/Jeda (2015-2024)**, **Custom Metric Dropdown** bertema gelap-biru (`src/components/MetricDropdown.jsx`), serta pemilihan negara interaktif (lewat peta, batang grafik, daftar negara cepat, maupun tabel) yang menyinkronkan seluruh visualisasi secara real-time.

### 1. Peta Geospasial GIS Full-Screen Interaktif ASEAN (Poligon, Point, & Zoom Provinsi)
- **Komponen:** `src/components/AseanGeoMap.jsx` (`d3-geo` Mercator).
- **Fitur Utama:**
  - **Layer GIS Lengkap (Point & Poligon):** Menyediakan 7 sakelar layer di popover **Layer**: *Poligon Negara (Choropleth)*, *Batas & Nama Daerah*, *Poligon Zona Pembangkit* (poligon convex hull interaktif yang menghitung luas klaster dalam `km²` dan total kapasitas MW), *Point Pembangkit (273 menara SUTET kontras tinggi)*, *Jaringan Grid APG*, *Label Nama Point*, dan *Gelembung Kapasitas TWh*.
  - **Zoom Progresif Bergaya Peta Digital (hingga `28x`):** Klik negara, klik langsung provinsi/daerah, gunakan kontrol `+` / `-`, scroll mouse, atau double-click. Semakin dekat zoom, garis batas antar provinsi (`272 Admin-1`), nama daerah/provinsi lokal, serta **386 titik & nama kota** muncul secara progresif.
  - **Koordinat Latitude & Longitude Real-Time:** Grid graticule adaptif (`10° / 5° / 2° / 1°`), label derajat di tepi peta, garis bidik crosshair saat memilih point pembangkit, dan pembacaan `LAT / LON` mengikuti posisi kursor.
  - **Jaringan Transmisi & Aliran Ekspor Listrik ASEAN (APG):** Menampilkan koridor interkoneksi lintas batas (Laos-Thailand, Laos-Vietnam, Laos-Kamboja, LTMS-PIP ke Malaysia & Singapura, serta Sarawak-Kalimantan Barat) dan jaringan backbone SUTET domestik saat fokus 1 negara.
  - **6 Metrik Choropleth + Timeline Player (2015-2024)** serta panel telemetri negara & direktori pembangkit (filter `Semua / Hijau / Fosil`) dengan mode **Layar Penuh**.

### 2. Line Chart: Tren Pembangkitan Listrik & Intensitas Karbon (2015-2024)
- **Komponen:** `src/components/TrendLineChart.jsx` (`Chart.js`, `type: 'line'`).
- **Fungsi:** Menampilkan tren historis 10 tahun energi fosil vs. terbarukan (TWh) atau Intensitas Karbon (`gCO2/kWh`), dilengkapi tombol pembanding **vs. Rata-rata ASEAN** serta klik titik tahun langsung pada grafik.
- **Temuan Utama (Indonesia 2015-2024):** Total pembangkitan listrik meningkat dari 243,28 TWh (2015) menjadi 371,54 TWh (2024). Produksi energi terbarukan tumbuh dari 33,56 TWh (2015) menjadi 67,21 TWh (2024), dengan porsi terbarukan 18,09% pada 2024.

### 3. Bar Chart: Perbandingan Peringkat 10 Negara ASEAN
- **Komponen:** `src/components/AseanBarChart.jsx` (`Chart.js`, `type: 'bar'`, `indexAxis: 'y'`).
- **Fungsi:** Membandingkan seluruh 10 negara ASEAN secara sinkron dengan 6 metrik pilihan lewat custom dropdown (**Porsi Energi Terbarukan**, **Total Pembangkitan Listrik**, **Listrik per Kapita**, **Ketergantungan Batu Bara**, **Emisi GRK Sektor Listrik**, dan **Intensitas Karbon Listrik**). Negara terpilih disorot warna biru terang dan setiap batang dapat diklik untuk memindah fokus.
- **Temuan Utama (2024):** Indonesia menempati peringkat #1 total produksi listrik ASEAN (371,54 TWh) dan peringkat #7 porsi energi terbarukan (18,09%), di bawah Laos (76,72%), Myanmar (47,86%), dan Vietnam (42,28%).

### 4. Pie Chart: Komposisi Bauran Pembangkit Listrik
- **Komponen:** `src/components/MixPieChart.jsx` (`Chart.js`, `type: 'pie'`) dilengkapi daftar rincian interaktif (sorotan dua arah saat hover).
- **Fungsi:** Memperlihatkan proporsi Batu Bara, Gas Alam, Minyak, Hidro, Bioenergi, Panas Bumi & Lainnya, serta Surya & Angin.
- **Temuan Utama (Indonesia 2024):** Batu bara mendominasi 61,5% bauran listrik (228,43 TWh), diikuti gas alam 18,5% (68,78 TWh), hidro 7,3% (27,29 TWh), bioenergi 5,7% (21,33 TWh), panas bumi & lainnya 4,5% (16,77 TWh), minyak 1,9% (7,12 TWh), serta surya & angin 0,5% (1,82 TWh).

### 5. Tabel Data Interaktif & Unduh CSV
- **Komponen:** `src/components/AseanDataTable.jsx`.
- Menampilkan seluruh 10 negara ASEAN dengan pencarian cepat, pengurutan kolom naik/turun, indikator bar mini untuk porsi terbarukan, dan tombol **Unduh CSV**.

## Screenshot Tampilan Dashboard

### Tampilan Desktop (1440px)

**Peta Geospasial GIS Full-Screen & Telemetri (Indonesia 2024):**
![Tampilan Desktop Peta Full-Screen](screenshots/desktop-overview.png)

**Zoom Provinsi, Nama Daerah/Kota, Point Pembangkit & Poligon Zona (Indonesia):**
![Tampilan Desktop Zoom Provinsi dan Point](screenshots/desktop-map-zoom.png)

**Line Chart (Tren 2015-2024):**
![Tampilan Desktop Line Chart](screenshots/desktop-line-chart.png)

**Bar Chart & Pie Chart:**
![Tampilan Desktop Bar dan Pie Chart](screenshots/desktop-bar-pie.png)

**Tabel Data ASEAN:**
![Tampilan Desktop Tabel Data](screenshots/desktop-table.png)

### Tampilan Smartphone (390px)

| Ringkasan & Navigasi Mobile | Grafik Responsif Mobile |
| :---: | :---: |
| ![Tampilan Mobile Overview](screenshots/mobile-overview.png) | ![Tampilan Mobile Charts](screenshots/mobile-charts.png) |

## Teknologi & Struktur Proyek

- **Framework & Library:** React 19, Next.js 15 (App Router), CSS3 responsif, [Chart.js 4.4.7](https://www.chartjs.org/), dan [D3-Geo](https://d3js.org/d3-geo).
- **Tipografi & Desain:** Plus Jakarta Sans & IBM Plex Mono melalui `next/font/google` (tabular numbers), tema gelap-biru kontras tinggi (WCAG AA), sistem border-radius seragam (`8px` kontrol / `12px` permukaan), dan tata letak responsif desktop hingga smartphone.
- **Aksesibilitas:** Navigasi penuh via keyboard (`Tab`, `Enter`, `ArrowUp/Down`, `Escape`) dan target sentuh responsif untuk perangkat mobile.

```text
voltasean/
├── package.json
├── next.config.mjs
├── vercel.json
├── public/
│   └── data/
│       ├── asean-energy-2015-2024.json
│       ├── asean-energy-2015-2024.csv
│       ├── asean-geo.json
│       ├── asean-admin1.json
│       ├── asean-cities.json
│       └── asean-power-plants.json
├── src/
│   ├── app/
│   │   ├── icon.svg
│   │   ├── layout.jsx
│   │   ├── not-found.jsx
│   │   ├── page.jsx
│   │   └── globals.css
│   ├── components/
│   │   ├── DashboardClient.jsx
│   │   ├── Navbar.jsx
│   │   ├── MetricDropdown.jsx
│   │   ├── AseanGeoMap.jsx
│   │   ├── TrendLineChart.jsx
│   │   ├── AseanBarChart.jsx
│   │   ├── MixPieChart.jsx
│   │   ├── AseanDataTable.jsx
│   │   ├── RevealSection.jsx
│   │   └── FooterBanner.jsx
│   └── lib/
│       └── energyUtils.js
├── screenshots/
└── README.md
```

## Cara Menjalankan Secara Lokal

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan mode pengembangan
npm run dev

# 3. Buka di browser:
# http://localhost:3000
```
