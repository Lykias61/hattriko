# HatTriko — Futbol XOX

Futbol XOX oyunu, `transfermarkt-datasets` verisinden üretilen yerel JSON ve
SQLite dosyalarıyla çalışır. Kapsam Premier League, La Liga, Serie A,
Bundesliga, Ligue 1 ve Süper Lig'dir.

## Hazır veri

- `players.sqlite`: Ana kaynaktaki **50.149 oyuncu** ve **175.165 transferin**
  tamamı, tarihsel sayfalardan eklenen oyuncular ve hedef liglerdeki birleşik
  oyuncu-kulüp bağlantıları. Güncel üretimde toplam **65.043 oyuncu** vardır.
- `players.json`: Oyunun tarayıcıda kullandığı **32.198 bağlantılı oyuncu**.
- `teams.json`: Karma moddaki 114 kulüp, veritabanındaki 43 kulüplük Gurme
  havuzu ve 2026–27 için eklenen Amed SK ile Çorum FK; birleşik **141 kulüp**.
- `historical_player_clubs.json`: Bu 141 kulübün tüm transfer sayfalarından
  çıkarılan **60.411 oyuncu** ve **99.688 oyuncu-kulüp bağlantısı**.

Gönderilen `transfermarkt-datasets-master.zip` bir kaynak kod arşividir; büyük
tabloları değil DVC işaretçilerini içerir. `build_transfermarkt_database.py`
arşivi doğrular ve arşivin README'sinde yayımlanan güncel DuckDB dosyasını
indirerek yukarıdaki üç çıktıyı yeniden üretir.

## Tarihsel veriyi ve veritabanını yeniden oluştur

Python 3.10+ ile:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python collect_historical_players.py
.venv\Scripts\python build_transfermarkt_database.py
```

Tarihsel toplayıcı yalnız transfer tablolarındaki oyuncu hücrelerini okur,
oyuncuları Transfermarkt kimliğiyle tekilleştirir ve her kulüp sonucunu
`.transfermarkt_source/club_transfer_history/` altında önbelleğe alır. Böylece
yarıda kalan bir çalışma yeniden başlatıldığında yalnız eksik kulüpler indirilir.
Sayfaları baştan almak için `--refresh` kullanılabilir.

Temiz bir klasörde henüz `teams.json` yoksa önce
`build_transfermarkt_database.py` bir kez çalıştırılarak temel takım listesi
oluşturulur; ardından yukarıdaki iki komut sırasıyla çalıştırılır. Tarihsel JSON
varsa veritabanı oluşturucu onu otomatik olarak birleştirir.

Farklı bir arşiv veya kaynak dosyası için:

```powershell
.venv\Scripts\python build_transfermarkt_database.py `
  --archive "C:\path\transfermarkt-datasets-master.zip" `
  --source-db ".transfermarkt_source\transfermarkt-datasets.duckdb"
```

İndirme yarıda kalırsa `.part` dosyasından devam edilir. Kaynağı yeniden
indirmek için `--force-download` kullanılabilir. Terminalde indirme ve aktarma
ilerlemesi gösterilir.

## Kulüp logolarını içe aktar

Gönderilen `football-logos-master.zip` arşivindeki logoları kulüp kimliğine
göre eşleyip çıkarmak için:

```powershell
.venv\Scripts\python import_football_logos.py `
  --archive "C:\path\football-logos-master.zip"
```

Logolar `assets/logos/{club_id}.png` veya özgün kaynak JPG ise
`assets/logos/{club_id}.jpg` biçiminde saklanır; kaynak yol ve dosya
özeti `assets/logos/manifest.json` içindedir. Gönderilen arşivde Amed SK,
Çorum FK ve bazı tarihsel Türk kulüplerinin logosu bulunmamaktadır; Amed SK ve
Çorum FK için kullanıcı tarafından sağlanan özgün görseller ayrıca eklenmiştir.

Eşleme aynı lig içinde tam normalize ad veya incelenmiş kulüp-ID alias'larıyla
yapılır; benzer isimli farklı kulüpler fuzzy eşlemeyle birleştirilmez. Veri
tabanı tekrar üretildiğinde mevcut logo dosyaları `teams.json` içine yeniden
eklenir.

SQLite içindeki ana tablolar:

- `players`: tüm oyuncu profilleri ve normalize arama adı
- `transfers`: tüm transfer geçmişi
- `clubs` ve `competitions`: kaynak katalog, hedef kayıtlarında `is_target = 1`
- `club_logos`: kulüp kimliği, web logo yolu, kaynak ve dosya özeti
- `player_target_clubs`: oyun için görünüş/transfer/mevcut kulüp birleşimi
- `player_target_clubs.sources`: tarihsel sayfa bağlarında ayrıca `club_history`
- `meta`: kaynak sürümü, arşiv özeti ve üretim tarihi

