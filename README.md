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

## Önizleme

```bash
npm install
hugo server
```

Ardından <http://localhost:1313> adresini aç.

## Tema

Tema: [Hugoplate](https://github.com/zeon-studio/hugoplate) (MIT). Siteye özel sayfalar `layouts/`, stiller `assets/css/custom.css` içindedir.
