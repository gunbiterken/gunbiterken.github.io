---
title: "Zaman"
description: "Her gün neye kaç saat ayırdığım."
layout: "zaman"
# Zaman grafiğindeki konular, çubukta alttan üste doğru.
# Kayıtlar data/zaman.json dosyasından gelir; veri, oradaki konu adıdır. Renkler: açık mod, karanlık mod.
konular:
  - ad: "Spor"
    veri: "spor"
    renk: ["#00752a", "#12a150"]
  - ad: "Hollandaca"
    veri: "hollandaca"
    renk: ["#f28c28", "#ffa64d"]
  - ad: "Gelişim"
    veri: "gelişim"
    renk: ["#7a1fa2", "#a24bc8"]
  - ad: "Satranç"
    veri: "satranç"
    renk: ["#2f86e8", "#4a9cf5"]
  - ad: "İş"
    veri: "iş"
    renk: ["#2f4058", "#566d8a"]
  - ad: "Uyku"
    veri: "uyku"
    renk: ["#f7dc00", "#ffe033"]
  - ad: "Günlük İşler"
    veri: "günlük işler"
    renk: ["#78838f", "#929daa"]
# 24 saatin girilmeyen kısmı. En az bir değer girilen günlerde hesaplanır.
kayip:
  ad: "Kayıp"
  renk: ["#d32f2f", "#f05252"]
---
