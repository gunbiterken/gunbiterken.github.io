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

## Kilo

`data/kilo.json` dosyasına her gün bir satır ekle. Grafik `/kilo/` sayfasında kendiliğinden güncellenir.

```json
{
  "2026-12-28": 78.4,
  "2026-12-29": 78.1
}
```

Ondalık için nokta kullan. Son satır dışında her satırın sonunda virgül olmalı.

## Spor, Satranç, Hollandaca, Yapay Zeka

O gün kaç saat yaptığını sayfanın dosyasına ekle: `data/spor.json`, `data/satranc.json`, `data/hollandaca.json` veya `data/yapay-zeka.json`. Örnek satır: `"2026-12-28": 1.5`. Biçim kilo dosyasıyla aynıdır.

İlk grafik ayın günlerini, ikincisi yılın aylarını gösterir; oklarla önceki ay ve yıllara geçilir.

Aynı grafikle yeni bir sayfa için `content/` içindeki dosyanın başına `layout: "saat"` ve `veri: "dosya-adi"` yaz, sonra `data/dosya-adi.json` dosyasını oluştur.

## Önizleme

```bash
npm install
hugo server
```

Ardından <http://localhost:1313> adresini aç.

## Tema

Tema: [Hugoplate](https://github.com/zeon-studio/hugoplate) (MIT). Siteye özel sayfalar `layouts/`, stiller `assets/css/custom.css` içindedir.
