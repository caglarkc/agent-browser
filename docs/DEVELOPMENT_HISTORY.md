# Geliştirme sorunları, kararlar ve düzeltmeler

Son kayıt tarihi: **18 Ekim 2026 (Europe/Istanbul)**. Bu dosya, ürünün **ne değiştiğini, neden değiştiğini ve hangi kanıtla doğrulandığını** izler. Laboratuvar, plan, kod, test/ölçüm araçları ve belge hataları birlikte kaydedilir. Geriye dönük ilk kayıt; depodaki raporlar, korunmuş sonuçlar, Git geçmişi ve bu geliştirme oturumunun kanıtları üzerinden oluşturulmuştur. Kaydı olmayan bir arıza veya kök neden uydurulmaz.

Güncel ürün kapsamı [gereksinimler](BROWSER_REQUIREMENTS.md), teslim sırası [plan](BROWSER_PLAN.md), ayrıntılı mimari karar [ADR 001](adr/001-a1-worker-profile-topology.md) içindedir. Bu günlük bunların yerine geçmez. Tarihsel sonuçlar kendi motor/kaynak sürümleriyle geçerlidir; eski dosyalar yeni sonuca göre değiştirilmez.

## Okuma ve güncelleme kuralı

- **Düzeltildi:** belirtilen kapsamda kod/araç değişikliği ve doğrulama var; genel internet uyumluluğu veya sonraki faz kabulü anlamına gelmez.
- **Karar alındı:** gereksinim/mimari değişti; henüz uygulanmamış bölümler çözülmüş sayılmaz.
- **Açık:** düzeltme veya yeterli kapanış kanıtı yok. **Sınır:** desteklenmeyen/ölçülmeyen yetenek açıkça belirtilmiş.
- Her yeni soruna kalıcı `DEV-NNN` verilir. Kayıtta tarih/faz, belirti/etki, nedenin kanıt düzeyi, değişiklik ve gerekçesi, test/ölçüm, commit/kanıt bağlantısı ve kalan iş bulunur. Sadece düşünülen seçenekler uygulanmış gibi yazılmaz.
- Mevcut kayıt silinmez veya sonradan başarılı görünmesi için yeniden yazılmaz; kapanış/yeniden açılma tarihli takip notuyla eklenir. Hatalı kayıt düzeltmesinde önceki iddia ve düzeltme nedeni korunur.
- Kanıt commit'i biliniyorsa yazılır. Yeni kaydın kendi commit SHA’sı commit öncesinde uydurulmaz; aynı commit’te yer alması Git dosya geçmişinden izlenir. Tarihler bulgu/deney tarihidir; aşağıdaki commit tarihleri ayrıca teslim zamanını gösterir.
- Secret, gerçek credential, kişisel giriş verisi ve hassas ham payload günlüğe kopyalanmaz. Güvenli fixture/repro ve hash/kimlik kullanılır.

## Teslim zaman çizelgesi