## Oyunu aç

Hesap, e-posta doğrulama ve profil verisi Supabase Auth/Postgres üzerinde;
online hamleler Supabase Realtime Broadcast/Presence üzerinde, oda sinyalleme
ve sunucu doğrulamalı matchmaking ise FastAPI/WebSocket üzerinde çalışır.
İlk kurulumda [supabase_schema.sql](./supabase_schema.sql) içeriğini
Supabase Dashboard → SQL Editor içinde bir kez çalıştır. Auth → URL
Configuration alanında yerel geliştirme için Site URL/Redirect URL olarak
`http://127.0.0.1:8000/`; üretim için Site URL olarak
`https://www.hattriko.com/` ve Redirect URL olarak
`https://www.hattriko.com/**` adresine izin ver.

Dashboard → Realtime Settings bölümünde misafir davet odalarının çalışması için
`Allow public access` açık olmalıdır. SQL dosyasının sonundaki
`realtime.messages` politikaları, giriş yapmış oyuncuların Ranked private
Broadcast/Presence kanallarına erişimini açar.

Alternatif olarak veritabanı yazma yetkili bir Supabase Personal Access Token
ile aynı idempotent şema Management API üzerinden dağıtılabilir. Uygulamanın
`sb_secret_...` anahtarı bu proje seviyesi DDL işlemi için kullanılmaz:

```powershell
$env:SUPABASE_ACCESS_TOKEN = "Supabase-PAT"
.venv\Scripts\python scripts\deploy_supabase_schema.py --dry-run
.venv\Scripts\python scripts\deploy_supabase_schema.py
```

Yayınlanabilir Supabase anahtarı tarayıcı kodunda kullanılabilir. Ranked sonuç
hakkını sunucunun yazabilmesi için secret anahtarı yalnız `.env` veya yayın
ortamının gizli değişkenlerine ver; HTML'e veya tarayıcı JavaScript'ine ekleme.
Sunucu proje kökündeki `.env` dosyasını otomatik yükler ve bu dosya Git/Vercel
dışlama listelerindedir:

```powershell
Copy-Item .env.example .env
# .env içindeki SUPABASE_SECRET_KEY değerini sunucu anahtarıyla doldur.
.venv\Scripts\python -m uvicorn server:app --host 127.0.0.1 --port 8000
```

Vercel'in uygulama dosya sistemi salt okunurdur. Bu yüzden Vercel ortamında
SQLite varsayılan olarak başlatılmaz; oyun tahtası JSON dosyalarından, hesap ve
ELO verileri Supabase'den gelir. Gerekirse yalnız Vercel'in `/tmp` alanında
geçici snapshot deposu açmak için `HATTRIKO_ENABLE_VERCEL_SQLITE_STATE=1`
tanımlanabilir. Bu depo kalıcı değildir ve WAL modu Vercel'de kullanılmaz.

Vercel → Project Settings → Environment Variables altında Production için
`HATTRIKO_ENV=production`, `HATTRIKO_PUBLIC_URL=https://www.hattriko.com`,
`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` ve sunucuya özel
`SUPABASE_SECRET_KEY` tanımlanmalıdır. Değişiklikten sonra yeniden deploy et;
`https://www.hattriko.com/api/health` yanıtında `ranked_configured` ve
`ranked_schema_ready` alanlarının ikisi de `true` olmalıdır.

Sonra `http://127.0.0.1:8000/` adresini aç. Bir kare seçip futbolcu adının
herhangi bir parçasını yazınca veritabanından en fazla beş öneri görünür;
fareyle veya ok tuşları ve Enter ile seçim yapılabilir. Öneri satırlarında
yalnız futbolcu adı gösterilir. Üretilen her tahtada dokuz kesişimin tamamında
en az bir ortak oyuncu bulunması zorunludur.

Üstteki mod anahtarı üç oyun havuzu sunar:

- `Karma Ligler`: Altı ligin güncel 114 kulübünü birlikte kullanır.
- `Süper Lig`: TFF'nin 2026–27 fikstüründeki güncel 18 kulübü kullanır. Ana
  DuckDB'de bulunmayan Amed SK ve Çorum FK tarihsel sayfalardan tamamlanır.
- `Süper Lig Gurme`: Gönderilen veritabanındaki 43 Süper Lig kulübünü kullanır.
  Bu geniş tarihsel havuz yalnız Gurme moduna aittir.

Mod değişikliği skoru sıfırlar ve yeni bir geçerli tahta başlatır; `Yeni Maç`
ise seçili modu korur.

