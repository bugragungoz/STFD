> [!WARNING]
> **Henüz günlük kullanımda denenmedi.** STFD otomatik testlerinden geçiyor, gerçek bir Windows üzerinde de: programların kapatılması ve sonlandırılması, bir hizmetin başlatılıp durdurulması, derlenen uygulamanın kısayolundan açılması. Ama çok sayıda gerçek programla denenmedi, uygulamanın içinden güncelleme de GitHub üzerinden denenmedi. Çalışmayan bir şey olursa issue açabilirsiniz.

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" alt="STFD logosu: bir program ve onunla gelip giden iki şey, yeşil renkte">
</p>

<h1 align="center">STFD</h1>
<p align="center"><b>Shut The Fluff Down</b> - bir programı ihtiyaç duyduğu hizmetlerle açar, arkasında bıraktıklarını kapatır.</p>

<p align="center">
  <a href="README.md">English</a> |
  <b>Türkçe</b>
</p>

<p align="center"><a href="https://github.com/bugragungoz/STFD/releases"><b>İndir</b></a> · <a href="docs/MANUAL.tr.md">Kullanım kılavuzu</a> · <a href="CHANGELOG.md">Değişiklikler</a></p>

![Uygulamalar görünümü: kalanları birazdan kapatılacak bir devre simülatörü ve bir programı hâlâ çalışan bir alan çözücü](docs/screenshot-main.png)

STFD, yanında başka şeyler de getiren programlar için bir Windows uygulamasıdır: Windows ile başlayan ve
program kapandıktan sonra da çalışmaya devam eden lisans sunucuları, güncelleme hizmetleri ve yardımcı
programlar. STFD'nin kısayolu önce hizmetleri başlatır, sonra programı açar. Program kapanınca STFD
hizmetleri durdurur ve yardımcı programları kapatır.

## Özellikler

- **Klasörle çalışır:** seçtiğiniz klasördeki programlar ve hizmetler uygulamaya aittir; aynı yayıncının hizmetleri de önerilir.
- **Gerekeni başlatır:** seçilen hizmetler program açılmadan önce çalışır, artık Windows ile başlamaları gerekmez.
- **Kalanı kapatır:** bir beklemeden sonra kalan her programdan kapanması istenir, kapanmazsa sonlandırılır; ardından hizmetler durur.
- **Bir kez sorar:** Windows yönetici iznini her açılışta değil, uygulama kaydedilirken ister.
- **Gerisine dokunmaz:** Windows'un ve başka kişilerin programlarına, açık olan başka bir uygulamanın kullandıklarına.
- **Geçmiş:** her seferinde neyin başladığı, durduğu, kapandığı ve neyin çalışmadığı.
- **Geri al:** değişiklikler ve temizlenen geçmiş Ctrl+Z ile geri gelir.
- **33 tema:** koyu ve açık, Türkçe ve İngilizce arayüzle.
- **Güncelleme:** STFD yeni sürüme bakar, ancak siz isteyince kurar.

![Devre simülatörünü açma: STFD hizmetlerini başlatır, onu takip eder, kapanınca geri sayar, kalanları kapatır; Geçmiş neyin başlatılıp durdurulup kapatıldığını listeler](docs/demo-open-close.gif)

| Uygulama sayfası | Ayarlar |
|---|---|
| ![Uygulama sayfası: şu anki durum, hizmetleri ve onunla görülen programlar](docs/screenshot-app.png) | ![Ayarlar, Görünüm: her temada pencerenin küçük resmini gösteren tema seçici](docs/screenshot-settings.png) |

Görseller İngilizce arayüzü ve uydurma programları gösterir.

## Kurulum

1. [Releases](https://github.com/bugragungoz/STFD/releases) sayfasından **bir** dosya indirin (64 bit Windows 10 veya 11):
   - `STFD-<sürüm>-setup.exe`: yalnızca sizin hesabınıza kurulur, yönetici izni istemez (önerilen).
   - `STFD-<sürüm>-x64.msi`: bütün hesaplara kurulur.
   - `STFD-<sürüm>.exe`: tek dosya, kurulum gerekmez.

   1.0.1 ve öncesinde yalnızca ilk ikisi var, adları biraz farklı.
2. STFD'nin dijital imzası yok. SmartScreen sorarsa: **Ek bilgi** > **Yine de çalıştır**.
3. STFD'yi açın, **İlk uygulamanızı ekleyin** düğmesine basın ve dört adımı izleyin. Gerisi [kılavuzda](docs/MANUAL.tr.md).

## Nasıl yapıldı

Rust, [Tauri](https://tauri.app) ve [Preact](https://preactjs.com) ile, bir yapay zekâ modeli olan Claude'un
yardımıyla yapıldı. Aynı işi birer program için yapan iki batch betiğinin yerini aldı; betikler bu reponun
geçmişinde duruyor.

## Lisans

[MIT](LICENSE)
