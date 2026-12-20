# VoltASEAN: Atlas Kelistrikan ASEAN (2015-2024)

Aplikasi dashboard visualisasi data interaktif berbasis web menggunakan **React 19, Next.js 15 (App Router), Chart.js 4, dan D3-Geo** untuk menganalisis transisi energi, peta geospasial kelistrikan, porsi energi terbarukan, bauran sumber pembangkit, serta intensitas karbon pada 10 negara ASEAN periode **2015-2024**.

## Link Deployment & Repository

- **URL Aplikasi (Vercel):** [https://voltasean.vercel.app](https://voltasean.vercel.app)
- **Repository GitHub:** [https://github.com/Ghilbranalf/voltasean](https://github.com/Ghilbranalf/voltasean)

## Tujuan Dashboard

1. Menyajikan gambaran transisi energi sektor kelistrikan Indonesia sepanjang satu dekade terakhir (2015-2024) dalam bentuk visualisasi yang mudah dibaca.
2. Membandingkan kinerja energi terbarukan, kapasitas produksi listrik, dan intensitas karbon Indonesia terhadap sembilan negara ASEAN lainnya secara interaktif.
3. Menunjukkan komposisi sumber pembangkit listrik (batu bara, gas alam, minyak, hidro, bioenergi, panas bumi, serta surya dan angin) per negara dan per tahun.

## Sumber & Deskripsi Dataset

- **Sumber Dataset:**
  - [Our World in Data Energy Dataset (`owid/energy-data`)](https://github.com/owid/energy-data) (Ember Yearly Electricity Data & Energy Institute Statistical Review, 10 negara ASEAN 2015-2024).
  - [Global Power Plant Database (World Resources Institute / WRI)](https://github.com/wri/global-power-plant-database) untuk 273 titik koordinat nyata pembangkit listrik (`latitude`, `longitude`, kapasitas MW, dan jenis bahan bakar) di 10 negara ASEAN.
- **Cakupan Data:** 10 negara ASEAN (Brunei Darussalam, Filipina, Indonesia, Kamboja, Laos, Malaysia, Myanmar, Singapura, Thailand, dan Vietnam) selama rentang tahun **2015-2024** (total 100 baris observasi tahunan).
- **Berkas Data Lokal:** Tersedia pada folder [`public/data/asean-energy-2015-2024.json`](public/data/asean-energy-2015-2024.json) dan [`public/data/asean-energy-2015-2024.csv`](public/data/asean-energy-2015-2024.csv) (dapat diunduh langsung melalui tombol **Unduh CSV** di dashboard).
- **Atribut Utama yang Digunakan:**
  - `electricity_generation`: total pembangkitan listrik tahunan (TWh).
  - `fossil_electricity` & `renewables_electricity`: produksi listrik dari sumber fosil vs. energi terbarukan (TWh).
  - `renewables_share_elec` & `fossil_share_elec`: proporsi listrik terbarukan dan fosil terhadap total pembangkitan (%).
  - `coal_electricity`, `gas_electricity`, `oil_electricity`, `hydro_electricity`, `biofuel_electricity`, `other_renewable_exc_biofuel_electricity`, `solar_electricity`, `wind_electricity`: rincian produksi listrik per sumber (TWh).
  - `carbon_intensity_elec`: rata-rata emisi gas rumah kaca per kilowatt-jam listrik (`gCO2/kWh`).

## Penjelasan Visualisasi

Dashboard menyediakan **Timeline Scrubber & tombol Play/Pause (2015-2024)** serta pemilihan negara interaktif (lewat peta, batang grafik, chip cepat, maupun dropdown) yang menyinkronkan seluruh visualisasi secara real-time.

### 1. Peta Geospasial Full-Screen Interaktif ASEAN (Choropleth + Zoom & Pan + Bubble Overlay)
- **Komponen:** `src/components/AseanGeoMap.jsx` (`d3-geo` Mercator + batas negara Natural Earth 1:50m di `public/data/asean-geo.json`).
- **Fitur Utama:**
  - **Tampilan Full-Width & Mode Layar Penuh (`Layar Penuh`)** untuk eksplorasi peta maksimal.
  - **Jaringan Transmisi & Aliran Ekspor Listrik ASEAN (`Jaringan Grid`):** Menampilkan koridor melengkung interkoneksi ASEAN Power Grid nyata (Laos ke Thailand/Vietnam/Kamboja, koridor LTMS-PIP ke Malaysia & Singapura, serta interkoneksi Sarawak-Kalimantan) dengan animasi aliran listrik biru dan kartu neraca surplus/defisit TWh tahunan, ditambah jaringan backbone SUTET antar-pembangkit saat zoom fokus 1 negara.
  - **Auto-Zoom Fokus 1 Negara & Titik Menara Listrik Nyata (WRI):** Klik negara untuk zoom dekat hingga `28x` (negara sekitar meredup halus) dan menampilkan **273 titik menara SUTET hitam kontras tinggi** di seluruh ASEAN dengan label nama+MW progresif, filter `Semua / Hijau / Fosil`, serta kartu inspeksi nama pembangkit, kapasitas (MW), dan koordinat persisnya.
  - **Sistem Koordinat Latitude & Longitude Real-Time:** Dilengkapi grid graticule dinamis (`10°` / `5°`), label derajat di tepi peta (`95°E` hingga `140°E`, `25°N` hingga `10°S`), crosshair target, serta pembacaan `LAT / LON` real-time mengikuti kursor dan menara terpilih.
  - **6 Layer Data Choropleth:** Terbarukan (%), Total Listrik (TWh), Listrik per Kapita (kWh/orang), Ketergantungan Batu Bara (%), Emisi GRK Listrik (MtCO2e), dan Intensitas Karbon (gCO2/kWh).
  - **Overlay Gelembung Kapasitas (TWh):** Menampilkan lingkaran proporsional skala pembangkitan listrik di atas peta choropleth agar dua dimensi data terbaca bersamaan.
  - **Timeline Player Play/Pause (2015-2024)** & panel telemetri negara langsung di panggung peta.

### 2. Line Chart: Tren Pembangkitan Listrik & Intensitas Karbon (2015-2024)
- **Komponen:** `src/components/TrendLineChart.jsx` (`Chart.js`, `type: 'line'`).
- **Fungsi:** Menampilkan tren historis 10 tahun energi fosil vs. terbarukan (TWh) atau Intensitas Karbon (`gCO2/kWh`), dilengkapi tombol pembanding **vs. Rata-rata ASEAN** serta klik titik tahun langsung pada grafik.
- **Temuan Utama (Indonesia 2015-2024):** Total pembangkitan listrik meningkat dari 243,28 TWh (2015) menjadi 371,54 TWh (2024). Produksi energi terbarukan tumbuh dari 33,56 TWh (2015) menjadi 67,21 TWh (2024), dengan porsi terbarukan 18,09% pada 2024.

### 3. Bar Chart: Perbandingan 10 Negara ASEAN
- **Komponen:** `src/components/AseanBarChart.jsx` (`Chart.js`, `type: 'bar'`, `indexAxis: 'y'`).
- **Fungsi:** Membandingkan seluruh 10 negara ASEAN secara sinkron dengan metrik peta (**Terbarukan %**, **Total TWh**, dan **Karbon gCO2/kWh**). Negara terpilih disorot warna biru terang dan setiap batang dapat diklik untuk memindah fokus.
- **Temuan Utama (2024):** Indonesia menempati peringkat #1 total produksi listrik ASEAN (371,54 TWh) dan peringkat #7 porsi energi terbarukan (18,09%), di bawah Laos (76,72%), Myanmar (47,86%), dan Vietnam (42,28%).

### 4. Pie Chart: Komposisi Bauran Pembangkit Listrik
- **Komponen:** `src/components/MixPieChart.jsx` (`Chart.js`, `type: 'pie'`) dilengkapi daftar rincian interaktif (sorotan dua arah saat hover).
- **Fungsi:** Memperlihatkan proporsi Batu Bara, Gas Alam, Minyak, Hidro, Bioenergi, Panas Bumi & Lainnya, serta Surya & Angin.
- **Temuan Utama (Indonesia 2024):** Batu bara mendominasi 61,5% bauran listrik (228,43 TWh), diikuti gas alam 18,5% (68,78 TWh), hidro 7,3% (27,29 TWh), bioenergi 5,7% (21,33 TWh), panas bumi & lainnya 4,5% (16,77 TWh), minyak 1,9% (7,12 TWh), serta surya & angin 0,5% (1,82 TWh).

### 5. Tabel Data Interaktif & Unduh CSV
- **Komponen:** `src/components/AseanDataTable.jsx`.
- Menampilkan seluruh 10 negara ASEAN dengan pencarian cepat, pengurutan kolom, indikator bar mini untuk porsi terbarukan, dan tombol **Unduh CSV**.

## Screenshot Tampilan Dashboard

### Tampilan Desktop (1440px)

**Peta Geospasial Full-Screen & Telemetri (Indonesia 2024):**
![Tampilan Desktop Peta Full-Screen](screenshots/desktop-overview.png)

**Auto-Zoom Negara Terpilih (Vietnam 2024):**
![Tampilan Desktop Zoom Negara](screenshots/desktop-map-zoom.png)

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

- **Framework & Library:** React 19, Next.js 15 (App Router), CSS3 responsif, [Chart.js 4.4.7](https://www.chartjs.org/), dan [D3-Geo](https://d3js.org/d3-geo) (Natural Earth 1:50m GeoJSON).
- **Tipografi:** Plus Jakarta Sans & IBM Plex Mono melalui `next/font/google` (tabular numbers).
- **Aksesibilitas:** Kontras warna memenuhi WCAG AA, navigasi penuh via keyboard (`Tab`, `Enter`, `Escape`), dan target sentuh minimal 44x44px untuk perangkat mobile.

```text
voltasean/
├── package.json
├── next.config.mjs
├── public/
│   └── data/
│       ├── asean-energy-2015-2024.json
│       ├── asean-energy-2015-2024.csv
│       └── asean-geo.json
├── src/
│   ├── app/
│   │   ├── layout.jsx
│   │   ├── page.jsx
│   │   └── globals.css
│   ├── components/
│   │   ├── DashboardClient.jsx
│   │   ├── Navbar.jsx
│   │   ├── AseanGeoMap.jsx
│   │   ├── TrendLineChart.jsx
│   │   ├── AseanBarChart.jsx
│   │   ├── MixPieChart.jsx
│   │   ├── AseanDataTable.jsx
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