## Kullanıcı ve oyun modları

Sağ üstteki kullanıcı paneli misafirleri giriş/kayıt akışına, üyeleri profil ve
ELO ekranına götürür. Kayıt sırasında kullanıcı adı, e-posta ve iki şifre alanı
doğrulanır. Supabase e-posta onay bağlantısı açılmadan hesap etkinleşmez.
Kullanıcı hem kullanıcı adıyla hem e-postayla giriş yapabilir; oturum Supabase
istemcisi tarafından tarayıcıda kalıcı tutulur ve otomatik yenilenir.

İlk ziyarette çerez/oturum bildirimi gösterilir ve kabul tercihi tarayıcının
`localStorage` alanında saklanır. Kayıt formu 13 yaş üstü olma, Kullanıcı
Sözleşmesi ve Gizlilik/KVKK Politikası için zorunlu onay ister; kabul zamanı ve
metin sürümleri Supabase kullanıcı metadata'sına eklenir. Üyeler profil
ekranındaki kırmızı butonla hesaplarını kalıcı olarak silebilir. Bu işlem,
yalnız aktif oturumun `auth.uid()` değerini kullanan parametresiz
`delete_own_account()` RPC'si üzerinden auth kaydını siler; profil ve ranked
kayıtları yabancı anahtarlar aracılığıyla otomatik silinir. Bu özellik için
güncel `supabase_schema.sql` dosyasını SQL Editor'da yeniden çalıştır.

Yerel ve bot maçlarından önce `15 saniye`, `30 saniye`, `1 dakika` veya
`Sınırsız` seçilir. Online modlarda iki istemcinin aynı bitiş zamanını kullanması
için tur süresi sabit `15 saniye`dir:

- `Arkadaşınla Oyna`: tahmin edilemeyen oda kimliği, maskeli davet bağlantısı,
  Supabase Broadcast ile canlı hamle ve Presence ile ayrılma takibi
- `Aynı Ekranda Oyna`: yerel iki oyuncu
- `Bota Karşı Oyna`: kolay `%33,3`, orta `%50`, zor `%80` doğru cevap ihtimali
- `Rekabetçi`: yalnız doğrulanmış üyeler, private Realtime kanalı, sunucuda
  doğrulanan hamleler ve ELO öncelikli matchmaking. Sistem önce `±100 ELO`
  aralığındaki en yakın rakibi seçer; 10 saniye içinde bulamazsa beklemeyi
  uzatmamak için aynı oyun modundaki uygun oyuncular arasından rastgele eşleştirir.

Ranked tahtayı ve geçerli ortak futbolcuyu sunucu doğrular; istemci kendi maç
sonucunu veya puanını beyan edemez. Sunucunun saptadığı sonuç için Supabase'te
tek kullanımlık bir ELO hakkı oluşur; istemci yalnız kendi hesabına ait hakkı
bir kez talep edebilir. Galibiyette temel `+18…+24`, mağlubiyette temel
`-15…-20` ELO kullanılır. Rakipler arasındaki ELO farkı bu değişimi en fazla
`%10` etkiler: favori daha az kazanıp sürpriz mağlubiyette daha çok kaybeder;
zayıf taraf için bunun tersi geçerlidir. İşlem atomiktir ve puan sıfırın altına
inmez. Tarayıcı sonuç anında kapanırsa kullanılmamış claim bir sonraki girişte
`apply_pending_match_elos()` tarafından otomatik işlenir.

Ranked araması aynı hesap için tek sekmeyle sınırlıdır. Kısa bağlantı
kesintilerinde maç durumu 15 saniye boyunca yeniden bağlanabilir; etkin ranked
tahtaları ayrıca `ranked_match_snapshots` tablosunda SQLite'a yazıldığı için
sunucu yeniden başlasa da iki oyuncu aynı maç kimliğiyle devam edebilir. On
dakikadan eski yarım kalmış snapshot kayıtları başlangıçta temizlenir.

Üst menüdeki `Sıralama` ekranı ilk 50 oyuncunun ELO ve galibiyet/mağlubiyet
değerlerini gösterir. Profil ekranında toplam maç, galibiyet, mağlubiyet,
kazanma oranı ve son 10 ranked maç bulunur. Bu özellikler için güncel
`supabase_schema.sql` migrasyonunun uygulanmış olması gerekir.

Supabase projesinde e-posta onayı açık olmalıdır. Üretimde Site URL ve izinli
redirect adreslerini gerçek HTTPS alan adına çevir. Oda/matchmaking için uygulama
HTTPS/WSS destekli tek-worker sunucuya yayımlanmalıdır; yatay ölçeklemede bellekteki
oda/kuyruk katmanı Redis gibi ortak bir depoya taşınmalıdır.

