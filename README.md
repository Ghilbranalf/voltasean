# Atlas Kelistrikan ASEAN (2015-2024): Dashboard Transisi Energi & Bauran Kelistrikan

Aplikasi dashboard visualisasi data interaktif berbasis web menggunakan **HTML, CSS, JavaScript, dan Chart.js 4** untuk menganalisis perkembangan pembangkitan listrik, porsi energi terbarukan, bauran sumber pembangkit, serta intensitas karbon pada 10 negara ASEAN periode **2015-2024**.

## Link Deployment & Repository

- **URL Aplikasi (Vercel):** [https://visdat-energi-indonesia.vercel.app](https://visdat-energi-indonesia.vercel.app)
- **Repository GitHub:** [https://github.com/Ghilbranalf/visdat-energi-indonesia](https://github.com/Ghilbranalf/visdat-energi-indonesia)

## Tujuan Dashboard

1. Menyajikan gambaran transisi energi sektor kelistrikan Indonesia sepanjang satu dekade terakhir (2015-2024) dalam bentuk visualisasi yang mudah dibaca.
2. Membandingkan kinerja energi terbarukan, kapasitas produksi listrik, dan intensitas karbon Indonesia terhadap sembilan negara ASEAN lainnya secara interaktif.
3. Menunjukkan komposisi sumber pembangkit listrik (batu bara, gas alam, minyak, hidro, bioenergi, panas bumi, serta surya dan angin) per negara dan per tahun.

## Sumber & Deskripsi Dataset

- **Sumber Dataset:** [Our World in Data Energy Dataset (`owid/energy-data`)](https://github.com/owid/energy-data), yang mengompilasi data resmi dari **Ember Yearly Electricity Data** dan **Energy Institute Statistical Review of World Energy**.
- **Cakupan Data:** 10 negara ASEAN (Brunei Darussalam, Filipina, Indonesia, Kamboja, Laos, Malaysia, Myanmar, Singapura, Thailand, dan Vietnam) selama rentang tahun **2015-2024** (total 100 baris observasi tahunan).
- **Berkas Data Lokal:** Tersedia pada folder [`data/asean-energy-2015-2024.json`](data/asean-energy-2015-2024.json) dan [`data/asean-energy-2015-2024.csv`](data/asean-energy-2015-2024.csv) (dapat diunduh langsung dari tombol **Unduh CSV** di dashboard).
- **Atribut Utama yang Digunakan:**
  - `electricity_generation`: total pembangkitan listrik tahunan (TWh).
  - `fossil_electricity` & `renewables_electricity`: produksi listrik dari sumber fosil vs. energi terbarukan (TWh).
  - `renewables_share_elec` & `fossil_share_elec`: proporsi listrik terbarukan dan fosil terhadap total pembangkitan (%).
  - `coal_electricity`, `gas_electricity`, `oil_electricity`, `hydro_electricity`, `biofuel_electricity`, `other_renewable_exc_biofuel_electricity`, `solar_electricity`, `wind_electricity`: rincian produksi listrik per sumber (TWh).
  - `carbon_intensity_elec`: rata-rata emisi gas rumah kaca per kilowatt-jam listrik (`gCO2/kWh`).

## Penjelasan Visualisasi

Dashboard menyediakan filter global (**Negara Fokus** dan **Tahun Analisis**) yang secara otomatis memperbarui seluruh ringkasan metrik, grafik, dan tabel secara sinkron.

### 1. Line Chart: Tren Pembangkitan Listrik & Intensitas Karbon (2015-2024)
- **Jenis Grafik:** `Chart.js` Line Chart (`type: 'line'`).
- **Fungsi:** Menampilkan tren historis 10 tahun pembangkitan listrik energi fosil vs. energi terbarukan dalam satuan TWh. Dilengkapi tombol alih mode untuk meninjau tren **Intensitas Karbon (`gCO2/kWh`)** pada periode yang sama.
- **Temuan Utama (Indonesia 2015-2024):** Total pembangkitan listrik meningkat dari 243,28 TWh (2015) menjadi 371,54 TWh (2024). Produksi energi terbarukan tumbuh dari 33,56 TWh (2015) menjadi 67,21 TWh (2024), namun pertumbuhan listrik berbasis fosil tetap lebih cepat sehingga porsi terbarukan berada di 18,09%.

### 2. Bar Chart: Perbandingan 10 Negara ASEAN
- **Jenis Grafik:** `Chart.js` Horizontal Bar Chart (`type: 'bar'`, `indexAxis: 'y'`).
- **Fungsi:** Membandingkan seluruh 10 negara ASEAN berdasarkan tiga metrik yang dapat dipilih pengguna: **Porsi Terbarukan (%)**, **Total Listrik (TWh)**, dan **Intensitas Karbon (`gCO2/kWh`)**. Negara yang sedang dipilih disorot dengan warna aksen amber agar posisinya langsung terlihat. Mengklik batang negara mana pun otomatis memindahkan fokus seluruh dashboard ke negara tersebut.
- **Temuan Utama (2024):** Indonesia merupakan produsen listrik terbesar di ASEAN (peringkat #1 dengan 371,54 TWh), tetapi berada di peringkat #7 dalam porsi energi terbarukan (18,09%), di bawah Laos (76,72%), Myanmar (47,86%), dan Vietnam (42,28%).

### 3. Pie Chart: Komposisi Bauran Pembangkit Listrik
- **Jenis Grafik:** `Chart.js` Pie Chart (`type: 'pie'`) dilengkapi daftar rincian nilai TWh dan persentase.
- **Fungsi:** Memperlihatkan proporsi masing-masing sumber energi (Batu Bara, Gas Alam, Minyak, Hidro, Bioenergi, Panas Bumi & Lainnya, serta Surya & Angin) untuk negara dan tahun terpilih. Daftar rincian angka diletakkan mendampingi grafik agar segmen kecil (seperti Surya & Angin) tetap mudah dibaca pada layar desktop maupun smartphone.
- **Temuan Utama (Indonesia 2024):** Batu bara mendominasi 61,5% bauran listrik (228,43 TWh), diikuti gas alam 18,5% (68,78 TWh), hidro 7,3% (27,29 TWh), bioenergi 5,7% (21,33 TWh), panas bumi & lainnya 4,5% (16,77 TWh), minyak 1,9% (7,12 TWh), serta surya & angin 0,5% (1,82 TWh).

### 4. Tabel Referensi Interaktif & Unduh Data
- Menampilkan seluruh 10 negara ASEAN untuk tahun terpilih dengan fitur pencarian negara, pengurutan kolom (ascending/descending), pemilihan negara langsung lewat baris tabel, serta tombol **Unduh CSV**.

## Screenshot Tampilan Dashboard

### Tampilan Desktop (1440px)

**Ringkasan Utama & Filter:**
![Tampilan Desktop Ringkasan](screenshots/desktop-overview.png)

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

- **Frontend:** HTML5 semantik, CSS3 responsif (mobile-first dengan 3 breakpoint), JavaScript (ES6+), dan [Chart.js 4.4.7](https://www.chartjs.org/).
- **Tipografi:** Plus Jakarta Sans & IBM Plex Mono (tabular numbers).
- **Aksesibilitas:** Kontras warna memenuhi WCAG AA, navigasi penuh via keyboard (`Tab`, `Enter`, `Escape`), dan target sentuh minimal 44x44px untuk perangkat mobile.

```text
visdat-energi-indonesia/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── data/
│   ├── asean-energy-2015-2024.json
│   └── asean-energy-2015-2024.csv
├── screenshots/
│   ├── desktop-overview.png
│   ├── desktop-line-chart.png
│   ├── desktop-bar-pie.png
│   ├── desktop-table.png
│   ├── mobile-overview.png
│   └── mobile-charts.png
└── README.md
```

## Cara Menjalankan Secara Lokal

Karena dashboard memuat dataset JSON menggunakan `fetch()`, jalankan proyek melalui server HTTP lokal:

```bash
# Menggunakan Python 3
python -m http.server 4173

# Lalu buka di browser:
# http://localhost:4173
```
