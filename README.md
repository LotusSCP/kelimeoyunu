# Kelime Zinciri — stüdyo

Yerel ağda iki ekran: salon LED’i ve sunucu tableti. Durum tek makinede, bellek içinde tutulur. Vercel gibi sunucusuz ortamlara konmaz.

## Gerekenler

- Node.js 20 veya üzeri (`node -v`)
- Aynı Wi‑Fi (LED, host ve buzzer aynı ağa bağlı olsun)
- Modern Chrome veya Edge

İlk kurulum (proje klasöründe):

```bash
npm install
npm run install:all
```

## Nasıl çalıştırılır

### Geliştirme (günlük deneme)

```bash
npm run dev
```

İki süreç açılır:

| Ne | Adres |
| --- | --- |
| LED (salon) | http://localhost:5173/display |
| Sunucu paneli | http://localhost:5173/host |
| Buzzer (4 pad) | http://localhost:5173/buzz |
| Tek koltuk buzzer | http://localhost:5173/buzz?seat=p1 (p2 / p3 / p4) |
| OBS şeffaf | http://localhost:5173/display?overlay=1 |

Durdurmak için terminalde `Ctrl+C`.

### Stüdyo (tek süreç, yayın)

LED makinesinde:

```bash
npm run studio
```

Web derlenir, her şey **3001** portundan servis edilir. Konsolda LAN adresleri basılır.

| Ne | Adres |
| --- | --- |
| LED | http://localhost:3001/display |
| Host | http://localhost:3001/host |
| Buzzer | http://localhost:3001/buzz |
| OBS | http://localhost:3001/display?overlay=1 |

`dev` ile `studio`yu aynı anda çalıştırmayın; portlar ve soket karışır.

## Ağdan (tablet / ikinci ekran)

Mac’in yerel IP’sini alın:

```bash
ipconfig getifaddr en0
```

Wi‑Fi kapalıysa `en1` deneyin. Örnek IP `192.168.1.200` ise:

**Geliştirme (`npm run dev`)**

- LED: `http://192.168.1.200:5173/display`
- Host: `http://192.168.1.200:5173/host`
- Buzzer: `http://192.168.1.200:5173/buzz`

**Stüdyo (`npm run studio`)**

- Aynı yollar, port **3001**

macOS güvenlik duvarı 5173 / 3001’i sorarsa izin verin. Telefonda “güvenli değil” uyarısı HTTP için normaldir; devam edin.

LED tarayıcıyı tam ekran yapın (`F` veya View → Enter Full Screen). Host ayrı bir tablet veya laptop olsun.

## Railway (internet üzerinden yayın)

Projeyi GitHub'a gönderin, Railway'de **New Project → Deploy from GitHub repo** ile `LotusSCP/kelimeoyunu` deposunu seçin. Depo kök dizinindeki `railway.json`, web derlemesini ve sunucu başlatma komutlarını ayarlar. Railway'in oluşturduğu serviste **Settings → Networking → Generate Domain** ile herkese açık alan adını oluşturun.

Ek ortam değişkeni gerekmez: Railway `PORT` değerini sağlar; sunucu bu portta `0.0.0.0` adresine bağlanır. Tek Railway servisi/örneği kullanın. Canlı adres şu yolları sunar:

| Ne | Yol |
| --- | --- |
| Host paneli | `/host` |
| LED ekranı | `/display` |
| Buzzer | `/buzz` |

Oyun durumu bellekte tutulur; sunucu yeniden başlatıldığında veya yeniden dağıtıldığında skorlar ve o anki oyun sıfırlanır. Birden fazla örneğe ölçeklemek de her örnekte ayrı durum oluşturur. Paket dosyaları depodan okunur; host panelinden yapılan düzenlemeler bellektedir ve kalıcı depoya yazılmaz.

## Yayın sırası

Format: 4 kişi, 3 tur, her doğru **10 puan**, her sırada **3 dakika**. Yanlışta sunucu cevabı açıklar, zincir o halkadan devam eder, süre akar.

1. Sunucuyu başlatın (`npm run dev` veya `npm run studio`).
2. LED’i açın. Sağ üstte **Sesi aç**.
3. Host’ta isimleri yazın → **İsimleri yansıt**.
4. **1. tura geç** — dört yarışmacı **sırayla**. **Süreyi başlat**, doğru / yanlış. Tur bitince **Sıradaki / turu bitir**: en düşük puan elenir (herkes eşitse en uzun süre).
5. **2. tura geç** — kalan üç. Bilemezse **zincir geçer**; buzzer basan o halkadan devam eder.
6. **3. tur / final** — kalan iki, **aynı zincir**, sırayla 3 dk. Daha yüksek puan (eşitlikte daha kısa süre) şampiyon.
7. Eşitlikte **ani ölüm** (3 soru, buzzer). Sonra **Sonuç**.

**Sıfırla** skoru ve isimleri siler.

## Host kısayolları

| Tuş | İş |
| --- | --- |
| `D` | Doğru |
| `Y` | Yanlış |
| `N` | Sıradaki / turu bitir |
| `1`–`4` | Oyuncu sırası |
| `Boşluk` | Süreyi başlat |

## Buzzer

- `/buzz` veya `/buzz?seat=p1`
- **2. tur:** zincir geçsin diye açılınca
- **Ani ölüm:** soru açıkken

## Paketler (sorular)

Dosyalar: `server/packs/*.json`. Host’ta **Paketler**: soru / cevap / ipucu düzenle → **Sahneye yükle**. Diskteki varsayılana dönmek için **Diskten al**.

Cevaplar LED’de asla görünmez.

## OBS

Browser Source: `.../display?overlay=1`, Transparent / Shutdown source when not visible kapalı kalsın. Ses LED sekmesindendir; OBS ayrı ses almak zorunda değildir.

## Sorun

| Belirti | Ne bakılır |
| --- | --- |
| Host “bağlanıyor” | `npm run dev` / `studio` çalışıyor mu |
| LED yok | Host çubuğu; LED sekmesini yenile |
| Tablette açılmıyor | Aynı Wi‑Fi, doğru IP ve port, güvenlik duvarı |
| Host yazamıyor | Başka bir `/host` açık; yazacak sekmeyi yenile |
| Ses yok | LED’de **Sesi aç**; ses kısık değil |
| Buzzer ölü | 2. turda zincir geçişi açık mı / ani ölüm mü |

Sunucu yeniden başlarsa yarışma belleği sıfırlanır.
