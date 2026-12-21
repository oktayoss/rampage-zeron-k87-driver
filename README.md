# Zeron Control

**Türkçe** | [English](README.en.md)

**Rampage K87 Zeron** klavye için resmi olmayan Windows kontrol uygulaması. Klavyenin kendi yazılımı olmadığı için sıfırdan yazıldı.

## İndir ve kur

1. [Son sürümden](https://github.com/oktayoss/rampage-zeron-k87-driver/releases/latest) `ZeronControlSetup-....exe` dosyasını indir.
2. Çalıştır ve kurulumu tamamla. **"Masaüstü simgesi oluşturulsun"** kutusu işaretli gelir; istemezsen işareti kaldır.
3. Uygulama Başlat menüsüne eklenir: Windows aramasında **Zeron Control** yazarak açabilirsin.

> Windows "Bilgisayarınız korundu" uyarısı gösterirse **Ek bilgi → Yine de çalıştır**'a tıkla. Uygulama imzalı olmadığı için bu uyarı çıkar.

**Güncellemeler:** Uygulama yeni sürümleri kendisi denetler; yeni sürüm çıkınca sol menüde **Güncelle** düğmesi belirir. Tıklayınca indirilip kurulur ve uygulama yeniden açılır (Ayarlar → Güncellemeler'den kapatılabilir).

Yönetici izni gerekmez. Kaldırmak için: **Ayarlar → Uygulamalar → Zeron Control → Kaldır**. Windows 10/11 gerekir; WebView2 Runtime Windows 11'de ve güncel Windows 10'da zaten yüklüdür, yoksa [Microsoft'tan](https://developer.microsoft.com/microsoft-edge/webview2/) indirilebilir.

## Özellikler

- **Genel Bakış** ekranında bağlantıyı ve pil seviyesini tek kartta görebilir, **Ayrıntılar** ile bağlantı kanallarını inceleyebilirsin.
- **Ayarlar → Arayüz tasarımı** bölümünde Klasik, Grafit, Orbit, Lila ve Ada renklerinden birini seçebilirsin. **Tasarım turu** ile beş sayfayı açık ve koyu temada önizleyebilirsin. Renk değiştiğinde yerleşim sabit kalır.

- **Bağlantı durumu:** Klavyenin Bluetooth 1, Bluetooth 2 ya da 2.4 GHz alıcı üzerinden bağlı olduğunu canlı gösterir.
- **Pil:** Bluetooth üzerinden pil yüzdesi, şarj olup olmadığı tahmini ve düşük pil bildirimi.
- **Klavye haritası:** Türkçe Q %75 dizilimin tamamı; makro ya da eylem atanan tuşlar renkli görünür, basılan tuşlar canlı yanar.
- **Makrolar:** Tuş dizisi, metin ve bekleme adımları; kaydet ile canlı kayıt; bir kez / tekrarla / aç-kapat döngü modları.
- **Tuş eylemleri:** Bir tuşa
  - başka bir tuş ya da kısayol (Ctrl + C gibi),
  - program, dosya veya web sitesi açma,
  - metin yazma,
  - makro çalıştırma
  görevi verilebilir ya da tuş devre dışı bırakılabilir.
- Türkçe ve İngilizce arayüz (kurulumda seçilen dil; sonra Ayarlar → Dil'den değiştirilebilir), sistem tepsisinde çalışma, Windows ile başlama, açık/koyu tema, ayarları dışa/içe aktarma.

Makro ve eylemler yazılım tarafında (Windows klavye kancası ile) çalışır; klavyenin belleğine bir şey yazılmaz. Uygulama açıkken geçerlidir ve Windows klavyeleri ayırt etmediği için bağlı tüm klavyelerde çalışır.

## Kurulum / derleme

Gerekenler: Windows 10/11, **Visual Studio 2022 veya üstü** ("Desktop development with C++" iş yükü), WebView2 Runtime (Windows 11'de hazır gelir).

```bat
app\build.bat
```

İlk derlemede WebView2 SDK NuGet'ten otomatik indirilir. Çıktı: `app\build\ZeronControl.exe` (yanındaki `ui` klasörüyle birlikte).

Kurulum programı için [Inno Setup 6](https://jrsoftware.org/isinfo.php) gerekir (`winget install JRSoftware.InnoSetup`): `app\installer.bat` çalıştırılınca `app\build\ZeronControlSetup-<sürüm>.exe` üretilir.

Ayarlar `%APPDATA%\ZeronControl\config.json` dosyasında tutulur.

## Klavye hakkında öğrenilenler

| | |
|---|---|
| 2.4 GHz alıcı | USB `VID 32C2 / PID 0018`, "Rampage ZERON". Arayüz 2'de üretici kanalı: usage page `0xFFB5`, report ID `0xB5`, 8 baytlık raporlar. |
| Bağlantı sorgusu | `B5 01 00 00 00 00 00 00` → klavye bağlıysa cevapta adres baytları dolu, değilse sıfır. |
| Bluetooth | `VID 32C2 / PID 6621` (Nordic nRF52). Üretici HID kanalı yok; pil yüzdesi Windows'un BLE pil servisi üzerinden okunur. |
| USB-C kablo | Sadece şarj; veri yok. |
| Işık | Fn tuşlarıyla klavyenin içinde yönetiliyor, bilgisayara bir şey gönderilmiyor. Bilgisayardan kontrol etmenin yolu henüz bulunamadı. |

Kök dizindeki Python betikleri (`listen.py`, `probe.py`, `send.py`, ...) bu bilgileri çıkarmak için kullanıldı ve `hidapi` (`pip install hidapi`) ister.

> ⚠️ **Dikkat:** `probe.py` ve `send.py` alıcıya bilinmeyen komutlar gönderir. Bazı komutlar 2.4 GHz bağlantısını koparabilir ya da alıcıyı sıfırlayabilir (alıcıyı çıkarıp takmak düzeltir). Bluetooth tarafındaki `FE59` (Nordic DFU / yazılım güncelleme) servisine kesinlikle dokunmayın.

## Katkıda bulunma

Geliştirmeye açık bir proje: hata bildirimi için **Issues**, değişiklik için **Pull Request** açabilirsin. Özellikle ışık kontrolü (alıcının ışık komutları) ve başka Rampage / benzer klavyelerin desteği için yardıma açığız.

Arayüz `app/ui` klasöründe (HTML/CSS/JS), cihaz ve makro motoru `app/src` klasöründe (C++). Arayüzde yaptığın değişikliği görmek için yeniden derlemeye gerek yok: dosyaları `app/build/ui` klasörüne kopyalayıp uygulamayı yeniden başlatman yeterli.

## Lisans

Klavye görselinin kaynağı [Rampage RM-K87 Zeron ürün sayfasıdır](https://www.rampage.com.tr/products/rm-k87-zeron-beyaz-2-4g-bt-wireless-rgb-aydinlatmali-q-75-membrane-gaming-oyuncu-klavye). Aşağıdaki lisans proje kodu içindir.

[MIT](LICENSE). Kodu serbestçe kullanabilir, değiştirebilir ve dağıtabilirsin; lisans metnini korumak yeterli.

## Not

Rampage ile bir bağlantısı olmayan bağımsız bir projedir. Kullanım sorumluluğu kullanıcıya aittir.
