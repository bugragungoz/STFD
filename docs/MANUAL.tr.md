# STFD kullanım kılavuzu

[English](MANUAL.md) | **Türkçe**

- [Uygulama ekleme](#uygulama-ekleme)
- [Açma ve kapatma](#açma-ve-kapatma)
- [Uygulama sayfası](#uygulama-sayfası)
- [Ayarlar](#ayarlar)
- [Güncelleme](#güncelleme)
- [Tuşlar](#tuşlar)
- [Bilgisayarınızda neyi değiştirir](#bilgisayarınızda-neyi-değiştirir)
- [Bir şey çalışmazsa](#bir-şey-çalışmazsa)

## Uygulama ekleme

1. **Uygulama ekle** > **Klasör seç**: programın kendi klasörü, çoğunlukla `C:\Program Files` içindeki üretici klasörü. Birbiriyle ilgisiz programlar içeren klasörler kabul edilmez.
2. Açılacak programı seçin; en olası olan en üsttedir.
3. Onunla gelip gidecek hizmetleri kontrol edin. **... yalnızca gerektiğinde başlat** seçeneği Windows ile başlamalarını engeller.
4. Kısayolun yerini ve bekleme süresini seçip **Uygulamayı kaydet**'e basın. Uygulamanın hizmetleri varsa Windows bir kez izin ister.

Son adımdan önce bilgisayarınızda hiçbir şey değişmez.

![Devre simülatörü ekleme, 3. adım: klasöründe bulunan hizmetler (İngilizce arayüz)](screenshot-add.png)

## Açma ve kapatma

Programı yeni kısayoldan ya da STFD'deki **Aç** düğmesiyle açın, her zamanki gibi kapatın. STFD bekler
(değiştirmezseniz 30 saniye), kalan her programdan kapanmasını ister, kapanmayanı sonlandırır ve hizmetleri
durdurur. Bekleme sırasında program yeniden açılırsa her şey açık kalır.

Bir dosya, Başlat menüsü ya da görev çubuğu programı STFD olmadan açar. Bunları da kapsamak için
**Ayarlar** > **İzleme** > **Başka yoldan açılan uygulamaları izle** seçeneğini açın. STFD o zaman Windows
ile başlar ve sistem tepsisinde kalır.

STFD bir uygulamayı takip ederken penceresini kapatmak onu durdurmaz: sistem tepsisinde çalışmayı sürdürür.
Logodaki menüde bulunan **STFD'den çık** onu bitirir.

## Uygulama sayfası

Listede bir uygulamaya tıklayın.

| Bölüm | Ne işe yarar |
|---|---|
| Şu an | STFD'nin bu uygulama için şu an yaptığı. Bekleme sırasında: **Şimdi kapat** ya da **Açık bırak**. |
| Hizmetler | Hangi hizmetlerin uygulamadan önce başlayıp sonra duracağı. |
| Zamanlama | Kapandıktan sonraki bekleme ve gerek duyan programlar için hizmetler başladıktan sonraki ara. |
| Programlar | Uygulamayla birlikte görülen programlar. Birini açık bırakmak için işaretini kaldırın. |
| Klasörler | Programları ve hizmetleri uygulamaya ait olan başka klasörler. |
| Kısayollar | Kısayolları yeniden oluşturur. |

**Kalanları şimdi kapat** bir şeyi kapatmadan önce neyin kapanacağını gösterir. **Kaldır** uygulamayı
STFD'den çıkarır; programın kendisi kurulu kalır. Değişiklikler hemen kaydedilir, Ctrl+Z geri alır.

## Ayarlar

**Ctrl+,** ya da pencere düğmelerinin solundaki düğme.

- **Görünüm:** tema, arayüz boyutu, STFD'nin kendi başlık çubuğu ya da Windows'unki, pencerenin açılışta ekranı kaplaması, dil.
- **Kapatma:** bekleme, bir programa kendiliğinden kapanması için verilen süre, bildirim.
- **İzleme:** başka yoldan açılan uygulamalar.
- **Hakkında:** sürüm, güncelleme, bağlantılar.

## Güncelleme

STFD penceresi açılınca github.com'a yeni sürüm olup olmadığını sorar; **Hakkında** bölümünde bunun anahtarı
var. Yeni sürüm varsa durum çubuğu söyler. **Güncellemeyi indir** dosyayı getirir ve GitHub'ın verdiği sağlama
değeriyle karşılaştırır. **Kapat ve güncelle** STFD'yi kapatır, yeni sürümü kurar ve açar. STFD bir uygulamayı
takip ederken bu, siz uygulamayı kapatana kadar bekler.

Kurulumsuz exe bulunduğu yerde değişir; eski dosya yanında kalır.

1.0.1 ve öncesi güncellemeye bakmaz: yeni sürümü üzerine kurun.

## Tuşlar

| Tuş | Ne yapar |
|---|---|
| Ctrl+K | Komut ya da ayar bul |
| Ctrl+N | Uygulama ekle |
| Ctrl+1, Ctrl+2 | Uygulamalar, Geçmiş |
| Ctrl+Z | Son değişikliği geri al |
| Ctrl+, | Ayarlar |
| Ctrl++, Ctrl+-, Ctrl+0 | Arayüz boyutu: büyüt, küçült, % 100 |
| F11 | Tam ekran |
| F1 | Tüm tuşlar |
| Esc | Üstteki pencereyi kapat |

## Bilgisayarınızda neyi değiştirir

Bir uygulama kaydedilirken STFD, gerek duyan her hizmetinin izinlerine tek bir kayıt ekler. Bu kayıt **sizin
hesabınızın** o hizmeti sorgulamasına, başlatmasına ve durdurmasına izin verir, başka hiçbir şeye değil.
Uygulama kaldırılınca bu kayıt silinir ve hizmetin başlama biçimi eski hâline döner. Hizmeti başka bir
uygulama da kullanıyorsa bu, o uygulama kaldırılınca olur.

| Ne | Nerede |
|---|---|
| Uygulamalar ve ayarlar | `%APPDATA%\com.bugragungoz.stfd\` |
| Geçmiş (son 300 oturum) | `%LOCALAPPDATA%\com.bugragungoz.stfd\history.json` |
| Pencerenin son boyutu ve yeri | `%LOCALAPPDATA%\com.bugragungoz.stfd\window.json` |
| İndirilen güncellemeler, kurulana kadar | `%LOCALAPPDATA%\com.bugragungoz.stfd\updates\` |
| Kenara alınan asıl kısayollar | `%LOCALAPPDATA%\com.bugragungoz.stfd\shortcuts\` (uygulama kaldırılınca yerine döner) |
| Windows ile başlama, yalnızca izleme açıkken | `HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run`, `STFD` değeri |

STFD hesap istemez, kullanım verisi toplamaz. İnternete yalnızca github.com'a yeni sürüm sormak için çıkar.

STFD'yi bilgisayardan kaldırmadan önce uygulamalarınızı STFD içinde kaldırın: izinleri, başlama biçimlerini
ve kısayolları eski hâline getiren budur.

## Bir şey çalışmazsa

- **Bir hizmet başlamıyor ya da durmuyor:** izin gerekiyorsa uygulamanın sayfası söyler; **İzin ver** Windows'a yeniden sorar.
- **Bir program açık kalıyor:** Geçmiş > **Ayrıntılar** nedenini söyler. Yönetici olarak çalışan programları STFD kapatamaz.
- **İhtiyacınız olan bir şey kapanıyor:** uygulamanın sayfasında **Programlar** altındaki işaretini kaldırın.
- **Başka bir şey:** Geçmiş'te yazanla birlikte [issue açın](https://github.com/bugragungoz/STFD/issues).
