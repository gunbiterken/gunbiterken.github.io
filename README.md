# Gün Biterken

[gunbiterken.com](https://gunbiterken.com) adresindeki sitenin kaynağı. Hugo ile derlenir, `main` dalına her push'ta GitHub Actions ile yayınlanır.

## Yeni yazı

```bash
hugo new "yazilar/$(date +%F).md"
```

Komut `content/yazilar/` içinde o günün dosyasını açar. Başlık günün tarihidir, istersen değiştir. Metni `---` satırlarının altına yaz.

GitHub'ın sitesinden veya telefondan yazarken `content/yazilar/2026-12-27.md` gibi bir dosya ekle:

```markdown
---
title: "27 Aralık 2026"
date: 2026-12-27
tags: ["kitap"]
---

Bugün...
```

Bitmemiş bir yazıya `draft: true` satırını eklersen sitede çıkmaz. Repo herkese açıksa dosyanın kendisi GitHub'da yine görünür.

## Diyet ve Zaman

`/diyet/` sayfası kilo, diyet ve açlığı, `/zaman/` sayfası konulara ayrılan saatleri gösterir. Grafikler bugüne kadarki 30 günü kapsar, oklarla 30'ar gün geri gidilir.

Kilo, diyet ve açlık `data/diyet.json` dosyasında, her gün tek satırdır. Günler önceden `null` ile açılır; günü gelince `null` yerine sayıyı yaz:

```json
[
  { "tarih": "2027-01-01", "kilo": 99.5, "diyet": 80, "açlık": 16 },
  { "tarih": "2027-01-02", "kilo": null, "diyet": null, "açlık": null }
]
```

- `kilo`: kilogram.
- `diyet`: diyete 100 üzerinden ne kadar uyuldu. `0` hiç uyulmadı demektir, girilmemiş gün `null` kalır.
- `açlık`: o gün biten en uzun açlığın saati.

Saatler `data/zaman.json` dosyasında, her gün tek satırdır. Ayın günleri önceden `0` ile açılır; günü gelince o satırdaki sayıları değiştir:

```json
[
  { "tarih": "2027-01-01", "spor": 1.5, "hollandaca": 1, "gelişim": 1, "satranç": 0.5, "iş": 8, "uyku": 7, "günlük işler": 2 },
  { "tarih": "2027-01-02", "spor": 0, "hollandaca": 0, "gelişim": 0, "satranç": 0, "iş": 0, "uyku": 0, "günlük işler": 0 }
]
```

Bütün değerleri `0` olan gün henüz girilmemiş sayılır ve sitede görünmez. En az bir değer girilince diğer sıfırlar "yapılmadı" anlamına gelir.

"Kayıp" dosyaya yazılmaz: 24 saatten o gün girilenler çıkarılarak hesaplanır. Bir günün toplamı 24'ü geçemez.

Ondalık için nokta kullan. Son satır dışında her satırın sonunda virgül olmalı.

Yeni bir konu için `content/zaman.md` dosyasındaki `konular` listesine adını, `veri` adını ve renklerini ekle, sonra saatleri o `veri` adıyla yaz.

## Önizleme

```bash
npm install
hugo server
```

Ardından <http://localhost:1313> adresini aç.

## Tema

Tema: [Hugoplate](https://github.com/zeon-studio/hugoplate) (MIT). Siteye özel sayfalar `layouts/`, stiller `assets/css/custom.css` içindedir.