| Teslim | Tarih | Değişiklik / neden |
|---|---|---|
| [7ff5b95](https://github.com/caglarkc/agent-browser/commit/7ff5b95) | 14 Ekim | Daha önce yapılan lab deneyleri, başarısızlıklar ve protokoller kaynaklarıyla paylaşıldı; bu commit tek tek deneylerin yapıldığı tarih değildir. |
| [82296f8](https://github.com/caglarkc/agent-browser/commit/82296f8) | 14 Ekim | Proje Agent Browser adını aldı. |
| [b295f77](https://github.com/caglarkc/agent-browser/commit/b295f77) | 15 Ekim | İnsan kontrolü olmayan kendi tarayıcımızın B01–B43 gereksinimleri ve gereksinim sırasına bağlı yedi fazı yazıldı. |
| [2d10068](https://github.com/caglarkc/agent-browser/commit/2d10068) | 16 Ekim | İlk motor engeli sonrası gerçek native çoklu sekme, profil/worker çekirdeği, kaynak pinleri ve A1 kabulü teslim edildi. |
| [2d05f28](https://github.com/caglarkc/agent-browser/commit/2d05f28) | 16 Ekim | A1 kaynak incelemesi genişletildi; CPU rekabeti ve yoğun ağda RAM tutulumu ortaya kondu. |
| [e09fab3](https://github.com/caglarkc/agent-browser/commit/e09fab3) | 16 Ekim | Fetch kalıcı referansı bırakıldı, CDP kayıtları sınırlandı; karşılaştırmalı bellek testleri ve kalan küçük artış belgelendi. |

## Ürün ve plan kararları

### DEV-001 — Benchmark laboratuvarı ürün tarayıcısı değildi

**Tarih/faz:** 14–15 Ekim; **durum:** karar alındı, A1 uygulandı. **Belirti:** normal tarayıcılar üzerindeki JEV/DOM/OCR karşılaştırmaları kendi tarayıcımızın hazır olduğu izlenimini verebilirdi. **Neden:** lab yürütme/karar yığınını ölçüyordu; kendi profil, sekme, worker ve API sözleşmemiz ayrı teslimdi. **Değişiklik:** Lightpanda tabanlı ürün `browser/` altında ayrıldı; modelden bağımsız çekirdek önce, JEV A6’da. Chromium/OCR tarihsel karşılaştırma olarak kaldı; ürün fallback’i yapılmadı. **Kanıt:** [plan §1–2](BROWSER_PLAN.md), [çekirdek](../browser/README.md); `b295f77`, `2d10068`. **Kalan:** A2–A7 kendi kapılarıyla kabul edilecek.

### DEV-002 — İnsan tarayıcı kontrolü ürün amacını bozuyordu

**Tarih/faz:** 14–15 Ekim; **durum:** kapsam kararı. **Belirti/etki:** insanın sayfa/sekme görmesi, gezmesi veya kontrol devralması istenmeyen ürün yüzeyi ve maliyet ekliyordu. **Değişiklik/gerekçe:** ürün tamamen agent odaklı; screenshot/OCR, insan gezinmesi, kontrol paneli/takeover ve genel eklenti sistemi kapsam dışı. Tek insan kanalı gerektiğinde hassas veri cevabı veren dar modül. Her input insana yönlendirilmez. **Kanıt:** [gereksinimler §9](BROWSER_REQUIREMENTS.md), [plan A4](BROWSER_PLAN.md); `b295f77`. **Kalan:** hassas girdi modülü A4’te; A1’de uygulanmış değildir.

### DEV-003 — Plan, gereksinim önceliklerini ve teslimlerini yeterince izlemiyordu

**Tarih/faz:** 15 Ekim; **durum:** plan düzeltildi. **Belirti:** benchmark/JEV odaklı eski sıra profil, yetki/egress, private input ve kalıcılık için izlenebilir teslim/kabul bırakmıyordu. **Değişiklik:** A1 profil/sekme → A2 kimlik/ağ → A3 DOM → A4 hassas girdi → A5 kalıcılık/koordinasyon → A6 uyumluluk/JEV → A7 kapasite sırası; B01–B43 eşlemesi, teslimler, T01–T12 ve sayısal başlangıç limitleri. **Kanıt:** [plan §6–9](BROWSER_PLAN.md); `b295f77`. **Kalan:** bir B-ID’nin plana yazılması uygulama kanıtı değildir; fazlar ayrı kabul edilir.

### DEV-004 — İzolasyon ile 60 profil / 500 MB hedefi kanıtsız bağlanıyordu

**Tarih/faz:** 15–16 Ekim; **durum:** topoloji kararı, kapasite açık. **Belirti:** tek görev medyanını 60 oturuma çarpmak veya bellek için güven sınırını gevşetmek güvenilir kapasite hesabı değildi. **Değişiklik:** farklı principal/etkin policy ayrı worker; bir profilin gerçek sekmeleri aynı native Session’da; ortak Node host bir kez sayılır. Topoloji erken ölçülür, 60/500 MB A7’de ayrı sınanır. **Kanıt:** [ADR 001](adr/001-a1-worker-profile-topology.md), [A1 sonuçları](A1_RESULTS.md); `2d10068`. **Kalan:** 60 bağımsız aktif profil / 500.000.000 byte kanıtlanmadı.

### DEV-005 — Localhost/CDP ve interception güvenlik sınırı sayılmamalı

**Tarih/faz:** 15–16 Ekim; **durum:** karar alındı, güvenlik açık. **Risk:** yerel süreç ham CDP’ye veya doğrudan ağa erişebilir; profil metadata’sı agent yetkisi değildir. **Değişiklik:** agent başına token/grant/revoke; OS izolasyonu, güvenilir relay ve zorunlu egress A2 teslimi yapıldı. Puppeteer interception tek ağ güvencesi sayılmaz. A1 SDK raw CDP vermez, yalnız trusted yerel fixture kullanır. **Kanıt:** [plan A2](BROWSER_PLAN.md), [ADR güvenlik sınırı](adr/001-a1-worker-profile-topology.md), [SDK sınırı](../browser/README.md); `b295f77`, `2d10068`. **Kalan:** Linux izolasyon/direct bypass/agent güvenlik kabulü yapılmadı.

### DEV-006 — Agent/sayfa serbest metni sahte parola talebi açabilirdi

**Tarih/faz:** 15 Ekim; **durum:** tasarım kararı, uygulama açık. **Risk:** prompt injection, yanlış frame/form hedefi ve agent anahtarıyla eklenti cevabı gönderme. **Değişiklik:** izinli credential/login intent, top-level/frame origin ve form-action bağlama; güvenilir amaç şablonu, ayrı eklenti kimliği, tek kullanımlık cevap, stale/replay reddi ve çıktı maskeleme A4’e bağlandı. Ephemeral private veri ile A5 şifreli profil/vault/anahtar yönetimi ayrıldı. **Kanıt:** [B13–B14/B23–B26 ve private input sözleşmesi](BROWSER_REQUIREMENTS.md), [A4–A5](BROWSER_PLAN.md); `b295f77`. **Kalan:** gerçek login, OTP, secret maskeleme ve vault kanıtları yok.

### DEV-007 — Canlı sitelerde mutlak 42/42 koşulu dış hataları ürün hatasıyla karıştırabilirdi

**Tarih/faz:** 15 Ekim; **durum:** kabul planı düzeltildi. **Neden:** rate limit, site değişimi ve gecikme; aynı 14 hedefin tekrarı bağımsız çeşitlilik değildir. **Değişiklik:** deterministik fixture/güvenlik kapıları ile canlı örnekleme, eşik, dış hata sınıfları ve tekrar politikası ayrıldı; koşudan önce sabitlenir. Domain yük/429 duruş limitleri ve sıfır yanlış-PASS ilkesi yazıldı. **Kanıt:** [plan §7 ve L17–L18](BROWSER_PLAN.md); `b295f77`. **Kalan:** yeni ürünün canlı kabulü A6’da henüz yapılmadı.

## Laboratuvarda görülen sorunlar

Bu bölüm tarihsel lab’a aittir. Buradaki model/OCR düzeltmeleri A1 ürününe JEV veya insan arayüzü eklendiği anlamına gelmez. Ana teslim commit’i `7ff5b95`; deney tarihleri kaynak raporlarda korunur.

### DEV-008 — Menü seçimi tekrarlayan model döngüsü

**Tarih:** 13 Ekim; **durum:** lab örneğinde düzeltildi. **Belirti:** önceki 12 çağrılı canlı menü koşusu aynı seçimi tekrar ederek FAIL oldu. **Değişiklik:** son eylemler karar girdisine eklendi; model geçmiş başarısız seçimi görebildi. **Kanıt:** [lab ilk doğrulama](../lab/README.md); yeni üç profil 3/3 PASS, toplam 9 çağrı. Eski ve yeni koşu ayrı korundu; hazırlık toplamı 21 çağrı. **Kalan:** tek fixture örneği genel döngü çözümü değildir; ürün controller’ının ilerleme/döngü denetimi sonraki fazdadır.

### DEV-009 — OCR’a uygulanamayan MORE ve yinelenen fiyat adayları

**Tarih:** 13 Ekim lab pilotu; **durum:** lab adapter’ında düzeltildi. **Belirti:** görsel gözleme semantik kontrol sayfalama eylemi sunuluyor, fiyat adayları yineleniyordu. **Değişiklik:** MORE yalnız DOM kontrol grubu ilerlemesi; görsel yol scroll kullanır; tekrar eden fiyat adayları düzeltildi. Pilot final toplama katılmadı. **Kanıt:** [canlı protokol](../lab/LIVE_TEST_PROTOCOL.md), [v2 sonuçları](../lab/LIVE_RESULTS.md). **Kalan:** OCR ürün yolu değildir; görsel ve DOM maliyetleri eşit kabul edilmez.

### DEV-010 — Dil farkı, navigation sırasında observation kesintisi ve bağlantı bağlamı

**Tarih:** 13 Ekim lab v1→v2; **durum:** lab adapter/protokol düzeltmesi. **Belirti:** varsayılan dil/UA farkları, navigation sırasında context yok olması ve eksik bağlantı bağlamı karşılaştırmayı etkiliyordu. **Değişiklik:** bütün modlarda ortak Accept-Language; gözlenmiş link adresi; salt okuma/gözlemde en fazla üç tekrar. Click veya JEV çağrısı otomatik yeniden gönderilmez. **Kanıt:** [protokol v1/v2 ayrımı](../lab/LIVE_TEST_PROTOCOL.md); 84 ve 42 denemelik turlar ayrı. **Kalan:** UA/render farkları devam eder; v2 her siteyi düzeltmedi.

### DEV-011 — GitHub ve OSM’de dört Lightpanda başarısızlığı

**Tarih:** 13–14 Ekim; **durum:** açık, ürün A3/A6 takibi. **Belirti:** GitHub Closed erken DONE/`issues#`; Open geçişinde undefined hedefe `dispatchEvent`; OSM History nesne geçmişi yerine genel `/history`; Details’ta 2.474 aday ve sonuçsuz MORE. **Değişiklik:** kanıt/aday kök neden ayrımı, document epoch/kararlı ref, bölge/nesne bağlamı, arama ve bağımsız verifier çözüm yolu plana yazıldı. **Kanıt:** [plan §5](BROWSER_PLAN.md), [canlı sonuçlar](../lab/LIVE_RESULTS.md): Lightpanda 10/14. **Kalan:** hydration veya motor uyumsuzluğu kesin kök neden ilan edilmedi; A1 çoklu sekme testleri bu dört siteyi kapatmaz.

### DEV-012 — Semantik DOM, rendered input ve iframe/canvas aynı yetenek değildi

**Tarih:** 13–14 Ekim; **durum:** sınır kaydı. **Belirti:** CSS-hidden/pointer testleri semantik yollarda başarısız; eski Lightpanda/driver child iframe gözleminde kısıtlı; canvas/trusted input destek dışı veya başarısız. **Değişiklik:** capability ve açık UNSUPPORTED ayrımı; gerçek rendered görünürlük/`isTrusted` eşdeğerliği vaat edilmedi. **Kanıt:** [lab README](../lab/README.md), [plan §2](BROWSER_PLAN.md). **Kalan:** A1 iframe yükleme/storage/history kanıtı, kapsamlı iframe observation veya trusted input desteği değildir.

### DEV-013 — Fixture favicon gürültüsü

**Tarih:** 13 Ekim; **durum:** lab fixture düzeltildi. **Belirti:** ilk Chrome console kaydında favicon 404. **Değişiklik:** fixture sunucusuna 204 cevabı eklendi; test logundaki gereksiz hata temizlendi. **Kanıt:** [lab ilk doğrulama](../lab/README.md). **Kalan:** bu fixture düzeltmesi canlı site console hatalarının tümünü çözmez.

## A1 motoru ve yaşam döngüsü

### DEV-014 — Aynı profilde ikinci gerçek sekme açılamıyordu

**Tarih:** 15–16 Ekim; **durum:** native motorda düzeltildi. **Belirti:** ilk ölçümde 1p×10t `BLOCKED_ENGINE`; Lightpanda 1.0.0 ikinci target’ı `TargetAlreadyLoaded` ile reddediyordu, diğer topolojilerin PASS’i A1 kapısını kapatmıyordu. **Değişiklik:** pinli upstream üzerinde aynı Session’ı paylaşan gerçek Page/CDP target modeli. Cookie kopyalayarak sahte sekme, tek sayfayı reload ile değiştirme ve Chrome fallback reddedildi. **Kanıt:** [engelli eski koşu](../browser/results/a1-2026-10-15T09-27-14-027Z/summary.json), [ADR 001](adr/001-a1-worker-profile-topology.md), [yeni kabul](A1_RESULTS.md); `2d10068`. **Kalan:** popup keşfi/bağımsız popup ömrü ayrı kapsam.

### DEV-015 — Yalnız target engelini kaldırmak yeterli değildi

**Tarih:** 15–16 Ekim; **durum:** A1 kapsamında düzeltildi. **Risk/etki:** ortak default context, history, frame arena, node kayıtları ve olay yönlendirmesi tab’ları birbirine bağlayabilirdi. **Değişiklik:** per-target page handle/context, arena/kayıt/lifecycle/network routing; tab ve frame history ayrılığı; Runtime çağrısının adreslenen target default context’ine gitmesi. Navigation/close yalnız ilgili context’leri yok eder. **Kanıt:** [A1 test raporu](A1_RESULTS.md), [native tab testleri](../browser/test/native-tabs.test.mjs), [motor patch’i](../browser/engine/multitab.patch); `2d10068`. **Kalan:** inspector grup içi context bildirimleri agent yetki sınırı değildir.

### DEV-016 — Cookie/localStorage paylaşımı ile sessionStorage ayrılığı karışabilirdi

**Tarih:** 15–16 Ekim; **durum:** native semantik doğrulandı. **Değişiklik/gerekçe:** cookie/localStorage Session/origin kapsamlı; sessionStorage top-level tab/origin kapsamlı; aynı-origin iframe tab deposunu kullanır. Opener bağımsız başlangıç kopyası alır, noopener almaz; bu sürekli senkronizasyon kopyası değildir. **Kanıt:** [A1 sonuçları](A1_RESULTS.md), [storage/opener testleri](../browser/test/native-tabs.test.mjs); 10 varyant ×3 tekrar ×3 gerçek tab corpus’u, `2d10068`. **Kalan:** kalıcı şifreli profil ve tüm DOM Storage event uyumluluğu ayrı teslim.

### DEV-017 — Profil açılışı, kota ve kapanış yarışları

**Tarih:** 15–16 Ekim; **durum:** A1 yerel host sözleşmesi uygulandı/test edildi. **Risk:** aynı profilin iki host tarafından açılması, paralel create ile kota aşımı, startup sırasında close, kill sonrası eski tab ID’si ve worker sızıntısı. **Değişiklik:** atomik profil kilidi, admission rezervasyonu, fresh session/worker/tab ID’leri, startup/close koordinasyonu, bounded olay geçmişi ve worker çıkmadan kilidi bırakmama. Worker kaybı bütün ilgili tab’ları LOST yapar; diğer profil devam eder. **Kanıt:** [host testleri](../browser/test/host.test.mjs), [CLI testi](../browser/test/cli.test.mjs), [A1 kabulü](A1_RESULTS.md); `2d10068`. **Kalan:** stale lock otomatik çalınmaz; hostile OS süreci/agent lease ve recovery güvenliği A2/A5’tir.

### DEV-018 — Ortak cookie değişimi login/logout kanıtı sayılmamalı

**Tarih:** 16 Ekim; **durum:** A1 sinyal sözleşmesi uygulandı. **Değişiklik:** opt-in `Browser.profileStateChanged` → deduplicate edilmiş `PROFILE_STATE_CHANGED`; cookie adı/değeri/URL taşınmaz. Logout sonrası ortak durum değişimi test edilir; bildirim uygulama hesabının gerçekten login/logout olduğunun kanıtı diye sunulmaz. **Kanıt:** [engine README](../browser/engine/README.md), [A1 raporu](A1_RESULTS.md); `2d10068`. **Kalan:** gerçek hesap login’i bu fixture testlerinden çıkarılamaz.

### DEV-019 — Donmuş sayfaya bakıp soak PASS üretme riski

**Tarih:** 16 Ekim; **durum:** test aracı güçlendirildi. **Risk:** doğru DOM metni retained kalırken JS durabilir; reload sayaç reset’i yanlış başarısızlık/başarı doğurabilir. **Değişiklik:** etiket ve artan tick/fetch kontrolleri; donmuş/yanlış tab negatif testleri; yalnız ilk okuma ve açık reload yeni sayaç başlangıcı oluşturur. **Kanıt:** [fixture progress testi](../browser/test/fixture-progress.test.mjs), [A1 600 s ölçümleri](A1_RESULTS.md); `2d10068`. **Kalan:** örnekleme kısa anlık duraklamaları tamamen yakalamaz.

### DEV-020 — Build/ölçüm farklı binary ile yapılabilirdi

**Tarih:** 15–16 Ekim; **durum:** kaynak/binary doğrulaması uygulandı. **Risk:** patchsiz upstream, farklı yerel binary veya Debug/Release sonuçlarının karışması. **Değişiklik:** upstream/archive/patch/değişen dosya/tam source-tree hash’leri, toolchain ve build manifesti; fresh-tree patch doğrulaması; ReleaseFast + optimize V8 snapshot; runtime startup binary hash kontrolü. Eski motor yalnız etiketli regresyon probu. Native kaynak/lisans bildirimleri korunur. **Kanıt:** [build aracı](../browser/scripts/build-engine.mjs), [source pinleri](../browser/engine/source.json), [engine açıklaması](../browser/engine/README.md); `2d10068`, `e09fab3`. **Kalan:** farklı SDK/toolchain rebuild hash’i değişirse yeni receipt/test gerekir; binary/cache Git’e yüklenmez.

## Kaynak ölçümü ve bellek düzeltmeleri

### DEV-021 — Paylaşılan host’u çarpmak ve eksik metriği sıfır saymak

**Tarih:** 15–16 Ekim; **durum:** ölçüm yöntemi/testi uygulandı. **Risk:** driver’ın her worker için yeniden sayılması, PID reuse, RSS/footprint karışması, bulunmayan counter’ın sıfır gibi görünmesi. **Değişiklik:** benzersiz process union, tek ortak host, ayrı fixture; identity/counter reset denetimi, eksikte null, ayrı setup/sustained/RSS/footprint. **Kanıt:** [memory testleri](../browser/test/memory.test.mjs), [resource testleri](../browser/test/resources.test.mjs), [rapor](A1_RESOURCE_RESULTS.md); `2d10068`, `2d05f28`. **Kalan:** sampled guard OS hard cap veya Linux PSS değildir.

### DEV-022 — Mach CPU zamanının birimi açık dönüştürülmeliydi

**Tarih:** 16 Ekim; **durum:** probe/test teslimi. **Risk:** Mach tick değerini ns sanmak CPU yüzdesini yanlış çıkarabilir. Bu kayıt bütün eski CPU sayılarının hatalı olduğuna dair iddia değildir. **Değişiklik:** gerçek `mach_timebase_info` dönüşümü, cumulative ns / gerçek monotonic süre, %100=bir mantıksal çekirdek; Node’un bağımsız CPU sayacıyla oran testi. **Kanıt:** [C probe](../browser/native/resource-probe.c), [resource testleri](../browser/test/resources.test.mjs), [ölçüm yöntemi](A1_RESOURCE_RESULTS.md); `2d05f28`. **Kalan:** watt/sıcaklık ölçülmedi, E/P çekirdek kapasitesi eşit sayılmaz.

### DEV-023 — Çok sekme CPU’da aynı worker’ın kapasitesini paylaşıyor

**Tarih:** 16 Ekim; **durum:** gözlenen sınır, optimizasyon açık. **Belirti:** 16 yoğun tab tek profilde yaklaşık bir çekirdeği dolduruyor; inspect p95 yaklaşık 160 ms ve sayaç hızı 6,24 Hz. Dört profil/worker’da yaklaşık 159% ürün CPU, p95 10,62 ms, 9,91 Hz. **Karar:** ayrı worker paralellik getirir ama RAM/thread maliyeti vardır; güven sınırı RAM için gevşetilmez. **Kanıt:** [CPU takip tablosu](A1_RESOURCE_RESULTS.md); `2d05f28`. **Kalan:** genel adalet/timeout/SLA çözümü uygulanmış değildir; tek tekrar genellenmez.

### DEV-024 — Yoğun ağda 736 MiB bir açılış sıçraması değildi

**Tarih:** 16 Ekim; **durum:** tanı tamamlandı, büyük birikim DEV-025/026 ile azaltıldı. **Belirti:** 10 tab ×250 ms/64 KiB fetch, 120 s kesintisiz koşuda 29→205→382→560→736 MiB. Tek worker, thread/FD patlaması yok. Capture kapalıyken bile tepe 417,84 MiB. **Çıkarım:** yalnız cache’i kapatmak yetmiyor; bütün artışın Node’dan geldiği varsayımı yanlış. **Kanıt:** [önceki kaynak raporu](A1_RESOURCE_RESULTS.md), [kök neden raporu](A1_MEMORY_FIX.md); `2d05f28`, `e09fab3`.

### DEV-025 — Tamamlanan fetch’ler kalıcı resolver kökü bırakıyordu

**Tarih:** 16 Ekim; **durum:** kanıtlanmış kök neden düzeltildi. **Repro:** 32 fetch ve body okuma bitince GlobalTracker başlangıcına dönmeli; eski kodda beklenen 0, bulunan 32. **Değişiklik:** resolver önce yerel handle’a alınır, kalıcı handle success/error/abort/shutdown’da bırakılır; `.settled` ve kurulum `errdefer` yolu çift release/sızıntıyı önler. JS’nin tuttuğu Response okunabilir kalır; CacheStorage completion yolu korunur. **Kanıt:** [önceki FAIL ve yeni test bağlantıları](A1_MEMORY_FIX.md), [302 native test makbuzu](../browser/results/a1-memory-fix-2026-10-16/native/manifest.json); `e09fab3`. **Kalan:** bütün olası native allocation’ların bounded olduğu sonucu çıkmaz.

### DEV-026 — CDP body/POST/metadata kaydı yeterince sınırlı değildi

**Tarih:** 16 Ekim; **durum:** native L19 sınırları uygulandı. **Neden:** eski response bütçesi target başına 200.000.000 byte; worker toplam sınırı yok; body eviction metadata tombstone’larını bırakıyordu; POST kopyası frame arena’da kalabiliyordu. **Değişiklik:** target response 1 MiB/tek 256 KiB, POST toplam 256 KiB/tek 64 KiB, her map en çok 128 kayıt; tüm worker capture kapasitesi 8 MiB. Client tavanı yükseltemez. POST gerçek free; disable/close/teardown bütçeyi iade eder; metadata düşse de geç body chunk’ı HTTP isteğini bozmaz. **Kanıt:** [L19 ve testler](A1_MEMORY_FIX.md), [patch](../browser/engine/multitab.patch); `e09fab3`. **Kalan:** cache sınırı süreç RAM tavanı veya target’lar arası adalet garantisi değildir.

### DEV-027 — HeapProfiler GC komutu desteklenmiyordu

**Tarih:** 16 Ekim; **durum:** açık capability sınırı. **Belirti:** `HeapProfiler.collectGarbage` method-not-found. **Karar:** UNAVAILABLE kaydedildi; GC çalıştı, bellek geri bırakıldı veya forced GC ile çözüm sağlandı denmedi. Üretim optimizasyonu olarak eklenmedi. **Kanıt:** [önceki rapor](A1_RESOURCE_RESULTS.md), [yeni dört koşu](A1_MEMORY_FIX.md); `2d05f28`, `e09fab3`. **Kalan:** allocation/heap profili ayrı araştırma gerektirir.

### DEV-028 — 134,8 s örnekleme boşluğu ölçümü geçersiz kıldı

**Tarih:** 16 Ekim; **durum:** eski takip serisi dışlandı, araç denetimi eklendi. **Değişiklik:** bütün kusurlu seri kabul dışı tutuldu; sleep inhibitor, ≤3 s örnek aralığı ve ≤5 s süre aşımı sınırıyla yeniden koşuldu. Kaynak/probe/binary kimliği bağımsız kontrol edildi; reddetme testi eklendi. **Kanıt:** [kaynak raporu](A1_RESOURCE_RESULTS.md), [dışlama kaydı](../browser/results/a1-resources-2026-10-16T07-29-23-666Z/followups/excluded-runs.json); `2d05f28`. **Kalan:** sleep inhibitor yüksek sistem yükündeki bütün gecikmeleri engellemez.

### DEV-029 — Düzeltme ölçümünde de iki timing denemesi reddedildi

**Tarih:** 16 Ekim; **durum:** dışlandı ve aynı eşiklerle tekrarlandı. **Belirti:** 4.304,74 ms gap/probe ~3 s nedeniyle ilk 120 s batch; 3.095,32 ms nedeniyle ilk 600 s denemesi FAIL. Aynı örneklerde sistem CPU’su %72,7/%73,9. **Değişiklik:** ham kusurlu denemeler ve gerekçeleri ayrı korundu; başka işler durdurulmadı, eşik gevşetilmedi; bağımsız kısa batch ve yeni uzun koşu tamamlandı. **Kanıt:** [iki dışlama ve ham dizinler](../browser/results/a1-memory-fix-2026-10-16/excluded-runs.json); `e09fab3`. **Kalan:** dış yük ile gap ilişkisi tek başına kesin neden ispatı değildir; CPU hızlanması çıkarılmaz.

### DEV-030 — Doğrulayıcı sabit aralıklı örnek/kontrol sayısı varsayıyordu

**Tarih:** 16 Ekim; **durum:** analiz aracı düzeltildi. **Belirti:** geçen 600 s testte 1.180 progress kontrolü nominal sayıdan az diye reddedildi; sonra örnek sayısı varsayımı da yanlış çıktı. **Kanıtlı neden:** producer batch bitince 5 s bekliyor; sampler busy iken timer tick’ini atlıyor. **Değişiklik:** gerçek başlangıç/bitiş kapsaması, her ≤3 s sample aralığı ve her tab’da ≤10 s progress aralığı denetlenir; nominal tam sayı şartı kaldırıldı. RAM/protokol/ölçüm verisi değişmedi. **Kanıt:** [ilk iki reddetme, düzeltme ve hash kaydı](../browser/results/a1-memory-fix-2026-10-16/verifier-correction.json), [5 s gap/200 MiB/failed-progress negatif testleri](../browser/results/a1-memory-fix-2026-10-16/verifier-rejection.json); `e09fab3`.

### DEV-031 — Büyük iyileşme bütün RAM artışını kapatmadı

**Tarih:** 16 Ekim; **durum:** büyük regresyon azaltıldı, küçük artış açık. **Sonuç:** aynı 120 s sürekli yükte 736,25→46,09 MiB tepe; 600 s’de 51,56 MiB, 23.662 istek, 1.180 başarılı kontrol. Dört geçerli koşuda 1.900 kontrol, native 302/302 ve ürün 23/23, kalan worker sıfır. **Kalan:** uzun testte son iki 120 s medyanı 44,69→48,33 MiB (+3,64 MiB). Bunun allocator/GC high-water davranışı veya başka tutulum olduğu kanıtlanmadı; allocation profili ve daha uzun koşu gerekir. **Kanıt:** [rapor/grafik](A1_MEMORY_FIX.md), [doğrulama](../browser/results/a1-memory-fix-2026-10-16/verification.json); `e09fab3`. A2 bu çalışmada başlatılmadı.

**16 Ekim tarihli takip:** ağsız `textContent` regresyonunda eski Page arena’sı 5.000 değişimde 1.249.840 byte büyüdü; özel ve gözlemlenmeyen Text düğümlerinin geri kazanımıyla aynı test 0 byte oldu. DEV-039–041 ve [ayrıntılı takip](A1_DOM_MEMORY_FIX.md) yeni sürümü, referans güvenliği sınırlarını ve 30 dakika ölçümünü kaydeder. Önceki ölçümler yukarıda değiştirilmeden korunur.

## Depo ve belge sürekliliği

### DEV-032 — Tamamlanan işin yalnız yerelde kalması

**Tarih:** 16 Ekim; **durum:** sürekli teslim kuralı uygulandı. **Talep/etki:** kullanıcı yapılan her işin GitHub’a gitmesini istedi; yerel diff teslim sayılmıyor. **Değişiklik:** [AGENTS.md](../AGENTS.md) ve [plan §10](BROWSER_PLAN.md) her tamamlanan işte doğrulama→commit→push→uzak SHA/temiz ağaç kontrolünü zorunlu kılar. Secret/binary/cache hariç tutulur, force push yapılmaz. **Kanıt:** `2d10068` sonrası teslim commit’leri ve Git geçmişi. **Kalan:** push başarısızsa açıkça raporlanır; başarılıymış gibi kapatılmaz.

### DEV-033 — Eski plan ve değerlendirmeler yeni ürünle karışabilirdi

**Tarih:** 14–16 Ekim; **durum:** belge önceliği tanımlandı, geçmiş korundu. **Değişiklik:** güncel gereksinim/plan esas; eski MVP, kabul, task contracts ve 27 maddelik review tarihsel destek olarak kaldı. Sheets, iki görsel motor ve iki sağlayıcı yeni ilk sürümün otomatik zorunluluğu değildir. Eski ölçümler sonradan yeni binary’ye aitmiş gibi değiştirilmez. **Kanıt:** [plan §1/§10](BROWSER_PLAN.md), [arşiv](archive/v1.0/README.md), aşağıdaki eski bulgu indeksi; `b295f77`. **Kalan:** tarihsel bir tasarımın yazılmış olması runtime PASS değildir.

### DEV-034 — Sorun/düzeltme gerekçeleri farklı raporlara dağılmıştı

**Tarih:** 16 Ekim; **durum:** bu kayıt ve sürekli güncelleme kuralı eklendi. **Değişiklik:** lab, ürün kararları, motor, ölçüm, başarısız deneme ve doğrulayıcı hataları kalıcı ID’lerle birleştirildi; README/plan/AGENTS üzerinden erişim sağlandı. **Doğrulama:** 38 DEV kaydının tekilliği/sırası, eski 27 bulgunun eksiksiz indeksi, yerel bağlantılar, commit referansları ve doküman diff’i kontrol edildi. Yalnız belge/kural değişikliği olduğundan motor testleri yeniden çalıştırılmadı. **Teslim:** bu dosyayı ekleyen Git commit’i. **Kalan:** sonraki çalışmalar aynı commit’te gerekçe/kanıt/durum kaydı eklemedikçe bu geçmiş güncel sayılmaz.

### DEV-035 — İnceleme yorumlarında kanıttan güçlü sonuçlar vardı

**Tarih:** 14–15 Ekim tasarım incelemesi; **durum:** değerlendirme düzeltildi, güvenlik varsayımları kanıt yerine konmadı. **Düzeltmeler:** JEV repo’da tanımlı `jev-1.13.0` karar modelidir; 14 hedef ve dört başarısız senaryo plan/testte isimlidir. 83,79 MiB Node dahil boru hattı ölçümüdür; bunu 60 ayrı worker maliyeti diye çarpmak doğru değildir. Planın agent başına kimlik sözleşmesini eksik tanımlaması tek anahtar zorunlu kıldığı anlamına gelmez; profil ayrılığının anılması da kalıcılık teslimi sayılmaz. Commit, referans için yararlıdır fakat belge incelemesinin önkoşulu değildir. **Kanıt:** kullanıcının paylaştığı karşı değerlendirme; [lab sonuçları](../lab/LIVE_RESULTS.md), [güncel plan](BROWSER_PLAN.md), DEV-003/004/006. **Güvenlik sınırı:** bir dosyanın gitignore’da olması yalnız o andaki takip davranışını gösterir; geçmişte hiç sızmadığının kanıtı değildir. Bu günlük yeni bir secret-history denetimi yapıldığını veya geçmişte sızıntı olmadığını iddia etmez.

### DEV-036 — Yardımcı kayıt scriptlerinde çalışma dizini ve ilk örnek varsayımı

**Tarih:** 16 Ekim bellek çalışması; **durum:** işlem sırasında düzeltildi. **Belirti:** bazı tek seferlik rapor/dışlama komutları `browser/` içindeyken tekrar `browser/` öneki kullanıp FileNotFound üretti. Dışlama makbuzu oluşturulurken ilk örneğin `elapsedMs:null` olması Python karşılaştırmasında TypeError üretti; dizin taşıması o aşamadan önce gerçekleşmişti. **Düzeltme:** doğru repo/çıktı yolu ve null kontrolü kullanıldı; zaten taşınmış dizin üzerinden devam edildi, tekrar taşıma veya ham veri üstüne yazma yapılmadı. **Kanıt sınırı:** bu yardımcı terminal hatalarının ayrı yayımlanmış logu yok; oturumdan geriye dönük kayıt. [Son dışlama makbuzları ve korunan ham dizinler](../browser/results/a1-memory-fix-2026-10-16/excluded-runs.json) nihai çıktıdır. Native motor/ölçülen yük/sonuçlar bu hatalarla değiştirilmedi.

### DEV-037 — Grafik bağımlılığı ve ham artifact biçimi ürün kodundan ayrılmalıydı

**Tarih:** 16 Ekim; **durum:** araç/depoya alma sorunu giderildi. **Belirti:** sistem/bundled Python’da matplotlib yoktu. Unified patch’in boş context satırları, native terminal çıktısı ve matplotlib SVG koordinatları whitespace kontrolüne takılıyordu. **Değişiklik:** matplotlib yalnız ignore edilmiş çalışma venv’ine kuruldu; ürün Node bağımlılıklarına eklenmedi. [`.gitattributes`](../.gitattributes) yalnız patch, yayımlanmış native ham text ve üretilmiş SVG için biçim istisnası tanımlar; kanıt byte’ları kırpılmadı. **Kanıt:** [grafik üretici](../browser/scripts/plot-memory-fix.py), [matplotlib sürüm kaydı](../browser/results/a1-memory-fix-2026-10-16/plot.txt); `e09fab3`. Bu istisnalar normal uygulama kaynaklarının whitespace kontrolünü kapatmaz.

### DEV-038 — Son konuma taşınan doğrulama receipt’i hash manifestini değiştirebilir

**Tarih:** 16 Ekim; **durum:** yayın sırasında tutarlılık sağlandı. **Risk/belirti:** doğrulayıcı yayımlanan dizinde tekrar çalışınca `verification.json` içindeki zaman ve baseline’a göreli yol değişir; daha önce çıkarılmış hash artık o dosyayı temsil etmez. **Düzeltme:** son yerleştirme ve doğrulamadan sonra evidence manifesti yeniden hesaplandı; 133 dosyanın hash’i, native log/TAP/source snapshot hash’leri ve rapor bağlantıları kontrol edildi. **Kanıt:** [evidence manifesti](../browser/results/a1-memory-fix-2026-10-16/evidence-manifest.json), [son doğrulama](../browser/results/a1-memory-fix-2026-10-16/verification.json); `e09fab3`. **Sürekli kural:** commit edilmiş tarihsel evidence üzerinde yazan aracı çalıştırma; yeni çıktı dizini kullan. Bu düzeltme eski lab/native ham örneklerini değiştirmedi.

## Eski 27 değerlendirme bulgusunun tam indeksi

Kaynak: **2 Ekim tarihli eski v2.0 tasarım değerlendirmesi** [TECHNICAL_REVIEW.md](TECHNICAL_REVIEW.md). Aşağıdakiler o günün risk/önerileridir; bugün yeni ürünün kabul edilmiş özelliği diye okunmaz. Eski kaynak her maddenin karşılığını ve G/K test yolunu korur. Güncel bağlam sütunu yalnız yeni kapsamdaki yerini açıklar; uygulama kapanışı iddia etmez.

| Eski ID | Sorun | Güncel bağlam / durum |
|---|---|---|
| I01 | Karşılaştırmadan özel runtime seçimi | Lab karşılaştırması mevcut; native motor gerekçesi DEV-014/020. Evrensel üstünlük kanıtı değil. |
| I02 | Görev/oracle belirsizliği | Bağımsız verifier ilkesi korunur; A3/A6 ürün kabulü açık. |
| I03 | Gözlem ve input semantiği karışması | DEV-012; rendered/trusted eşdeğerlik iddiası yok. |
| I04 | Node/domain kimliği iş nesnesini garanti etmiyor | A3 stale/entity/commit kontrolleri; kritik write kabulü açık. |
| I05 | 60-session RAM ve kalite farklı koşularda | DEV-004; A7 entegre kapasite kanıtı açık. |
| I06 | Session/execution/delivery karışması | Browser lifecycle A1; koordinasyon A5, Sheets ilk sürüm dışı. |
| I07 | Özel journal ve sınırsız pending/disk | A5/A7 bounded state/recovery; eski outbox tasarımı uygulanmış sayılmaz. |
| I08 | Temelsiz kapsam/takvim | DEV-001/003; faz başına ayrı teslim/kabul. |
| R01 | Ölçülmemiş MB dağılımı | DEV-004/021; kaynak ölçüldü, 60/500 MB açık. |
| R02 | Replay gerçek transport/history maliyetini atlıyor | Lab/ürün kanıtı ayrılır; A6/A7 entegre yol açık. |
| R03 | Native OOM tek session’a sınırlanır varsayımı | DEV-004/017; worker blast radius görünür, OS hard cap açık. |
| R04 | Observation version sayfa yarışını çözmüyor | A1 epoch altyapısı var; A3 action-time/nesne koşulları açık. |
| R05 | CDP lifecycle bakım bedeli eksik | DEV-014/015/020; custom patch ve test sorumluluğu sürer. |
| R06 | Egress/OS güvenliği yalnız niyet | DEV-005; A2 kabulü açık. |
| R07 | Görsel/mixed bellek minimumu belirsiz | Görsel ürün yolu kapsam dışı; eski mixed kabul yeni ürüne aktarılmaz. |
| R08 | Toplam skor kategori hatasını saklıyor | Lab aile/mod ve bütün başarısızlıkları ayrı raporlar; A6 kabulü açık. |
| R09 | Erken RAM final kanıt sanılıyor | DEV-004/031; erken topoloji ≠ nihai kapasite. |
| R10 | Operation/value wrapper anlamsız kombinasyonlar | Typed/capability sözleşmesi ilkesi; kapsamlı A3 action API açık. |
| R11 | Provider SDK/transport seçimi belirsiz | JEV A6’da; diğer provider kapsamı eski planın otomatik zorunluluğu değil. |
| R12 | History trimming provider protokolünü bozabilir | A6 entegrasyon kabulü açık; A1’de model history yok. |
| R13 | Desktop/remote OAuth karışıyor | Yeni private input A4, persistence A5; gerçek OAuth kanıtı yok. |
| R14 | Vault/token expiry belirsiz | DEV-006; A4/A5 key/expiry testleri açık. |
| R15 | Sheets cevabı sonrası local mapping kaybı | Sheets ilk ürün kapsamı dışı; eski outbox önerisi korunur. |
| R16 | Sheets batch/kota/RAW eksik | İlk ürün kapsamı dışı; kaynak öneri tarihsel. |
| R17 | İnsan düzenlemesiyle fixed-row yarışı | Sheets kapsamı dışı; insan browser kontrolü eklenmez. |
| R18 | Job SLA/soak/model bekleme süreleri tutarsız | Faz/test süreleri ayrı; native soak model E2E SLA’sı değildir. |
| R19 | MVP, DOM/AX ve finish belirsizliği | DEV-001/003/007/012; güncel B/T sözleşmesi, henüz tümü uygulanmadı. |

## Açık işlerin kısa indeksi

- **DEV-011/012:** dört canlı başarısızlık, zengin DOM/frame gözlemi ve uyumluluk A3/A6’da.
- **DEV-005/006/017:** agent yetki/egress/OS sınırı A2; private input A4; kalıcılık/lease/vault/recovery A5. Gerçek hesaplar için kabul yok.
- **DEV-023/027/031:** yük altında adalet, allocation/GC görünürlüğü ve küçük native footprint artışı araştırılacak.
- **DEV-004/021/031:** 60 aktif profil / 500 MB, Linux cgroup ve günlerce dayanıklılık A7’de açık. Bu indeks yeni faza otomatik başlama talimatı değildir.

## Kalan DOM belleği artışının takibi

### DEV-039 — textContent ile çıkarılan özel Text düğümleri Page sonuna kadar tutuluyordu

**Tarih/faz:** 16 Ekim, A1 / DEV-031 takibi; **durum:** native reproducer ve düzeltme doğrulandı; uzun koşu sonucu DEV-041’de. **Belirti/neden:** fixture her ilerlemede div.textContent değiştirir; yeni Text ve uzun metin kopyası Page arena’sına eklenir, detached eski düğüm serbest bırakılmaz. Ağsız 100 ısınma +5.000 değişim, eski kaynakta **1.249.840 byte** ek arena ile ≤64 KiB kapısını FAIL eder; yeni kaynakta **0 byte**. Bu sayaç bütün süreç veya V8 heap ölçümü değildir. **Değişiklik/gerekçe:** sıradan div/span/generic HTML’de özel oluşturulmuş, tek çocuk olan, dış referansı olmayan eski Text; tam DOM remove/append sonrası Factory recycler’a döner. Intern edilmiş pointer free edilmez. JS/CDP kimliği, native observer/cursor/range/XPath/shadow referansları ve ownership değişimleri korunur. Aynı nesneyi yerinde değiştirmek veya bütün detached düğümleri toplamak reddedildi. **Doğrulama:** ilk memory2 doğrulamasında 19 native grupta **359/359**; eski kimlik/veri, clone, observer removed/added records, disconnect sonrası erişim, Range/StaticRange, cursor/XPath snapshot, shadow slot, belge adoption ve CDP registry regresyonları; Debug leak kontrolü ve slot boyutu. **Teslim/kanıt:** bu kayıtla aynı commit’in patch/source pin’i; [rapor](A1_DOM_MEMORY_FIX.md), [native manifest](../browser/results/a1-dom-memory-2026-10-16/native/manifest.json). **Kalan:** genel DOM GC yok; bir kez dışarı verilmiş node native belleği bu yolla toplanmaz; observer/shadow/range içeren Page muhafazakâr yaşam süresini korur. Değişen boyut sınıfları kapasite bırakabilir; süreç RAM tavanı/A7 değildir.

### DEV-040 — Tanı testinde erişim hataları ve XPath bariyerinin yanlış katmana konması

**Tarih/faz:** 16 Ekim, A1; **durum:** düzeltildi, ara sürüm kabul ölçümüne alınmadı. **Belirti/neden:** scratch test PageHandle._arena erişimi derlenmedi; doğru frame.page._arena kullanıldı (bu ilk scratch derleme log’u ayrı korunmadı). Normalize/sanitizer’da Text.asNode çağrısı da derlenmedi; doğru asCData().asNode zinciri kullanıldı ve [hata çıktısı](../browser/results/a1-dom-memory-2026-10-16/native/compile-text-accessor-failure.txt) saklandı. İlk XPath koruması saf Evaluator.evaluate çağrısını koşulsuz DOM’a bağladı; scalar testin bilinçli sentinel pointer’ı ABRT üretti. **Değişiklik:** bariyer, saklanabilir XPathResult/XPathExpression sınırlarına taşındı; DOM.performSearch node-set sonuçları ayrı pinlenir. Saf evaluator tekrar DOM gerektirmeden hesaplar. **Doğrulama/kanıt:** [başarısız test](../browser/results/a1-dom-memory-2026-10-16/native/evaluator-barrier-failure.txt), ilk grup kaydı ve durdurulan superseded derleme log’u native kanıt dizinindedir. İlk memory2 düzeltmesinde Evaluator **11/11**, XPath **3/3** dahil native **359/359**; sonraki memory3 kapsamı 26 grupta **376/376**. Eski derleme yalnız bu işin kendi process ağacı durdurularak iptal edildi; başka işler durdurulmadı. Bazı salt okuma tanı çağrılarında repo kökünde package.json olmaması, eşleşmeyen zsh glob ve tahmin edilen alt kaynak adlarının bulunmaması nedeniyle çıktı alınamadı; dosya listesi/rg ile gerçek browser/alt kaynak yolları kullanıldı. **Teslim:** DEV-039 ile aynı commit ve kaynak pin’i. **Kalan:** test başarısı yeni API’lerin gelecekte ekleyeceği tüm native alias yollarının ispatı değildir; yeni node saklama yolu bu yaşam süresi kuralını korumalı.

### DEV-041 — Küçük artış için önceki 600 s testten daha uzun kabul

**Tarih/faz:** 16 Ekim, A1; **durum:** ilk memory2 ölçümü başladı (19:40:51 UTC), DEV-045 ile durduruldu; memory3 final sonucu takipte kaydedilecek. Optimize motor ürün/referans testi **34/34** geçti. **Değişiklik/gerekçe:** önceki memory1 motoru 600 s’de 51,56 MiB tepe ve son iki 120 s medyanda +3,64 MiB gösterdi. Aynı fixture/probe/dependency ile memory2 üzerinde **1.800 s reload’suz**, 10 sekmeli 64 KiB/250 ms ağ yükü için [protokol](../browser/results/a1-dom-memory-2026-10-16/protocol.json) ölçümden önce kaydedildi. Eşikler: 80 MiB tepe, ≤12 MiB ilk/son 30 s farkı, ≤2 MiB son iki 120 s artışı, ilk 300 s sonrası ≤0,1 MiB/dakika doğrusal eğim (ölçüm öncesi timestamp’li ek), sample gap ≤3 s, progress gap ≤10 s, süre aşımı ≤5 s, sıfır kalan worker. CPU eşiklenmez; ayrı raporlanır. İlk 600 s ayrıca eski 600 s ile karşılaştırılır; farklı sürelerin tepeleri eşdeğer süre gibi sunulmaz. **Kalan:** OS hard cap/günlerce soak, gerçek siteler ve A7 kabulü yok; A2/JEV başlatılmadı.

### DEV-042 — Birleşik referans testi koruma yollarını birbirinden ayırmıyordu

**Tarih/faz:** 16 Ekim, A1; **durum:** test kapsamı güçlendirildi; release sonuçları DEV-041 kanıt dizininde. **Risk/neden:** aynı Page’de önce TreeWalker/observer koruması açılırsa sonraki XPath/Range denemesi kendi koruması eksik olsa bile geçebilir. Bu, bulunan bir ürün arızası değil testin ayırt etme gücü sınırıdır. **Değişiklik/gerekçe:** [release entegrasyon testi](../browser/test/dom-memory.test.mjs) her identity, observer, XPath snapshot/compiled snapshot/string, Range/StaticRange, walker ve live childNodes senaryosuna ayrı native Page verir; CDP XPath search sonucu için ID istenmeden önce churn da sınanır. Referans testleri bellek kapısı diye sunulmaz; allocation regresyonu ve uzun süreli footprint kapısı ayrıdır. **Teslim:** DEV-039 ile aynı commit. **Kalan:** bütün native alias yollarının formal ispatı veya gerçek site conformance kabulü değildir.

### DEV-043 — Response yok edilse de HTTP Headers Page arena’sında kalıyordu

**Tarih/faz:** 16 Ekim, A1; **durum:** native regresyon ve düzeltme doğrulandı; final uzun koşu DEV-041 takibinde. **Belirti/neden:** DOM-only memory2 koşusu tekrar yükseldi; Headers nesnesi, listesi ve header metinleri Page allocator’ına konuyor, Response.deinit bunları bırakmıyordu. Ağsız 5.000 initPending/append/deinit döngüsünde **2.045.226 byte** ek Page arena ayırımı; ≤64 KiB kapısı FAIL. **Değişiklik/gerekçe:** Headers kendi pinned arena ve RC sahipliğini taşır. Request, Response, XHR ve Cache dönüşümleri native owner ref alır/bırakır; JS wrapper ve iterator ayrıca referans tutar. Parent yok olduğunda elde tutulan header/iterator bozulmaz; son ref arena’yı bırakır. Request clone/constructor hata temizliği ve HTTP cancel öncesi/sonrası sıra da gözetildi. Sadece response.headers okunmayan fixture’a özel kopyalama/promote kestirmesi kullanılmadı. **Doğrulama:** aynı allocation testi **0 byte**; üç bağımsız owner ref ve parent sonrası iterator verisi native regresyonu; mevcut Headers/Request/Response/XHR/Cache testleri final manifestte. **Kanıt:** [önce](../browser/results/a1-dom-memory-2026-10-16/native/before-header-storage.txt), [sonra](../browser/results/a1-dom-memory-2026-10-16/native/native-response.txt), [rapor](A1_DOM_MEMORY_FIX.md). **Kalan:** canlı tutulup sınırsız mutasyona uğratılan tek bir Headers nesnesi için arena içi compaction veya bütün süreç RAM sınırı değildir. **Teslim:** bu kayıtla aynı commit, memory3 kaynak pin’i.

### DEV-044 — Toplanan JS wrapper’ın TaggedOpaque kaydı arena’da kalıyordu

**Tarih/faz:** 16 Ekim, A1; **durum:** native regresyon ve düzeltme doğrulandı. **Belirti/neden:** finalizable nesne V8 tarafından toplansa bile wrapper etiketi identity arena’sında tutuluyordu. Headers düzeltmesinden sonra 1.000 ısınma +10.000 Response wrapper ve kontrollü native unit-test GC ile **319.692 byte** ek arena, FAIL. **Değişiklik:** finalizable etiketler Browser/V8 ömründeki MemoryPool’dan alınır; weak callback etiketini geri verir. Havuz Isolate kapandıktan sonra bırakılır; `done` callback yolu Page/Session pointer’ını kullanmadan tag’ini ve identity kaydını bırakabilir. Finalizer’ı olmayan DOM etiketleri eski yaşam süresini korur. **Doğrulama:** aynı 10.000 wrapper testinde **0 byte**; Env/Session/Frame/CDP kapanış testleri final native manifestte. **Kanıt:** [önce](../browser/results/a1-dom-memory-2026-10-16/native/before-identity-storage.txt), [sonra](../browser/results/a1-dom-memory-2026-10-16/native/native-identity.txt). **Sınır:** zorunlu GC yalnız bu sahiplik unit testinde kullanıldı; benchmark/ürün yoluna GC veya reload eklenmedi. **Teslim:** DEV-043 ile aynı memory3 pin/commit; genel DOM GC eklenmedi.

### DEV-045 — DOM-only ara sürüm 30 dakika kabulü olarak sunulmadı

**Tarih/faz:** 16 Ekim, A1; **durum:** tanı koşusu dışlandı ve korundu. **Belirti/karar:** memory2 ilk 600 s’den sonra da yükseldi; Header yaşam süresi kaynağı görülünce kendi diagnostic Node sürecine SIGINT ile **775,76 s** civarında kontrollü sonlandırma yapıldı. Sonuç **FAIL/INTERRUPTED**, 1.540 progress kontrolü ve sıfır kalan worker; ilk/son pencere medyanı yaklaşık 32,70→43,80 MiB, tepe yaklaşık 46,13 MiB. **Gerekçe:** birincil DOM testi 0 byte olsa da tam pipeline artışı kapanmış değildi. **Kanıt:** [dışlama kaydı ve tam ham dosyalar](../browser/results/a1-dom-memory-2026-10-16/excluded-runs.json), [memory2’nin 359 native ve 34 release ara sonuçları](../browser/results/a1-dom-memory-2026-10-16/iterations/memory2/). Eski snapshot/log’lar son sürümle üzerine yazılmadı. **Kalan/takip:** aynı 1.800 s protokol ve eşikler memory3 ile tekrar uygulanır; eşikler gevşetilmedi, bu kısmi koşudan uzun-soak PASS çıkarılmadı. **Teslim:** aynı commit.

### DEV-046 — Boş test filtresi başarı sayılabiliyordu

**Tarih/faz:** 16 Ekim, A1; **durum:** test aracı düzeltildi, sonuçlar yeniden kaydedildi. **Belirti/neden:** ek XHR grubunda yanlış `WebApi: XMLHttpRequest` filtresi **0/0** döndü; yardımcı script yalnız passed==total kontrol ettiği için bunu kabul edebiliyordu. **Değişiklik:** gerçek `WebApi: XHR` filtresi seçildi; her grubun total>0 koşulu zorunlu oldu. **Kanıt:** native dizinindeki `zero-xhr-filter.txt` ve ilk grup kaydı korunur; son manifest XHR’ın gerçekten çalıştırıldığını ve bütün grupların pozitif sayısını gösterir. Ürün testi arızası veya motor düzeltmesi olarak sunulmaz. **Teslim:** DEV-043/044 ile aynı commit. [Yayımlanan native kayıt aracı](../browser/scripts/record-native-memory.py), tam kaynak ağacı pin’ini kontrol eder; [pozitif/0-test negatif doğrulaması](../browser/results/a1-dom-memory-2026-10-16/native/tool-validation.json) saklandı. Ham ara-sürüm log’ları değiştirilmeden korunabilsin diye nested native log yollarına da whitespace niteliği eklendi (DEV-037 takibi).

### DEV-047 — Uzun testteki boşluk motor arızası değil, clamshell sleep

**Tarih/faz:** 18 Ekim, A1; **durum:** ölçüm kesintisinin nedeni doğrulandı, eski koşu FAIL olarak korunur. **Belirti/kanıt:** 16 Ekim memory3 koşusu 1.800 s hedefi yerine 2.725,84 s ve tek **1.003.389 ms** sample boşluğuyla sonuçlandı. macOS güç kaydı aynı aralıkta `Clamshell Sleep` ve ardından DarkWake gösterir. **Karar/değişiklik:** eski veri kabul dışıdır; ham dosyalar değişmez. Yeni koşuda `caffeinate -dims` ve her sample/progress/heap gözleminde JSONL checkpoint kullanılır; kapak kapanması bu araçla mutlak engellenemez, ≤3 s gap ve ≤5 s overrun kapıları yine zorunludur. **Kanıt:** [sınıflandırma](../browser/results/a1-memory-continuity-2026-10-18/previous-run-classification.json), [yalnız ilgili güç olayları](../browser/results/a1-memory-continuity-2026-10-18/previous-sleep-evidence.txt). **Kayıt biçimi:** ham güç olayı satırlarındaki trailing whitespace Git diff kontrolüne takıldı; byte’ları değiştirmeden yalnız bu raw-evidence yolu `.gitattributes -whitespace` kapsamına alındı (DEV-037 ile aynı koruma ilkesi). **Kalan:** kesintisiz yeni koşu ve bağımsız doğrulama tamamlanmadan uzun-soak PASS yok; bu olay tek başına kalan bellek artışını açıklamaz. **Teslim:** mevcut bellek düzeltmeleriyle aynı commit.

### DEV-048 — Heap ve physical footprint için ayrı gözlemlenebilirlik

**Tarih/faz:** 18 Ekim, A1; **durum:** araç eklendi, 3 s smoke geçti; uzun ölçüm sürüyor. **Neden/değişiklik:** yalnız process footprint, artışın JS heap kapasitesinden mi native yaşam süresinden mi geldiğini ayıramaz. Ayrı [tanı aracı](../browser/scripts/diagnose-heap-memory.mjs), aynı fixture/probe/bağımlılıklar ve memory3 binary ile ilk mevcut sekmenin CDP oturumundan 5 s’de bir `Runtime.getHeapUsage` okur. Browser tek V8 Isolate paylaşır; yeni worker/browser açılmaz. Snapshot ve canlı checkpoint’ler saklanır; zorunlu GC/reload yapılmaz. [Önceden kaydedilen protokol](../browser/results/a1-memory-continuity-2026-10-18/protocol.json), önceki bütün eşikleri korur. [Analiz](../browser/scripts/analyze-heap-memory.mjs) heap sürekliliğini ve fiziksel örneklerle hizalamayı kontrol eder. V8 kapasitesi physical RAM sayılmaz; footprint−used farkı native canlı byte sayacı değildir. **Araç denemesi:** ilk dosya üretim komutu browser çalışma dizininde repo-root yolu kullandığı için dosya bulamadı; doğru göreli yolla yeniden çalıştırıldı, native kaynak/sonuç etkilenmedi. **Kalan:** uzun koşu bitince gerçek değerler ve sınırlar eklenecek. **Teslim:** aynı commit, A2/JEV kapsam dışı.

### DEV-049 — Kesintisiz koşu, bellek kabulü anlamına gelmez

**Tarih/faz:** 18 Ekim, A1; **durum:** memory3 uzun koşusu kabulde FAIL; saklandı, eşikler değiştirilmedi. **Kanıt:** [1.800 s ham koşu](../browser/results/a1-memory-continuity-2026-10-18/network-1800/), [kabul kaydı](../browser/results/a1-memory-continuity-2026-10-18/acceptance-status.json), [reddeden verifier](../browser/results/a1-memory-continuity-2026-10-18/rejected-verification.txt). 71.671 istek/3.560 başarılı progress, sıfır kalan worker ve süreklilik sağlandı; producer bu nedenle PASS yazdı. Ancak ilk/son 30 s medyanı **34,27→49,50 MiB** ve son iki 120 s medyanı **31,33→48,58 MiB (+17,25)**: bağımsız bellek kapıları FAIL. Isınma sonrası eğim **+0,0451 MiB/dakika** sınırın altında olsa bile diğer kapılar geçilmedi. **Araç olayı:** koşunun summary dosyası oluşmadan erken verifier çağrısı ENOENT verdi; kabul kararı tamamlanmış ham veri üzerinden yeniden çalıştırılan verifier’a dayanır. **Takip:** geç gelen yükselişin Response payload yaşam süresi adayı ayrı regresyonda sınanır; önceki üç mekanizmanın native 0-byte sonuçları, süreç footprint’inin sabit olacağını tek başına kanıtlamadı. **Teslim:** aynı bellek takip commit’i.

### DEV-050 — Tüketilmiş Fetch gövdesi, Response GC’sine kadar tutuluyordu

**Tarih/faz:** 18 Ekim, A1; **durum:** önceki davranış doğrudan regresyonla doğrulandı; yeni düzeltme test/derlemede. **Neden/kanıt:** `Response` ve `Fetch` metadatası ile HTTP payload aynı arena’da yaşar; `response.text()` JS sonucunu ürettikten sonra 64 KiB native kopya Response nesnesi toplanana kadar kalır. Bu sonsuz bir kök sızıntısı değil, gereksiz uzun tutmadır; footprint tepesinin GC zamanlamasına bağlı dalgalanmasına adaydır. 128 tüketilmiş Response metadatasını canlı tutan ağsız test **12.663.404 byte** native depolama ve ≤512 KiB kapısında FAIL verdi. [Önceki kaynak/çıktı](../browser/results/a1-response-body-memory-2026-10-18/native/). Baseline’da ek allocator seam eski metadata allocator’ını aynen döndürür; production Fetch çağrıları aynı seam’i kullanır. **Değişiklik:** fetched payload ayrı pooled arena; `consumeAs` sonucuna kopyalama tamamlanınca veya parse reddi/hata/teardown’da bırakılır. Metadata/header/URL korunur; tüketilmiş, mevcut byte body boş byte varyantı ile korunarak `bodyUsed`, `.body` ve `clone` kuralları sürer. Borrowed slice döndüren native `consumeBytes` erken bırakılmaz. V8 buffer/typed array, Blob ve FormData sonuçları kendi kopyalarına sahiptir. Constructor/clone payload sahipliği ve genel stream/DOM GC bu düzeltmenin dışında kalır. **Kalan:** yeni native/release ve aynı 1.800 s kapıları bitmeden PASS yok. **Teslim:** memory4 kaynak/patch ve kanıtlarla aynı commit.

**18 Ekim takip:** aynı 128 Response testinde yeni kaynak **36.124 byte**, 512 KiB kapısı PASS; 26 dolu grupta **377/377** native test geçti. Sayaç Response metadata/payload arena’ları içindir; Header arena’ları iki ölçümde de değişmeden hariçtir. Release derlemesi ve uzun kabul henüz bitmedi.

### DEV-051 — Payload reproducer’ının iki kurulum hatası

**Tarih/faz:** 18 Ekim, A1; **durum:** tanı testi düzeltildi; ürün hatası olarak sayılmaz. **Denemeler:** ilk test yerel `testing` sabitiyle dosyadaki sabiti gölgeledi; derleyici reddetti. İkinci deneme native’dan `getText` çağırırken `Execution.js.local` atamadığı için null panic/ABRT verdi. **Değişiklik:** mevcut dosya import’u kullanıldı; Local.Scope ve Execution local alanı, projedeki IDB/native çağrı örüntüsüne göre atanıp defer ile geri alınır. **Kanıt:** [derleme hatası](../browser/results/a1-response-body-memory-2026-10-18/native/compile-reproducer-shadowing.txt), [null-local denemesi](../browser/results/a1-response-body-memory-2026-10-18/native/reproducer-null-local.txt); son kurulumla gerçek bellek kapısı FAIL elde edildi (DEV-050). Zorunlu GC eklenmedi. **Teslim:** aynı commit.

### DEV-052 — Ölçüm sürücüsü bütün tarihçeyi RAM’de tutuyordu

**Tarih/faz:** 18 Ekim, A1 ölçüm aracı; **durum:** araç düzeltildi, smoke/uzun ölçüm bekleniyor. **Neden/kanıt düzeyi:** memory3 uzun koşusunda sürücü footprint’i büyüdü; kaynakta samples/checks/heap dizilerinin bütün koşuyu RAM’de tuttuğu doğrulandı. Bu diziler ayrı bir büyüyen kaynaktır; gözlenen sürücü artışının her byte’ını yalnız bu kaynağa atfetmiyoruz. **Değişiklik:** `diagnose-heap-memory.mjs` canlı sample/progress/heap kayıtlarını JSONL’e yazar ve RAM’de yalnız son gözlemi tutar. Son physical sample ve worker teardown’dan sonra tam JSON arşivi yeniden okunur; offline analiz belleği ölçülen tarayıcı aralığına katılmaz. Kayıt arşivi azaltılmaz; ham/JSONL eşliği heap analiz aracı tarafından denetlenir. **Sınır:** Puppeteer/Node ve analiz maliyeti hâlâ vardır; tarayıcı native footprint’i ve driver/product satırları ayrı raporlanır. Fixture, sampler/probe, varsayılan ürün kotaları ve A2/JEV değişmez. **Araç koruması:** tamamlanmış ve manifest’i oluşmamış kısmi dizinler için iki üzerine-yazma negatif kontrolü [geçti](../browser/results/a1-response-body-memory-2026-10-18/native/observer-overwrite-guard.json); ikisinde de yeni worker başlatılmadan çıkılır ve eski veri değişmez. **Kalan:** memory4 release sonrası smoke ve aynı uzun kabul kapıları. **Teslim:** aynı commit.

### DEV-053 — Promise çözümlemesi sonrası payload temizliği yerel sahipliğe taşındı

**Tarih/faz:** 18 Ekim, A1; **durum:** kaynak gözden geçirmesiyle düzeltilen risk, son test/derleme yenileniyor. **Kanıt düzeyi:** `PromiseResolver._resolve` sonucunu üretip V8 Resolve’dan sonra `local.runMicrotasks()` çağırır; thenable çözümlemesi de JS çalıştırabilir. İlk yeni tasarımda `defer self.releaseFetchedBody()` bu girişten sonra Response’a tekrar erişiyordu. Çalışırken UAF elde edildiği iddia edilmez; bugünkü bazı frame kapanışları zaten ertelenir. **Değişiklik/gerekçe:** body varyantı kopyalanır, payload sahipliği Response’tan yerel scope’a alınır; JS sonucuna kopyalama ve olası callback boyunca arena canlı kalır, sonra yalnız yerel arena pointer’ı bırakılır. Promise girişinden sonra Response dereference gerekmez. Metadata adresi değiştirilmez. **Deneme/kanıt:** önceki kaynak pin’indeki 377 native test ve bitmemiş release build [ayrı iterasyonda](../browser/results/a1-response-body-memory-2026-10-18/iterations/memory4-before-detach/) korunur. Yalnız kendi aktif compiler PID’sine SIGTERM gönderilerek build durduruldu; ara binary kabulde kullanılmadı. Son kaynak yeniden pin’lendi; eski kanıtın üzerine yazılmadı. **Kalan:** son native/release ve uzun ölçüm. **Teslim:** aynı commit.

**18 Ekim takip:** payload sahipliğinin scope’a alınmış son kaynak pin’inde 26 dolu grupta **377/377 native** yeniden geçti; aynı 128 Response karşılaştırması **36.124 byte**. Release ve uzun kabul hâlâ bekleniyor.

### DEV-054 — Arena tekrar kullanım testinde farklı veri kontrolü

**Tarih/faz:** 18 Ekim, A1 test aracı; **durum:** test güçlendirildi. **Neden:** ilk API testi hem saklanan sonuçta hem sonraki 128 fetch’te aynı `x` byte’larını kullanıyordu; yanlış bir borrowed buffer yeniden aynı veriyle yazılırsa bozulma görünmeyebilirdi. **Değişiklik:** saklanan altı dönüşüm sonucu `x`, tekrar kullanılan fetched payload `y` olur; veri kopyası yerine eski arena’ya işaret edilirse sonuç karşılaştırması reddeder. **Kanıt:** eski memory3 binary ile güçlendirilmiş davranış kontrolü **14/14** geçti; ilk aynı-veri kontrolü [iterasyonda](../browser/results/a1-response-body-memory-2026-10-18/iterations/api-same-payload-control/) korundu. Son kaynakla yeniden release kontrolü yapılacak; bu kontrol tek başına bellek kabulü değildir. **Teslim:** aynı commit.

**18 Ekim doğrulama:** güçlendirilmiş dönüşüm kontrolleri dahil **49/49 release testi** ve JSON/JSONL eşliği doğrulanan streaming smoke geçti; [release manifest](../browser/results/a1-response-body-memory-2026-10-18/integration/test-manifest.json), [smoke kontrolü](../browser/results/a1-response-body-memory-2026-10-18/native/observer-smoke-check.json). Aynı kapılarla memory4 1.800 s koşusu başladı; uzun kabul hâlâ açık.

**18 Ekim kapsam takibi:** source review, fetched multipart `formData()` yolunda da payload ömrünün kısaldığını gösterdi. Metin, File içeriği, MIME ve dosya adının kendi owner’ına kopyalandığı incelendi; farklı `y` payload’larıyla 128 tekrar kullanımından sonra multipart metin/File verisini sınayan ek release case yazıldı. İlk 49-test kanıtı korunur; uzun koşu sonrası final suite bu ek case ile yeniden kaydedilecek. Native binary/source değişmedi.

### DEV-055 — Sürücü heap’i ile native tarayıcı ölçümü ayrıldı

**Tarih/faz:** 18 Ekim, A1 ek tanı; **durum:** araç hazır, mevcut 1.800 s koşusundan sonra çalıştırılacak. **Belirti:** tarihçe dizileri streaming’e taşınmış olsa da Node sürücü footprint’i dalgalanır; yalnız footprint ile gerçek JS tutulumunu, V8 kapasitesini veya toplanmayı bekleyen çöpleri ayıramayız. **Değişiklik:** ayrı `diagnose-driver-memory.mjs`, 5 s’de bir sayısal `process.memoryUsage`, V8 heap istatistikleri ve public Page request/finished/failed sayaçları yazar. `--post-run-driver-gc` yalnız ayrı tanı koşusunun son ölçülen resource örneğinden sonra, browser hâlâ canlıyken Node PID’sine GC uygular; native worker’a uygulanmaz ve üretim optimizasyonu değildir. **1.800 s ana kabulde GC/reload yoktur.** Heap dump/credential/veri değerleri kaydedilmez. **Araç hataları:** paket kaynağı önce eski `lib/esm` yolunda arandı; kurulu 25.13.0 `lib/puppeteer` altındadır. Repo-root `require.resolve` paket bulmadı; browser çalışma dizininde çözüldü, eksik bağımlılık sorunu değildi. Analiz scriptindeki `-2**20` unary precedence sözdizimi `-(2**20)` olarak, herhangi bir tanı koşusu başlamadan düzeltildi. Request sayaçları `finally` içinden de okunacağı için try bloğundan konfigürasyon scope’una taşındı; bu da koşu öncesi kaynak incelemesinde düzeltildi. **18 Ekim araç takibi:** numeric/GC-zaman sınırı smoke doğrulandı; mevcut `/metrics` endpoint’i yalnız tanı spawn’ında `--disable-metrics` kaldırılarak açıldı, üretim SDK/varsayılanı değişmedi. Salt okunur class/size histogramı `heap --noContent --forkCorpse` ile ayrı 600 s tanıda alındı; ham object içeriği istenmedi. C allocator kullanımı ve capture cache’in 64 KiB sınıfındaki ayırımları ayrıştırılıyor. **Kalan:** ayrı 600 s gözlemi ve attribution; Node GC sonucu tek başına genel sızıntısızlık veya native kabul kanıtı sayılmaz. **Teslim:** aynı commit.

### DEV-056 — Memory4 scoped düzeltmeler geçti, fiziksel bellek eğimi kabulü geçmedi

**Tarih/faz:** 18 Ekim, A1; **durum:** açık; A2/JEV yok. **Kanıt:** [kabul FAIL](../browser/results/a1-response-body-memory-2026-10-18/acceptance-status.json), [ham 1.800 s](../browser/results/a1-response-body-memory-2026-10-18/network-1800/). 71.727 istek/3.560 progress/0 worker leak; footprint 29,47→34,89 MiB, tepe 49,84, OLS **+0,7035 MiB/dakika**, sınır +0,1. Süreklilik/progress PASS bellek PASS değildir. Dört doğrudan sahiplik mekanizması giderildi; bütün-process eğim kapanmadı. **Ek gözlem:** 28. dakikada eğim zaten yaklaşık +0,86 iken read-only VM-region corpse snapshot alındı (1,59 s); komut/zaman [kayıtlı](../browser/results/a1-response-body-memory-2026-10-18/native-vm-probe.json), maksimum sample gap 1,595 s. GC/reload/debugger uygulanmadı. **Yorum sınırı:** malloc snapshot 14,1 MiB allocated/1,4 MiB fragmentation gösterir, tüm byte’ların nedeni çıkmaz. Mevcut native arena/V8 metrics ve ayrı Node tanısı gerekir. **Teslim:** doğrulanan değişiklikler ve başarısız sonuçlarla checkpoint; takip açık kalır, eşikler gevşetilmedi.

### DEV-057 — Multipart testinde mevcut File-getter kapsam sınırı

**Tarih/faz:** 18 Ekim, A1 test; **durum:** test kapsamı düzeltildi, ürün uyumluluğu açık. **Belirti:** ek multipart case, `FormData.get('file')` sonucunu File varsaydı; **48/50** (case+parent FAIL). Kaynak `FormData.get/getAll/iterator` dosya girdisini ad-string’e dönüştürüyor; memory4 bu API’leri değiştirmedi. **Karar:** bu mevcut Web API uyumluluk açığı A3/A6 takibidir; A1’de File-dönüşünü destekliyor gibi PASS üretilmez. Payload sahipliği, desteklenen multipart serializer ile text/file byte’ları, filename ve MIME’ın 128 farklı `y` gövde tekrar kullanımından sonra korunması üzerinden sınandı. **Kanıt:** [ilk başarısız paket](../browser/results/a1-response-body-memory-2026-10-18/integration-final/), [50/50 son paket](../browser/results/a1-response-body-memory-2026-10-18/integration-complete/). Mevcut getter açığı çözülmedi; test edilen sahiplik kapsamı açıkça belirtildi. **Araç notu:** metrics-adapter eklenirken browser cwd’de root-relative yol kullanımı dosya bulamadı; komut doğru kökten tekrarlandı, native kaynak etkilenmedi. **Teslim:** aynı checkpoint.

## Yeni kayıt şablonu

```markdown
### DEV-NNN — Kısa sorun/karar adı

**Tarih/faz:** ...; **durum:** açık / karar alındı / düzeltildi / sınır.
**Belirti ve etki:** ...
**Neden ve kanıt düzeyi:** doğrulandı / aday / henüz bilinmiyor; repro/iz ...
**Değişiklik ve gerekçe:** önce → sonra; reddedilen seçenek ve nedeni ...
**Doğrulama:** test/ölçüm, sürüm ve kapsam; FAIL/NOT_RUN/UNSUPPORTED dahil ...
**Teslim:** commit veya aynı commit'in Git dosya geçmişi; güvenli kanıt bağlantısı ...
**Kalan iş / takip:** ...
**Tarihli takip:** kapanış/yeniden açılma veya kayıt düzeltmesi; eski iddiayı gizleme ...
```