Her online maç `room_<room_id>` Realtime konusuna bağlanır. Doğrulanmış hamleler
`{row, col, player, symbol}` alanları ve ortak tur bitiş zamanı ile `move` eventi
olarak yayınlanır. `turn_sync`, `board_sync`, `match_end` ve `player_left`
eventleri iki ekranı aynı durumda tutar. WebSocket akışı sinyalleme, Ranked sunucu
otoritesi ve Realtime kesintilerinde sıralı yedek kanal olarak korunur.

## Kod yapısı ve testler

- `index.html`: semantik sayfa ve dialog iskeleti
- `assets/styles.css`: responsive görünüm ve animasyonlar
- `assets/app.js`: oyun, auth ve gerçek zamanlı istemci mantığı
- `server.py`: HTTP, WebSocket, matchmaking, ELO ve kesinti kurtarma
- `tests/test_server.py`: ELO, matchmaking, snapshot, yeniden bağlantı ve HTTP testleri
- `tests/test_ui_smoke.py`: gerçek tarayıcıda mobil tahta ve bot akışı testi
- `scripts/smoke_ranked_live.py`: iki geçici Supabase hesabıyla canlı ranked/ELO testi

Geliştirme bağımlılıklarını kurup tüm testleri çalıştırmak için:

```powershell
uv pip install --python .venv\Scripts\python.exe -r requirements-dev.txt
.venv\Scripts\python -m pytest -q
```

Yerel sunucu çalışırken gerçek Supabase şeması, WebSocket eşleşmesi ve iki yönlü
ELO claim akışını test etmek için aşağıdaki komut kullanılabilir. Script yalnız
kendi oluşturduğu geçici hesapları işlem sonunda otomatik siler:

```powershell
.venv\Scripts\python scripts\smoke_ranked_live.py
```

Sunucu büyük JSON yanıtlarını gzip ile sıkıştırır; oyuncu/takım verisi doğrulamalı
tarayıcı önbelleği, logo ve görseller daha uzun statik önbellek kullanır. HTTP
yanıtlarında CSP, frame engelleme, MIME sniffing koruması, referrer ve izin
politikası bulunur. Eski yerel auth uçları ve WebSocket mesajları ayrıca hız
sınırlarıyla korunur.

## Görsel efektler

Arayüz çizgisiz koyu lacivert bir zemin, çok yavaş süzülen ambient mesh
gradyanları ve cam yüzeyli kartlarla hazırlanmıştır. A Oyuncusunun X sembolü
gönderilen kırmızı çapraz krampon PNG'sini, B Oyuncusunun O sembolü ise beyaz
penaltı/saha işareti PNG'sini kullanır. X görselindeki beyaz daire
gerçek alfa kanallı kesitte tamamen şeffaftır. Galibiyette üç kare üzerinden
parlamasız bir SVG çizgisi `stroke-dashoffset` animasyonuyla çizilir; ardından
klasik siyah-beyaz top beyaz-altın kayan yıldız kuyruğuyla ekranın dışından
merkeze gelir. Top yavaşladıkça kuyruk orantılı biçimde kısalıp tamamen söner;
ardından `GOOOOOOL!` harfleri G'den başlayarak 0,05 saniyelik aralıklarla büyür
ve kazanan oyuncu ile `Yeniden Oyna` kontrollü sonuç modalı açılır. Efekt yalnız
GPU dostu `transform`/`opacity` geçişleriyle çalışır; sonuç sırasında pahalı arka
plan blur ve mesh hareketleri durdurulur. İşletim sistemindeki
`prefers-reduced-motion` tercihi diğer arayüz geçişlerini azaltır; kullanıcı
tarafından özellikle istenen kısa GOL sekansı bu tercihten bağımsız oynatılır.

## Kapsam notu

Ana kaynak kulüp/maç verisi 2012–2025 sezonlarını kapsar ve transfer tablosu
her oyuncuda eşit tarihsel derinliğe sahip değildir. Tarihsel toplayıcı bu açığı
141 hedef kulübün tüm transfer sayfalarını okuyarak kapatır; ana oyuncu tablosunda
bulunmayan eski isimler de oyuna eklenir. Takım havuzu her lig için kaynakta
bulunan en yeni sezona göre otomatik seçilir: Premier League, La Liga ve Serie A
20'şer; Bundesliga, Ligue 1 ve Süper Lig 18'er kulüp olmak üzere toplam 114
güncel üst lig kulübü. Süper Lig'in anlık 18'lisi TFF'nin 2026–27 fikstürüne
göre ayrıca sabitlenir; Gurme modu kaynak veritabanındaki 43 kulübü korur.
