> [!WARNING]
> **Henüz günlük kullanımda denenmedi.** STFD otomatik testlerinden geçiyor, gerçek bir Windows üzerinde de: programların kapatılması ve sonlandırılması, bir hizmetin başlatılıp durdurulması, derlenen uygulamanın kısayolundan açılması. Ama çok sayıda gerçek programla denenmedi. Çalışmayan bir şey olursa issue açabilirsiniz.

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" alt="STFD logosu: bir program ve onunla gelip giden iki şey, yeşil renkte">
</p>

<h1 align="center">STFD</h1>
<p align="center"><b>Shut The Fluff Down</b> - bir programı ihtiyaç duyduğu hizmetlerle açar, arkasında bıraktıklarını kapatır.</p>

<p align="center">
  <a href="README.md">English</a> |
  <b>Türkçe</b>
</p>

<p align="center"><a href="https://github.com/bugragungoz/STFD/releases/latest"><b>İndir</b></a> · <a href="CHANGELOG.md">Değişiklikler</a> · <a href="CONTRIBUTING.md">Katkı</a></p>

![Uygulamalar sayfası: kalanları birazdan kapatılacak bir devre simülatörü ve lisans sunucusu hâlâ çalışan bir alan çözücü](docs/images/apps.png)

STFD, yanında başka şeyler de getiren programlar için bir Windows uygulamasıdır: Windows ile başlayan ve
program kapandıktan sonra da çalışmaya devam eden lisans sunucuları, güncelleme hizmetleri ve yardımcı
programlar. STFD'nin kısayolu önce hizmetleri başlatır, sonra programı açar; program kapanınca hizmetleri
durdurur ve yardımcı programları kapatır.

## Özellikler

- **Klasörle çalışır:** programın kurulu olduğu klasörü seçersiniz; o klasördeki programlar ve hizmetler uygulamaya ait sayılır. Aynı üreticinin başka yerlerdeki hizmetleri de önerilir.
- **Gerekeni başlatır:** seçilen hizmetler program açılmadan önce çalışır. Windows ile başlayan hizmetler yalnızca gerektiğinde başlayacak şekilde ayarlanabilir.
- **Kalanı kapatır:** bir bekleme süresinden sonra (varsayılan 30 saniye) kalan her programdan kapanması istenir, kapanmazsa sonlandırılır; ardından hizmetler durur. Bu sürede program yeniden açılırsa her şey açık kalır.
- **Yönetici iznini bir kez ister:** her açılışta değil, uygulama kaydedilirken.
- **Gerisine dokunmaz:** Windows'un, başka kullanıcıların ve başka hizmetlerin programlarına, açık olan başka bir uygulamanın kullandıklarına.
- **Geçmiş:** her seferinde neyin başladığı, durduğu, kapandığı ve neyin çalışmadığı.
- Türkçe ve İngilizce, açık ve koyu tema.

| Uygulama sayfası | Uygulama ekleme |
|---|---|
| ![Uygulama sayfası: hizmetleri, onunla görülen programlar ve şu anki durum](docs/images/app.png) | ![Devre simülatörü ekleme: üreticinin klasörlerinde bulunan hizmetler](docs/images/add.png) |

![Geçmiş: STFD her seferinde neyi başlattı, durdurdu, kapattı ve sonlandırdı](docs/images/history.png)

## Kurulum

1. [Releases](https://github.com/bugragungoz/STFD/releases/latest) sayfasından **birini** indirin (64 bit Windows 10 veya 11):
   - `STFD_<sürüm>_x64-setup.exe`: yalnızca sizin hesabınıza kurulur, yönetici izni istemez (önerilen).
   - `STFD_<sürüm>_x64_en-US.msi`: bütün hesaplara kurulur.
2. STFD'nin dijital imzası yok. SmartScreen sorarsa: **Ek bilgi** > **Yine de çalıştır**.

## Kullanım

1. **Uygulama ekle** > **Klasör seç**: programın kendi klasörü, çoğunlukla `C:\Program Files` içindeki üretici klasörü. Birbiriyle ilgisiz programlar içeren klasörler kabul edilmez.
2. Açılacak programı seçin; en olası olan en üsttedir.
3. Onunla gelip gidecek hizmetleri kontrol edin.
4. Kısayolun yerini ve bekleme süresini seçip **Uygulama ekle**'ye basın.
5. Programı yeni kısayoldan açın, her zamanki gibi kapatın.

Bir dosya, Başlat menüsü ya da görev çubuğu programı STFD olmadan açar. Bunları da kapsamak için
**Ayarlar** > **Başka yoldan açılan uygulamaları da izle** seçeneğini açın; STFD bu durumda Windows ile
başlar ve sistem tepsisinde kalır.

## Bilgisayarınızda neyi değiştirir

Bir uygulama kaydedilirken STFD, gerek duyan her hizmetinin izinlerine tek bir kayıt ekler. Bu kayıt **sizin
hesabınızın** o hizmeti sorgulamasına, başlatmasına ve durdurmasına izin verir, başka hiçbir şeye değil.
Uygulama kaldırılınca bu kayıt silinir ve hizmetin başlama biçimi eski hâline döner. Hizmeti başka bir
uygulama da kullanıyorsa bu, o uygulama kaldırılınca olur.

| Ne | Nerede |
|---|---|
| Uygulamalar ve ayarlar | `%APPDATA%\com.bugragungoz.stfd\` |
| Geçmiş (son 300 oturum) | `%LOCALAPPDATA%\com.bugragungoz.stfd\history.json` |
| Kenara alınan asıl kısayollar | `%LOCALAPPDATA%\com.bugragungoz.stfd\shortcuts\` (uygulama kaldırılınca yerine döner) |
| Windows ile başlama, yalnızca izleme açıkken | `HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run`, `STFD` değeri |

STFD hesap istemez, kullanım verisi toplamaz.

## Nasıl yapıldı

Rust, [Tauri](https://tauri.app) ve [Preact](https://preactjs.com) ile, bir yapay zekâ modeli olan Claude'un
yardımıyla yapıldı. Aynı işi birer program için yapan iki batch betiğinin yerini aldı; betikler bu reponun
geçmişinde duruyor. Kendiniz derlemek için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın.

## Lisans

[MIT](LICENSE)
