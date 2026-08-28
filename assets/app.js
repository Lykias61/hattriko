    "use strict";

    const SUPABASE_URL = "https://mklvyckqobnpimzvpjpe.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_49U0GRjfl-_YzuTTvm7PNw__5NkibIa";
    const supabase = window.__HATTRIKO_SUPABASE_CLIENT__ || window.supabase?.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY,
      {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}}
    );
    const LANGUAGE_STORAGE_KEY = "hattriko_language_v1";
    const SUPPORTED_LANGUAGES = ["tr", "en"];
    const I18N = {
      tr: {
        meta: {
          title: "Hattriko | Çevrimiçi Futbol XOX & Tic-Tac-Toe Oyunu",
          description: "Hattriko ile futbol bilgini taktikle birleştir! Kulüp ve lig eşleşmelerine göre doğru futbolcuları bil, 3'lü dizilimi tamamla, arkadaşlarınla veya rekabetçi modda Futbol Tic-Tac-Toe (XOX) oyna.",
          schemaDescription: "Hattriko; kulüp ve lig eşleşmelerine göre futbolcuları bulduğun, arkadaşlarınla veya rekabetçi modda oynadığın çevrimiçi futbol XOX ve Tic-Tac-Toe oyunudur.",
          localeTr: "tr_TR", localeEn: "en_US"
        },
        language: {choose: "Dil seç", tr: "Türkçe", en: "English"},
        sound: {mute: "Sesi kapat", unmute: "Sesi aç", volume: "Ses seviyesi"},
        brand: {tagline: "Futbol XOX · Footy Tic-Tac-Toe"},
        a11y: {
          gameMode: "Oyun modu", dailyHome: "Günün Maçı ana sayfasına git", activePlayer: "Aktif oyuncu", loginRegister: "Giriş Yap veya Kayıt Ol", logout: "Çıkış Yap",
          leaderboard: "ELO sıralaması", newMatch: "Yeni maç", board: "Futbol XOX oyun tahtası", playerSymbols: "Oyuncu sembolleri",
          helpOnline: "Yardım ve çevrimiçi oyuncu bilgisi", legalLinks: "Yasal bağlantılar", close: "Kapat", playerSuggestions: "Futbolcu önerileri",
          rankedStats: "Ranked istatistikleri", cookie: "Çerez bildirimi", maskedInvite: "Maskeli davet bağlantısı", showLink: "Bağlantıyı göster", matchMoves: "Maç hamleleri", shareButtons: "Maç özetini paylaş"
        },
        mode: {all: "Karma Ligler", super: "Süper Lig", gourmet: "Süper Lig Gurme", changed: "{mode} modu açıldı."},
        nav: {leaderboard: "Sıralama", newMatch: "Yeni Maç"},
        session: {local: "Aynı Ekranda", bot: "Bota Karşı", private: "Özel Oda", ranked: "Rekabetçi", daily: "Günün Maçı", localCode: "YEREL 2P", botCode: "BOT", privateCode: "ONLINE", rankedCode: "RANKED", dailyCode: "GÜNLÜK", started: "{mode} modu başladı."},
        account: {guest: "Misafir", player: "HatTriko Oyuncusu", guestPlayer: "Misafir oyuncu"},
        auth: {
          loginRegister: "Giriş Yap / Kayıt Ol", account: "HatTriko Hesabı", login: "Giriş Yap", register: "Kayıt Ol", verifyTitle: "E-postanı Doğrula", profile: "Kullanıcı Profili",
          identifier: "Kullanıcı adı veya e-posta", identifierPlaceholder: "Kullanıcı adı veya e-posta",
          password: "Şifre", passwordPlaceholder: "Şifren", username: "Kullanıcı Adı", email: "E-posta",
          passwordHint: "En az 8 karakter", passwordConfirm: "Şifre Tekrarı", consentPrefix: "13 yaşından büyük olduğumu, ",
          consentMiddle: "'ni ve ", consentSuffix: "'nı okuyup kabul ettiğimi onaylıyorum.", createAccount: "Hesabı Oluştur",
          verifyLead: "Doğrulama bağlantısını e-posta adresine gönderdik. Bağlantıya tıklayınca hesabın etkinleşecek.",
          resendVerification: "Doğrulama Bağlantısını Yeniden Gönder", backToLogin: "Giriş Ekranına Dön", logout: "Çıkış Yap",
          deleteAccount: "Hesabımı ve Tüm Verilerimi Sil", lead: "Rekabetçi moda katıl veya misafir olarak oynamaya devam et.", legalRequired: "Lütfen sözleşme ve KVKK metnini onaylayın.", passwordsMismatch: "Şifreler eşleşmiyor.", passwordMin: "Şifre en az 8 karakter olmalı.", usernameInvalid: "Kullanıcı adı 3-24 karakter olmalı; harf, sayı, nokta, tire ve alt çizgi kullanılabilir.", usernameTaken: "Bu kullanıcı adı zaten kullanılıyor.", usernameMissing: "Bu kullanıcı adına ait bir hesap bulunamadı.", loginMissing: "Bilgilerini eksiksiz gir.", welcome: "Hoş geldin, {name}.", accountCreated: "Hesabın oluşturuldu ve oturumun açıldı.", verificationSent: "Doğrulama bağlantısı gönderildi. Gelen kutunu ve spam klasörünü kontrol et.", emailRequired: "Önce e-posta adresini gir.", verificationResent: "Yeni doğrulama bağlantısı gönderildi.", accountDeleteConfirm: "Bunu yapmak istediğinize emin misiniz? Bu işlem geri alınamaz.", accountDeleting: "Hesap ve ilişkili veriler siliniyor…", accountDeleted: "Hesabın ve ilişkili verilerin kalıcı olarak silindi.", loggedOut: "Oturum kapatıldı. Misafir olarak devam edebilirsin.", eloApplied: "{count} bekleyen maç işlendi · {delta} ELO", eloUpdated: "{delta} ELO · Yeni puanın {elo}", profilesMissing: "Supabase profiles tablosu henüz kurulmamış. supabase_schema.sql dosyasını Supabase SQL Editor'da bir kez çalıştır.", deleteFunctionMissing: "Hesap silme fonksiyonu henüz kurulmamış. Güncel supabase_schema.sql dosyasını Supabase SQL Editor'da çalıştır.", invalidCredentials: "Kullanıcı adı/e-posta veya şifre hatalı.", emailNotConfirmed: "Önce e-postana gönderilen doğrulama bağlantısını açmalısın.", alreadyRegistered: "Bu e-posta adresiyle zaten bir hesap var.", rateLimit: "Çok fazla istek gönderildi. Lütfen kısa bir süre sonra tekrar dene."
        },
        lobby: {title: "Nasıl Oynamak İstersin?", lead: "Bir oyun türü seç; yerel ve bot modlarında süreyi sen belirlersin."},
        play: {
          dailyTitle: "Günün Maçı", dailyLead: "Herkes için aynı günlük 3×3 grid",
          privateTitle: "Arkadaşınla Oyna", privateLead: "Canlı özel oda · 15 saniye", localTitle: "Aynı Ekranda Oyna",
          localLead: "Bu cihazda yerel 2 oyuncu", botTitle: "Bota Karşı Oyna", botLead: "Kolay, orta veya zor bot",
          rankedTitle: "Rekabetçi Mod", rankedLead: "Üyelere özel · 15 saniye"
        },
        help: {
          title: "Nasıl Oynanır?", titleShort: "Nasıl Oynanır", step1: "Boş bir takım kesişimi seç.",
          step2: "İki kulüpte de oynamış futbolcuyu yaz.", step3: "Yanlış cevapta kare boş kalır ve sıra geçer."
        },
        player: {a: "A Oyuncusu", b: "B Oyuncusu", bot: "Bot", you: "Sen", opponent: "Rakip"},
        game: {
          loading: "Maç yükleniyor", dataLoading: "Oyuncu verisi okunuyor…", nextPlayer: "Sıradaki Oyuncu", and: "ve", intersectionShort: "kesişimi", moveSuffix: "hamlesi",
          selectIntersection: "Bir kesişim karesi seç", waitOpponent: "Rakibin hamlesi bekleniyor", findPlayer: "Ortak futbolcuyu bul",
          playerName: "Futbolcunun adı", goal: "GOOOOOOL!", offside: "OFSAYT", round: "Maç {round} · {mode}", modeBoard: "{mode} Futbol XOX oyun tahtası",
          newBoard: "Yeni geçerli tahta hazır.", correct: "{name} doğru cevap!", wrong: "{name} yanlış cevap verdi",
          notFound: "{value} bu kesişimde bulunamadı. Sıra geçti.", pass: "{name} pas geçti.", emptyAnswer: "Bir futbolcu adı yazmalısın.",
          submitted: "Cevabın sunucuya gönderildi.", invalid: "GEÇERSİZ", won: "{name} kazandı", gameOverDraw: "Oyun Bitti! Berabere",
          triple: "Üçlü seri tamamlandı.", boardFull: "Tahtada boş kare kalmadı.", winner: "{name} kazandı!", tripleShort: "Üçlü tamamlandı",
          draw: "Berabere", matchDraw: "Maç berabere bitti.", dataError: "Oyuncu verisi yüklenemedi: {error}", localHttp: "Oyunu yerel HTTP sunucusu üzerinden aç.", botPassed: "Bot pas geçti"
        },
        errors: {generic: "İşlem tamamlanamadı.", invalidPlayers: "JSON kök değeri bir dizi olmalı.", noPlayers: "Kullanılabilir oyuncu kaydı bulunamadı.", noBoard: "Bu veri içinde eksiksiz bir 3×3 takım kesişimi bulunamadı.", supabaseClient: "Supabase istemcisi yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.", eloLeaderboard: "ELO sıralaması yüklenemedi.", rankedStats: "Ranked istatistikleri yüklenemedi.", matchHistory: "Maç geçmişi yüklenemedi.", accountDelete: "Hesap silinemedi.", eloLogin: "ELO güncellemek için giriş yapmalısın.", eloMatchId: "ELO güncellemesi için geçerli maç kimliği bulunamadı.", eloUpdate: "ELO puanı güncellenemedi.", eloResult: "Supabase ELO sonucunu döndürmedi.", logout: "Oturum kapatılamadı.", sessionInfo: "Oturum bilgisi alınamadı.", usernameLookup: "Kullanıcı adı aranamadı.", signup: "Kayıt sırasında bir hata oluştu.", login: "Giriş başarısız.", profile: "Profil bilgisi yüklenemedi.", pendingElo: "Bekleyen ELO sonuçları alınamadı.", realtimeMessage: "Sunucudan geçersiz gerçek zamanlı mesaj geldi.", realtimeConnect: "Gerçek zamanlı sunucuya bağlanılamadı.", realtimeSend: "Canlı oyun mesajı gönderilemedi; bağlantı kontrol ediliyor.", realtimeRoom: "Geçerli bir Realtime oda kimliği bulunamadı.", realtimeRoomConnect: "Supabase Realtime odasına bağlanılamadı.", realtimeClosed: "Supabase Realtime bağlantısı kesildi.", online: "Online işlem başarısız."},
        result: {gameOver: "Oyun Bitti!", ready: "Tahta yeni bir maç için hazır."},
        share: {
          heading: "Hattriko - Futbol XOX ⚽", title: "Maç Özetini Paylaş", score: "Skor: {result}", won: "Kazandım!", draw: "Berabere", lost: "Kaybettim",
          localWinner: "{name} kazandı!", copy: "Özeti Kopyala", copied: "Panoya Kopyalandı!", whatsapp: "WhatsApp",
          x: "X'te Paylaş", telegram: "Telegram", challenge: "Arkadaşına Meydan Oku", challengeCopied: "Oda bağlantısı kopyalandı.",
          cta: "Sen de futbol bilgine güveniyorsan gel:", challengeMessage: "Benimle Futbol XOX oyna! Odaya katıl: {url}"
        },
        daily: {
          nextMatch: "Sonraki maç:", completedBadge: "Bugün tamamlandı", modeLocked: "Günün Maçı'nda lig modu herkes için sabittir.",
          round: "Günün Maçı #{day}", turnTitle: "Günün Maçı", progress: "Tüm doğru futbolcuları bul.", wrongLabel: "Yanlış giriş",
          missed: "Yanlış cevap. Bu kareyi tekrar deneyebilirsin.", finished: "Günün Maçı tamamlandı! {wrong} yanlış giriş yaptın.",
          resultTitle: "Günün Maçı Tamamlandı", resultCopy: "Bugün {wrong} yanlış girişle tüm grid'i tamamladın. Yeni Günün Maçı gece 00.00'da açılır.",
          shareTitle: "Günün Maçı Skorunu Paylaş", shareButton: "Skoru Paylaş", shareHeading: "Hattriko Günün Maçı #{day}",
          shareScore: "⚽ {score}/9 doğru · {wrong} yanlış", shareCta: "Sen de dene:", copied: "Kopyalandı!", shared: "Paylaşım ekranı açıldı.",
          alreadyCompleted: "Bugünkü Günün Maçı tamamlandı; sonucunu yeniden görüntülüyorsun.", unavailable: "Günün Maçı hazırlanıyor, birkaç saniye sonra tekrar dene.", noReplay: "Günün Maçı günde bir kez oynanabilir."
        },
        concede: {kicker: "Maç Yönetimi", title: "Maçtan Çekil", action: "Maçtan Çekil", lead: "Bu işlem maçı rakibinin lehine sonlandırır ve geri alınamaz.", confirm: "Maçtan Çekil", selfReason: "Maçtan çekildin.", opponentReason: "Rakip maçtan çekildi.", unavailable: "Bu maçta şu anda çekilme işlemi kullanılamaz."},
        pwa: {install: "Uygulama Olarak Yükle", installed: "Hattriko telefona veya bilgisayara yüklendi."},
        actions: {
          cancel: "Vazgeç", confirmAnswer: "Cevabı Onayla", playAgain: "Yeniden Oyna", mainMenu: "Ana Menüye Dön", done: "Tamam",
          startMatch: "Maçı Başlat", copy: "Kopyala", reject: "Reddet", accept: "Kabul Et", acceptNewBoard: "Onayla ve Yeni Tahta Aç",
          cancelSearch: "Aramayı İptal Et", details: "Ayrıntılar", acceptNewMatch: "Yeni Maçı Onayla"
        },
        stats: {matches: "Maç", wins: "Galibiyet", losses: "Mağlubiyet", winRate: "Kazanma", recentMatches: "Son Ranked Maçlar", noMatches: "Henüz ranked maç yok."},
        ranked: {
          titleShort: "Rekabetçi", leaderboard: "ELO Sıralaması", leaderboardLead: "En yüksek ELO puanına sahip oyuncular.", noNewMatch: "Rekabetçi maçta yeni maç seçeneği yok; ana menüye dönerek yeni bir lig seçebilirsin.",
          player: "Oyuncu", winsLosses: "G / M", loading: "Sıralama yükleniyor…", searching: "Rakip Aranıyor", modeLocked: "Rekabetçi eşleşmede oyun modu sabittir.",
          searchLead: "Önce ±100 ELO aralığında bir oyuncu aranır; 10 saniye sonra arama genişler. Rekabetçi maçlarda tur süresi 15 saniyedir."
        },
        legal: {terms: "Kullanıcı Sözleşmesi", privacy: "KVKK / Gizlilik Politikası", privacyShort: "Gizlilik & KVKK", copyright: "Telif / İletişim", document: "Yasal Metin", privacyKicker: "Gizlilik", rights: "Hak Sahipleri"},
        matchSettings: {titleShort: "Maç Ayarları", durationTitle: "Süre Seçimi", durationLead: "Her tur için kullanacağın süreyi seç.", durationLeadForMode: "{mode} modu için tur süresini seç."},
        duration: {0: "Sınırsız", 15: "15 Saniye", 30: "30 Saniye", 60: "1 Dakika", "15Short": "15 sn", "30Short": "30 sn", "60Short": "1 dk"},
        difficulty: {title: "Bot Zorluğu", easy: "Kolay", medium: "Orta", hard: "Zor", easyHint: "%33,3 doğru", mediumHint: "%50 doğru", hardHint: "%80 doğru"},
        privateRoom: {titleShort: "Özel Oda", inviteTitle: "Arkadaşını Davet Et", lead: "Bağlantı güvenlik için ilk açılışta gizlenir.", modeChangeTitle: "Mod Değişikliği İsteği", modeChangeLead: "Rakibin oyun modunu değiştirmek istiyor."},
        cookie: {message: "Bu site, oturum yönetimi ve oyun deneyimini geliştirmek için çerezleri (cookies) kullanır."},
        online: {playersOnline: "Oyuncu Çevrimiçi", activeMatches: "Aktif Maçlar", waiting: "Bekleyenler", ariaLabel: "{players} oyuncu çevrimiçi. Aktif maçlar: {activeMatches}. Bekleyenler: {waiting}."},
        footer: {
          notice: "Bu sitede kullanılan kulüp logoları ve futbolcu adları ilgili hak sahiplerine ve kulüplere aittir. HatTriko, kulüpler veya futbolcular tarafından desteklendiği ya da onaylandığı iddiasında bulunmayan, eğlence ve eğitim odaklı bağımsız bir hayran projesidir.",
          contact: "© 2026 HatTriko · İletişim:"
        },
        room: {creating: "Güvenli davet bağlantısı oluşturuluyor…", connecting: "Özel odaya bağlanılıyor…", ready: "Oda {code} hazır. Arkadaşının bağlantıyı açması bekleniyor.", joined: "{name} odaya katıldı. Maç hazır!", friendJoined: "Arkadaşın odaya katıldı.", inviteCopied: "Davet bağlantısı panoya kopyalandı.", waitingOwner: "Yeni tahtayı oda sahibi başlatabilir.", waitingTitle: "Rakip bekleniyor", waitingPlayer: "Arkadaşının odaya katılması bekleniyor.", menuReturned: "Ana menüye döndün; yeni oyun türünü seçebilirsin.", linkHide: "Bağlantıyı gizle", linkShow: "Bağlantıyı göster", disconnected: "Bağlantı kesildi"},
        modeChange: {waiting: "Önceki mod değişikliği isteğine yanıt bekleniyor.", sendFailed: "Mod değişikliği isteği gönderilemedi; bağlantını kontrol et.", approval: "{mode} için rakibinin onayı bekleniyor.", incoming: "Rakibin {mode} moduna geçmek istiyor. Yeni bir tahta açılacak; onaylıyor musun?", rejected: "{mode} isteği rakibin tarafından reddedildi.", accepted: "{mode} isteği onaylandı.", reject: "Mod değişikliği isteğini reddettin.", confirmed: "{mode} modu onaylandı."},
        newMatch: {kicker: "Yeni Maç İsteği", title: "Yeni maç başlatılsın mı?", incoming: "{name} yeni maç başlatmak istiyor. İsteği {seconds} saniye içinde onayla.", sent: "Yeni maç isteği gönderildi. Rakibinin onayı için {seconds} saniye bekleniyor.", pending: "Rakibinin yeni maç isteğine yanıt veriliyor.", rejected: "Yeni maç isteği reddedildi.", expired: "Yeni maç isteği 6 saniye içinde onaylanmadı.", cooldown: "Yeni maç isteği göndermek için {seconds} saniye beklemelisin.", accepted: "Yeni maç onaylandı. Yeni tahta hazırlanıyor.", sendFailed: "Yeni maç isteği gönderilemedi; bağlantını kontrol et.", unavailable: "Yeni maç isteği için aktif bir rakip bulunamadı."},
        network: {reconnecting: "Bağlantı yenileniyor… ({attempt})", invalidMessage: "Sunucudan geçersiz gerçek zamanlı mesaj geldi.", disconnected: "Bağlantı kesildi", sendFailed: "Canlı oyun mesajı gönderilemedi; bağlantı kontrol ediliyor.", forfeitWin: "{reason}. Maçı hükmen kazandın.", forfeitLoss: "{reason}. Maçı hükmen kaybettin.", forfeitTitle: "{name} hükmen kazandı", rankedCancelled: "Ranked maç iptal edildi", rankedCancelledHint: "Ana Menüye dönerek yeni bir ranked maçı seçebilirsin", pageLeft: "Rakip sayfadan ayrıldı", websocketFallback: " WebSocket yedek bağlantısı etkin.", websocketUsingFallback: " WebSocket yedek bağlantısı kullanılıyor."},
        rankedFlow: {authLead: "Rekabetçi moda katılmak için giriş yap veya doğrulanmış bir hesap oluştur.", queue: "{mode} kuyruğunda {elo} ELO seviyene yakın bir rakip aranıyor. Tur süresi sabit 15 saniye.", resumed: "{name} ile maç bağlantısı yenilendi.", matched: "{name} ile eşleştin.", draw: "Rekabetçi maç berabere bitti; ELO değişmedi.", onlineComplete: "Online maç hükmen tamamlandı", opponentTimeout: "Rakibin süresi doldu", opponentPassed: "Rakip pas geçti", timeout: "Süre doldu", invalidAnswer: "Cevap geçersiz"},
        leaderboard: {empty: "Henüz sıralanacak oyuncu yok.", unavailable: "Sıralama şu anda kullanılamıyor."},
        history: {win: "GALİP", loss: "MAĞLUP", opponent: "Rakip"}
      },
      en: {
        meta: {
          title: "Hattriko | Online Football XOX & Tic-Tac-Toe Game",
          description: "Combine your football knowledge with tactics in Hattriko! Find the right players from club and league matchups, complete the three-in-a-row and play Football Tic-Tac-Toe (XOX) with friends or in competitive mode.",
          schemaDescription: "Hattriko is an online football XOX and Tic-Tac-Toe game where you find players from club and league matchups and play with friends or in competitive mode.",
          localeTr: "tr_TR", localeEn: "en_US"
        },
        language: {choose: "Choose language", tr: "Türkçe", en: "English"},
        sound: {mute: "Mute sound", unmute: "Unmute sound", volume: "Volume"},
        brand: {tagline: "Football XOX · Footy Tic-Tac-Toe"},
        a11y: {
          gameMode: "Game mode", dailyHome: "Go to the Daily Match home", activePlayer: "Active player", loginRegister: "Log in or sign up", logout: "Log out",
          leaderboard: "ELO leaderboard", newMatch: "New match", board: "Football XOX game board", playerSymbols: "Player symbols",
          helpOnline: "Help and online player information", legalLinks: "Legal links", close: "Close", playerSuggestions: "Player suggestions",
          rankedStats: "Ranked statistics", cookie: "Cookie notice", maskedInvite: "Masked invite link", showLink: "Show link", matchMoves: "Match moves", shareButtons: "Share match summary"
        },
        mode: {all: "Mixed Leagues", super: "Süper Lig", gourmet: "Süper Lig Gourmet", changed: "{mode} mode is now active."},
        nav: {leaderboard: "Leaderboard", newMatch: "New Match"},
        session: {local: "One Screen", bot: "Against Bot", private: "Private Room", ranked: "Competitive", daily: "Daily Match", localCode: "LOCAL 2P", botCode: "BOT", privateCode: "ONLINE", rankedCode: "RANKED", dailyCode: "DAILY", started: "{mode} mode started."},
        account: {guest: "Guest", player: "HatTriko Player", guestPlayer: "Guest player"},
        auth: {
          loginRegister: "Log in / Sign up", account: "HatTriko Account", login: "Log in", register: "Sign up", verifyTitle: "Verify Your Email", profile: "User Profile",
          identifier: "Username or email", identifierPlaceholder: "Username or email", password: "Password", passwordPlaceholder: "Your password",
          username: "Username", email: "Email", passwordHint: "At least 8 characters", passwordConfirm: "Repeat Password",
          consentPrefix: "I confirm that I am over 13, have read and accept the ", consentMiddle: " and ", consentSuffix: ".",
          createAccount: "Create Account", verifyLead: "We sent a verification link to your email. Click the link to activate your account.",
          resendVerification: "Resend Verification Link", backToLogin: "Back to Login", logout: "Log out", deleteAccount: "Delete My Account and All Data",
          lead: "Join competitive mode or continue playing as a guest.", legalRequired: "Please accept the User Agreement and Privacy/KVKK Policy.", passwordsMismatch: "Passwords do not match.", passwordMin: "Password must be at least 8 characters.", usernameInvalid: "Username must be 3–24 characters and may contain letters, numbers, periods, hyphens and underscores.", usernameTaken: "This username is already in use.", usernameMissing: "No account was found for this username.", loginMissing: "Please enter all your details.", welcome: "Welcome, {name}.", accountCreated: "Your account was created and you are signed in.", verificationSent: "Verification link sent. Check your inbox and spam folder.", emailRequired: "Enter your email address first.", verificationResent: "A new verification link was sent.", accountDeleteConfirm: "Are you sure? This action cannot be undone.", accountDeleting: "Deleting the account and related data…", accountDeleted: "Your account and related data were permanently deleted.", loggedOut: "You are signed out. You can continue as a guest.", eloApplied: "{count} pending matches processed · {delta} ELO", eloUpdated: "{delta} ELO · New rating {elo}", profilesMissing: "The Supabase profiles table is not set up yet. Run supabase_schema.sql once in the Supabase SQL Editor.", deleteFunctionMissing: "The account-delete function is not set up yet. Run the current supabase_schema.sql in the Supabase SQL Editor.", invalidCredentials: "The username/email or password is incorrect.", emailNotConfirmed: "Open the verification link sent to your email first.", alreadyRegistered: "An account already exists with this email address.", rateLimit: "Too many requests. Please try again shortly."
        },
        lobby: {title: "How Do You Want to Play?", lead: "Choose a game type; set the duration for local and bot modes."},
        play: {
          dailyTitle: "Daily Match", dailyLead: "The same daily 3×3 grid for everyone",
          privateTitle: "Play with a Friend", privateLead: "Live private room · 15 seconds", localTitle: "Play on One Screen",
          localLead: "Local two-player game on this device", botTitle: "Play Against Bot", botLead: "Easy, medium or hard bot",
          rankedTitle: "Competitive Mode", rankedLead: "Members only · 15 seconds"
        },
        help: {title: "How to Play?", titleShort: "How to Play", step1: "Choose an empty team intersection.", step2: "Enter a player who played for both clubs.", step3: "A wrong answer leaves the square empty and passes the turn."},
        player: {a: "Player A", b: "Player B", bot: "Bot", you: "You", opponent: "Opponent"},
        game: {
          loading: "Loading match", dataLoading: "Loading player data…", nextPlayer: "Next Player", and: "and", intersectionShort: "intersection", moveSuffix: "move",
          selectIntersection: "Choose an intersection square", waitOpponent: "Waiting for the opponent's move", findPlayer: "Find the shared player", playerName: "Player name", goal: "GOOOOOOL!", offside: "OFFSIDE",
          round: "Match {round} · {mode}", modeBoard: "{mode} Football XOX game board", newBoard: "A new valid board is ready.", correct: "{name} is correct!",
          wrong: "{name} gave a wrong answer", notFound: "{value} was not found in this intersection. Turn passed.", pass: "{name} passed.", emptyAnswer: "Enter a player name.",
          submitted: "Your answer was sent to the server.", invalid: "INVALID", won: "{name} won", gameOverDraw: "Game Over! Draw",
          triple: "Three in a row completed.", boardFull: "There are no empty squares left.", winner: "{name} won!", tripleShort: "Three in a row completed",
          draw: "Draw", matchDraw: "The match ended in a draw.", dataError: "Player data could not be loaded: {error}", localHttp: "Open the game through a local HTTP server.", botPassed: "The bot passed"
        },
        errors: {generic: "The operation could not be completed.", invalidPlayers: "The JSON root must be an array.", noPlayers: "No usable player records were found.", noBoard: "No complete 3×3 team intersection could be found in this data.", supabaseClient: "The Supabase client could not be loaded. Check your internet connection and refresh the page.", eloLeaderboard: "The ELO leaderboard could not be loaded.", rankedStats: "Ranked statistics could not be loaded.", matchHistory: "Match history could not be loaded.", accountDelete: "The account could not be deleted.", eloLogin: "Sign in to update ELO.", eloMatchId: "No valid match ID was found for the ELO update.", eloUpdate: "The ELO rating could not be updated.", eloResult: "Supabase returned no ELO result.", logout: "Could not sign out.", sessionInfo: "Could not retrieve session information.", usernameLookup: "Could not find the username.", signup: "Sign-up failed.", login: "Sign-in failed.", profile: "Could not load profile information.", pendingElo: "Could not retrieve pending ELO results.", realtimeMessage: "The server sent an invalid realtime message.", realtimeConnect: "Could not connect to the realtime server.", realtimeSend: "The live game message could not be sent; checking the connection.", realtimeRoom: "No valid Realtime room ID was found.", realtimeRoomConnect: "Could not connect to the Supabase Realtime room.", realtimeClosed: "The Supabase Realtime connection was closed.", online: "The online operation failed."},
        result: {gameOver: "Game Over!", ready: "The board is ready for a new match."},
        share: {
          heading: "Hattriko - Football XOX ⚽", title: "Share Match Summary", score: "Score: {result}", won: "I won!", draw: "Draw", lost: "I lost",
          localWinner: "{name} won!", copy: "Copy Summary", copied: "Copied to Clipboard!", whatsapp: "WhatsApp",
          x: "Share on X", telegram: "Telegram", challenge: "Challenge a Friend", challengeCopied: "Room link copied.",
          cta: "Trust your football knowledge and join:", challengeMessage: "Play Football XOX with me! Join the room: {url}"
        },
        daily: {
          nextMatch: "Next match:", completedBadge: "Completed today", modeLocked: "The league mode is fixed for everyone in the Daily Grid.",
          round: "Daily Grid #{day}", turnTitle: "Today's Grid", progress: "Find every correct player.", wrongLabel: "Wrong entries",
          missed: "Wrong answer. You can try this square again.", finished: "Daily grid complete! You made {wrong} wrong entries.",
          resultTitle: "Daily Match Complete", resultCopy: "You completed today's grid with {wrong} wrong entries. A new Daily Grid unlocks at midnight.",
          shareTitle: "Share Your Daily Score", shareButton: "Share Score", shareHeading: "Hattriko Daily Grid #{day}",
          shareScore: "⚽ {score}/9 correct · {wrong} wrong", shareCta: "Try it yourself:", copied: "Copied!", shared: "Share sheet opened.",
          alreadyCompleted: "Today's Daily Grid is complete; here is your result again.", unavailable: "The Daily Grid is still loading. Try again in a few seconds.", noReplay: "The Daily Grid can be played once per day."
        },
        concede: {kicker: "Match Management", title: "Concede Match", action: "Concede Match", lead: "This ends the match in your opponent's favor and cannot be undone.", confirm: "Concede Match", selfReason: "You conceded the match.", opponentReason: "Your opponent conceded the match.", unavailable: "Conceding is not available for this match right now."},
        pwa: {install: "Install as App", installed: "Hattriko was installed on your phone or computer."},
        actions: {cancel: "Cancel", confirmAnswer: "Confirm Answer", playAgain: "Play Again", mainMenu: "Back to Main Menu", done: "Done", startMatch: "Start Match", copy: "Copy", reject: "Reject", accept: "Accept", acceptNewBoard: "Accept and Open New Board", cancelSearch: "Cancel Search", details: "Details", acceptNewMatch: "Approve New Match"},
        stats: {matches: "Matches", wins: "Wins", losses: "Losses", winRate: "Win rate", recentMatches: "Recent Ranked Matches", noMatches: "No ranked matches yet."},
        ranked: {titleShort: "Competitive", leaderboard: "ELO Leaderboard", leaderboardLead: "Players with the highest ELO ratings.", noNewMatch: "New matches are unavailable in competitive mode; return to the main menu to choose another league.", player: "Player", winsLosses: "W / L", loading: "Loading leaderboard…", searching: "Finding an Opponent", modeLocked: "The game mode is locked during competitive matchmaking.", searchLead: "We first search within ±100 ELO; the range widens after 10 seconds. Competitive turns last 15 seconds."},
        legal: {terms: "User Agreement", privacy: "Privacy Policy / KVKK", privacyShort: "Privacy & KVKK", copyright: "Copyright / Contact", document: "Legal Text", privacyKicker: "Privacy", rights: "Rights Holders"},
        matchSettings: {titleShort: "Match Settings", durationTitle: "Choose Duration", durationLead: "Choose the time you want for each turn.", durationLeadForMode: "Choose the turn duration for {mode}."},
        duration: {0: "Unlimited", 15: "15 Seconds", 30: "30 Seconds", 60: "1 Minute", "15Short": "15 sec", "30Short": "30 sec", "60Short": "1 min"},
        difficulty: {title: "Bot Difficulty", easy: "Easy", medium: "Medium", hard: "Hard", easyHint: "%33.3 correct", mediumHint: "%50 correct", hardHint: "%80 correct"},
        privateRoom: {titleShort: "Private Room", inviteTitle: "Invite Your Friend", lead: "The link is hidden on first open for security.", modeChangeTitle: "Mode Change Request", modeChangeLead: "Your opponent wants to change the game mode."},
        cookie: {message: "This site uses cookies to manage sessions and improve the game experience."},
        online: {playersOnline: "Players Online", activeMatches: "Active Matches", waiting: "Waiting", ariaLabel: "{players} players online. Active matches: {activeMatches}. Waiting: {waiting}."},
        footer: {notice: "Club logos and player names used on this site belong to their respective rights holders. HatTriko is an independent fan project for entertainment and education and does not claim endorsement by clubs or players.", contact: "© 2026 HatTriko · Contact:"},
        room: {creating: "Creating a secure invite link…", connecting: "Connecting to the private room…", ready: "Room {code} is ready. Waiting for your friend to open the link.", joined: "{name} joined the room. The match is ready!", friendJoined: "Your friend joined the room.", inviteCopied: "Invite link copied to clipboard.", waitingOwner: "Only the room host can start a new board.", waitingTitle: "Waiting for opponent", waitingPlayer: "Waiting for your friend to join the room.", menuReturned: "You are back at the main menu; choose a new game type.", linkHide: "Hide link", linkShow: "Show link", disconnected: "Connection lost"},
        modeChange: {waiting: "Waiting for a response to the previous mode-change request.", sendFailed: "The mode-change request could not be sent; check your connection.", approval: "Waiting for your opponent to approve {mode}.", incoming: "Your opponent wants to switch to {mode}. A new board will open; approve?", rejected: "Your opponent rejected the {mode} request.", accepted: "The {mode} request was approved.", reject: "You rejected the mode-change request.", confirmed: "{mode} mode approved."},
        newMatch: {kicker: "New Match Request", title: "Start a new match?", incoming: "{name} wants to start a new match. Approve within {seconds} seconds.", sent: "New-match request sent. Waiting up to {seconds} seconds for your opponent.", pending: "Responding to your opponent's new-match request.", rejected: "The new-match request was rejected.", expired: "The new-match request was not approved within 6 seconds.", cooldown: "Wait {seconds} seconds before sending another new-match request.", accepted: "New match approved. Preparing a new board.", sendFailed: "The new-match request could not be sent; check your connection.", unavailable: "There is no active opponent to request a new match from."},
        network: {reconnecting: "Reconnecting… ({attempt})", invalidMessage: "The server sent an invalid realtime message.", disconnected: "Connection lost", sendFailed: "The live game message could not be sent; checking the connection.", forfeitWin: "{reason}. You win by forfeit.", forfeitLoss: "{reason}. You lose by forfeit.", forfeitTitle: "{name} wins by forfeit", rankedCancelled: "Ranked match cancelled", rankedCancelledHint: "Return to the main menu to choose a new ranked match", pageLeft: "Your opponent left the page", websocketFallback: " WebSocket fallback is active.", websocketUsingFallback: " Using the WebSocket fallback."},
        rankedFlow: {authLead: "Sign in or create a verified account to join competitive mode.", queue: "Looking for an opponent near your {elo} ELO in the {mode} queue. Turns are fixed at 15 seconds.", resumed: "Match connection restored with {name}.", matched: "You matched with {name}.", draw: "The competitive match ended in a draw; ELO did not change.", onlineComplete: "Online match completed by forfeit", opponentTimeout: "Opponent timed out", opponentPassed: "Opponent passed", timeout: "Time expired", invalidAnswer: "Invalid answer"},
        leaderboard: {empty: "There are no players to rank yet.", unavailable: "The leaderboard is currently unavailable."},
        history: {win: "WIN", loss: "LOSS", opponent: "Opponent"}
      }
    };
    const LEGAL_I18N = {
      tr: {
        terms: {
          version: "Sürüm: 25.08.2026 · Son güncelleme: 25 Ağustos 2026", h1: "1. Kapsam ve kabul", p1: "Bu sözleşme, HatTriko futbol bilgi oyununun kullanımıyla ilgili temel kuralları düzenler. Hesap oluşturmak için 13 yaşından büyük olmanız ve bu sözleşmeyle Gizlilik &amp; KVKK metnini kabul etmeniz gerekir. Misafir kullanımında da oyunun adil kullanım ve fikrî hak kuralları geçerlidir.", h2: "2. Hesap ve güvenlik", p2: "Kullanıcı, verdiği bilgilerin doğru olmasından ve hesabının güvenliğinden sorumludur. Başkasının hesabını kullanmak, otomatik isteklerle sistemi zorlamak, hile yapmak, hizmeti bozmak veya hukuka aykırı içerik göndermek yasaktır. Şüpheli ya da kötüye kullanılan hesaplar sınırlandırılabilir.", h3: "3. Oyun ve puanlama", p3: "Oyun sonuçları, ELO puanı, oda bağlantıları ve çevrimiçi hamleler teknik gerekliliklere göre işlenebilir. Kesinti, veri hatası veya kötüye kullanım şüphesinde maç ve puan sonuçları düzeltilebilir ya da iptal edilebilir. Hizmetin kesintisiz ve hatasız çalışacağı garanti edilmez.", h4: "4. Fikrî mülkiyet ve üçüncü taraf hakları", p4: "HatTriko bağımsız ve resmî olmayan bir hayran projesidir. Kulüp adları, armaları, futbolcu adları ve diğer ayırt edici unsurlar ilgili hak sahiplerine aittir; bunların kullanılması bir sponsorluk, ortaklık veya onay ilişkisi anlamına gelmez. HatTriko'ya ait özgün arayüz ve yazılım izinsiz şekilde kopyalanamaz.", h5: "5. Sorumluluğun sınırı", p5: "Oyuncu ve kulüp bilgileri bilgilendirme ve eğlence amacıyla sunulur; eksiksizlik veya güncellik garantisi verilmez. Emredici mevzuattan doğan sorumluluklar saklı kalmak üzere, hizmetin kullanımından kaynaklanan dolaylı zararlardan sorumluluk kabul edilmez.", h6: "6. Değişiklikler ve iletişim", p6: "Metin önemli ölçüde değişirse kayıtlı kullanıcılara uygun bir yöntemle bilgi verilir ve gerektiğinde yeniden onay alınır. Sorularınız ve hesap talepleriniz için <a href=\"mailto:ecansiz6155@gmail.com\">ecansiz6155@gmail.com</a> adresine ulaşabilirsiniz."
        },
        privacy: {
          version: "Sürüm: 25.08.2026 · Son güncelleme: 25 Ağustos 2026", h1: "1. Veri sorumlusu ve iletişim", p1: "HatTriko kapsamında işlenen kişisel veriler bakımından veri sorumlusu HatTriko proje yöneticisidir. Gizlilik, hesap silme ve kişisel veri başvuruları için <a href=\"mailto:ecansiz6155@gmail.com\">ecansiz6155@gmail.com</a> adresi kullanılabilir.", h2: "2. İşlenen veriler", li1: "Hesap bilgileri: kullanıcı adı, e-posta adresi, kullanıcı kimliği ve hesap oluşturma zamanı.", li2: "Oyun bilgileri: ELO puanı, maç sonucu ve çevrimiçi oyun sırasında gerekli oda/hamle verileri.", li3: "Teknik bilgiler: oturumun güvenli biçimde sürdürülmesi için gereken sınırlı tarayıcı ve oturum verileri.", p2: "Şifreler uygulama veri tabanında açık metin olarak tutulmaz; kimlik doğrulama Supabase Auth altyapısı üzerinden gerçekleştirilir.", h3: "3. Amaç ve hukuki sebep", p3: "Veriler; hesap oluşturmak, giriş işlemini yürütmek, oyun skorlarını ve ELO puanını kaydetmek, çevrimiçi maçları çalıştırmak, güvenliği sağlamak ve destek taleplerini yanıtlamak amacıyla işlenir. İşleme; sözleşmenin kurulması veya ifası, hukuki yükümlülükler ve hizmet güvenliğine ilişkin meşru menfaat sebeplerine dayanır.", h4: "4. Aktarım ve hizmet sağlayıcılar", p4: "Kişisel veriler satılmaz ve reklam amacıyla üçüncü kişilere verilmez. Hesap, veri tabanı ve canlı oyun özelliklerinin işletilmesi için Supabase teknik hizmet sağlayıcı olarak verileri işleyebilir. Kanunen yetkili kurumlara yapılması zorunlu aktarımlar saklıdır. Sunucu bölgesi yurt dışındaysa aktarım, yürürlükteki KVKK kuralları ve gerekli güvenceler çerçevesinde gerçekleştirilmelidir.", h5: "5. Saklama ve silme", p5: "Hesap verileri, hesap aktif olduğu ve hizmet için gerekli bulunduğu sürece; zorunlu kayıtlar ise ilgili yasal süre boyunca saklanır. Profil ekranındaki “Hesabımı ve Tüm Verilerimi Sil” seçeneğini kullanarak veya iletişim adresine e-posta göndererek silme talebinde bulunabilirsiniz. Yasal zorunluluk bulunan kayıtlar zorunlu sürenin sonunda silinir veya anonimleştirilir.", h6: "6. Çerezler ve yerel depolama", p6: "Oturumu açık tutmak, güvenli giriş sağlamak ve oyun tercihlerini hatırlamak için zorunlu tarayıcı depolama teknolojileri kullanılabilir. Reklam veya davranışsal profilleme amacıyla çerez kullanılmaz.", h7: "7. KVKK kapsamındaki haklarınız", p7: "6698 sayılı Kanun'un 11. maddesi kapsamında verilerinizin işlenip işlenmediğini öğrenme, bilgi isteme, amacına uygun kullanılıp kullanılmadığını öğrenme, aktarılan tarafları bilme, düzeltme, silme/yok etme, bu işlemlerin aktarılan taraflara bildirilmesini isteme, otomatik analiz sonucuna itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. Başvurularınızı yukarıdaki e-posta adresine iletebilirsiniz."
        },
        copyright: {
          h1: "Bağımsız hayran projesi bildirimi", p1: "Bu sitede kullanılan kulüp logoları ve futbolcu adları ilgili hak sahiplerine ve kulüplere aittir. HatTriko; kulüpler, ligler, federasyonlar veya futbolcularla resmî bir bağlantı ya da sponsorluk ilişkisi bulunduğu iddiasında değildir. Proje eğlence ve eğitim odaklı bağımsız bir hayran projesidir.", h2: "Hak sahibi başvuruları", p2: "Hak sahibiyseniz ve size ait bir içerik veya işaretin kullanımına ilişkin düzeltme, kaynak gösterme ya da kaldırma talebiniz varsa; hak sahipliğini ve ilgili içeriği belirten bilgilerle <a href=\"mailto:ecansiz6155@gmail.com\">ecansiz6155@gmail.com</a> adresinden iletişime geçebilirsiniz. Başvurular makul süre içinde incelenecektir.", p3: "Bu bildirim, üçüncü taraf içerikleri için lisans veya izin bulunduğu anlamına gelmez ve hak sahiplerinin yasal haklarını sınırlandırmaz."
        }
      },
      en: {
        terms: {
          version: "Version: 25.08.2026 · Last updated: 25 August 2026", h1: "1. Scope and acceptance", p1: "This agreement sets out the basic rules for using the HatTriko football trivia game. You must be over 13 to create an account and accept this agreement and the Privacy/KVKK Policy. Fair-use and intellectual-property rules also apply to guest use.", h2: "2. Accounts and security", p2: "Users are responsible for the accuracy of the information they provide and for keeping their account secure. Using another person's account, overwhelming the service with automated requests, cheating, disrupting the service or sending unlawful content is prohibited. Suspicious or misused accounts may be restricted.", h3: "3. Games and ratings", p3: "Game results, ELO ratings, room links and online moves may be processed as technically necessary. Match or rating results may be corrected or cancelled in case of an outage, data error or suspected abuse. Continuous, error-free service is not guaranteed.", h4: "4. Intellectual property and third-party rights", p4: "HatTriko is an independent, unofficial fan project. Club names, crests, player names and other distinctive elements belong to their respective rights holders; their use does not imply sponsorship, partnership or endorsement. HatTriko's original interface and software may not be copied without permission.", h5: "5. Limitation of liability", p5: "Player and club information is provided for information and entertainment; completeness and currency are not guaranteed. To the extent permitted by mandatory law, no liability is accepted for indirect damages arising from use of the service.", h6: "6. Changes and contact", p6: "If this text changes materially, registered users will be informed through an appropriate method and renewed consent will be requested where necessary. Questions and account requests can be sent to <a href=\"mailto:ecansiz6155@gmail.com\">ecansiz6155@gmail.com</a>."
        },
        privacy: {
          version: "Version: 25.08.2026 · Last updated: 25 August 2026", h1: "1. Data controller and contact", p1: "For personal data processed within HatTriko, the data controller is the HatTriko project manager. Privacy, account-deletion and personal-data requests can be sent to <a href=\"mailto:ecansiz6155@gmail.com\">ecansiz6155@gmail.com</a>.", h2: "2. Data processed", li1: "Account data: username, email address, user ID and account-creation time.", li2: "Game data: ELO rating, match result and the room/move data required during online play.", li3: "Technical data: limited browser and session data required to keep the session secure.", p2: "Passwords are not stored in plain text in the application database; authentication is provided through Supabase Auth.", h3: "3. Purpose and legal basis", p3: "Data is processed to create accounts, handle sign-in, record game scores and ELO ratings, operate online matches, maintain security and answer support requests. Processing is based on entering into or performing a contract, legal obligations and legitimate interests in service security.", h4: "4. Transfers and service providers", p4: "Personal data is not sold or shared with third parties for advertising. Supabase may process data as a technical service provider for the account, database and live-game features. Required transfers to legally authorised institutions are reserved. If the server region is abroad, transfers must follow applicable KVKK rules and required safeguards.", h5: "5. Retention and deletion", p5: "Account data is kept while the account is active and necessary for the service; mandatory records are kept for the applicable legal period. You can request deletion using “Delete My Account and All Data” in the profile or by emailing the contact address. Records required by law are deleted or anonymised when the required period ends.", h6: "6. Cookies and local storage", p6: "Essential browser-storage technologies may be used to keep you signed in, provide secure authentication and remember game preferences. Cookies are not used for advertising or behavioural profiling.", h7: "7. Your rights under KVKK", p7: "Under Article 11 of Law No. 6698, you may learn whether your data is processed, request information, check whether it is used for its purpose, learn the recipients, request correction or deletion, ask that these actions be notified to recipients, object to automated analysis and request compensation for damage. You can submit requests to the email address above."
        },
        copyright: {
          h1: "Independent fan-project notice", p1: "Club logos and player names used on this site belong to their respective rights holders and clubs. HatTriko does not claim an official connection or sponsorship with clubs, leagues, federations or players. The project is an independent fan project for entertainment and education.", h2: "Rights-holder requests", p2: "If you are a rights holder and want a correction, attribution or removal concerning content or a mark belonging to you, contact <a href=\"mailto:ecansiz6155@gmail.com\">ecansiz6155@gmail.com</a> with details identifying your rights and the relevant content. Requests will be reviewed within a reasonable period.", p3: "This notice does not mean that third-party content is licensed or authorised and does not limit the legal rights of rights holders."
        }
      }
    };
    function readStoredLanguage() {
      try {
        const value = localStorage.getItem(LANGUAGE_STORAGE_KEY);
        return SUPPORTED_LANGUAGES.includes(value) ? value : "tr";
      } catch (_) { return "tr"; }
    }
    let currentLanguage = readStoredLanguage();
    function t(key, variables = {}) {
      const value = key.split(".").reduce((entry, part) => entry?.[part], I18N[currentLanguage]);
      if (typeof value !== "string") return key;
      return value.replace(/\{(\w+)\}/g, (_, name) => String(variables[name] ?? ""));
    }
    let currentUserProfile = null;
    let recoveredEloUserId = null;
    let authReadyPromise = Promise.resolve();
    const COOKIE_CONSENT_KEY = "hattriko_cookie_consent_v1";

    const requestedMode = new URLSearchParams(window.location.search).get("mode");
    const requestedPath = window.location.pathname.replace(/\/+$/, "") || "/";
    const modeFromQuery = {
      "karma-ligler": "all",
      "karma-lig": "all",
      "all": "all",
      "super-lig": "super",
      "super-lig-gurme": "gourmet",
      "turkey": "gourmet"
    };
    const modeFromPath = {
      "/karma-ligler": "all",
      "/super-lig": "super",
      "/super-lig-gurme": "gourmet"
    };
    const modeLabels = {all: "Karma Ligler", super: "Süper Lig", gourmet: "Süper Lig Gurme"};
    const playerLabels = {X: "A", O: "B"};
    const legacyGourmetLink = requestedMode === "super-lig"
      && new URLSearchParams(window.location.search).get("clubs") === "43";
    const initialMode = Object.hasOwn(modeFromPath, requestedPath)
      ? modeFromPath[requestedPath]
      : legacyGourmetLink
        ? "gourmet"
        : Object.hasOwn(modeFromQuery, requestedMode) ? modeFromQuery[requestedMode] : "all";
    const hasLeagueRoute = Object.hasOwn(modeFromPath, requestedPath)
      || legacyGourmetLink
      || Object.hasOwn(modeFromQuery, requestedMode);
    const state = {
      players: [], pairPlayers: new Map(), neighbors: new Map(), rows: [], cols: [],
      cells: Array(9).fill(null), current: "X", selected: null, gameOver: false,
      score: {X: 0, O: 0}, round: 0,
      mode: initialMode,
      teamCatalog: [],
      teamLogos: new Map(), suggestions: [], suggestionIndex: -1, chosenPlayerId: null,
      lastMove: null,
      auth: {session: null, user: null, pendingIntent: null},
      daily: {date: "", dayNumber: 0, attempts: Array(9).fill(null), wrongCount: 0, completed: false},
      session: {
        playMode: "daily", pendingMode: "daily", duration: 0, pendingDuration: 0,
        botDifficulty: "medium", localMark: "X", roomCode: null, roomHost: false,
        inviteUrl: "", linkVisible: false, matchId: null, opponent: null, matchReady: false, queueActive: false,
        turnDeadline: 0, turnToken: 0, lastWinnerMark: null, eloSettled: false,
        resultReason: "", newMatchRequest: null, newMatchCooldownUntil: 0, concedePending: false
      },
      online: {players: 1, activeMatches: 0, waiting: 0, connected: false, loading: false},
      network: {
        socket: null, status: "offline", connecting: null,
        authenticatedUserId: null, authenticating: null,
        reconnectTimer: null, reconnectAttempts: 0,
        realtime: {
          channel: null, roomId: null, topic: null, status: "idle",
          clientId: globalThis.crypto?.randomUUID?.() || `client-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          peerSeen: false, leaving: false, eventCounter: 0, seenEvents: new Set(), leaveTimer: null
        }
      }
    };
    let pendingOutgoingModeChange = null;
    let pendingIncomingModeChange = null;

    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const el = id => document.getElementById(id);
    const ui = {
      board: el("board"), round: el("roundText"),
      brandHomeBtn: el("brandHomeBtn"),
      turnCard: el("turnCard"), turnMark: el("turnMark"), turnTitle: el("turnTitle"), turnHint: el("turnHint"),
      scoreX: el("scoreX"), scoreO: el("scoreO"), scoreMarkX: el("scoreMarkX"), scoreMarkO: el("scoreMarkO"), newBtn: el("newBtn"),
      concedeBtn: el("concedeBtn"), concedeDialog: el("concedeDialog"), concedeCloseBtn: el("concedeCloseBtn"), cancelConcedeBtn: el("cancelConcedeBtn"), confirmConcedeBtn: el("confirmConcedeBtn"),
      modeButtons: [...document.querySelectorAll("[data-mode]")],
      playModeButtons: [...document.querySelectorAll("[data-play-mode]")],
      sessionSummary: el("sessionSummary"), playStateText: el("playStateText"), turnTimer: el("turnTimer"),
      dialog: el("dialog"), form: el("answerForm"), matchup: el("matchup"), modalKicker: el("modalKicker"),
      input: el("answerInput"), suggestions: el("answerSuggestions"), error: el("errorText"),
      closeBtn: el("closeBtn"), cancelBtn: el("cancelBtn"), toast: el("toastArea"),
      resultDialog: el("resultDialog"), resultSymbol: el("resultSymbol"), resultTitle: el("resultTitle"),
      resultCopy: el("resultCopy"), resultShare: el("resultShare"), resultShareTitle: el("resultShareTitle"), resultShareScore: el("resultShareScore"), resultEmojiGrid: el("resultEmojiGrid"), resultShareToast: el("resultShareToast"),
      copyResultBtn: el("copyResultBtn"), copyResultLabel: el("copyResultLabel"), shareWhatsappBtn: el("shareWhatsappBtn"), shareXBtn: el("shareXBtn"), shareTelegramBtn: el("shareTelegramBtn"), challengeFriendBtn: el("challengeFriendBtn"),
      goalWord: el("goalWord"), replayBtn: el("replayBtn"), resultMenuBtn: el("resultMenuBtn"),
      modeChangeDialog: el("modeChangeDialog"), modeChangeCopy: el("modeChangeCopy"), acceptModeChangeBtn: el("acceptModeChangeBtn"), rejectModeChangeBtn: el("rejectModeChangeBtn"),
      newMatchRequestDialog: el("newMatchRequestDialog"), newMatchRequestCopy: el("newMatchRequestCopy"), acceptNewMatchBtn: el("acceptNewMatchBtn"), rejectNewMatchBtn: el("rejectNewMatchBtn"),
      identityChip: el("identityChip"), accountBtn: el("accountBtn"), accountAvatar: el("accountAvatar"), accountName: el("accountName"), accountHint: el("accountHint"), headerLogoutBtn: el("headerLogoutBtn"), leaderboardBtn: el("leaderboardBtn"),
      authDialog: el("authDialog"), authTitle: el("authTitle"), authLead: el("authLead"), authCloseBtn: el("authCloseBtn"),
      authTabs: el("authTabs"), authTabButtons: [...document.querySelectorAll("[data-auth-tab]")],
      loginForm: el("loginForm"), loginIdentifier: el("loginIdentifier"), loginPassword: el("loginPassword"), loginStatus: el("loginStatus"),
      registerForm: el("registerForm"), registerUsername: el("registerUsername"), registerEmail: el("registerEmail"),
      registerPassword: el("registerPassword"), registerPasswordConfirm: el("registerPasswordConfirm"), registerStatus: el("registerStatus"), legalConsent: el("legalConsent"),
      verifyForm: el("verifyForm"), verifyEmail: el("verifyEmail"), verifyStatus: el("verifyStatus"), resendCodeBtn: el("resendCodeBtn"), backToLoginBtn: el("backToLoginBtn"),
      profilePane: el("profilePane"), profileAvatar: el("profileAvatar"), profileName: el("profileName"), profileEmail: el("profileEmail"), profileElo: el("profileElo"),
      profilePlayed: el("profilePlayed"), profileWins: el("profileWins"), profileLosses: el("profileLosses"), profileWinRate: el("profileWinRate"), profileMatchHistory: el("profileMatchHistory"),
      logoutBtn: el("logoutBtn"),
      deleteAccountBtn: el("deleteAccountBtn"), deleteAccountStatus: el("deleteAccountStatus"),
      durationDialog: el("durationDialog"), durationCloseBtn: el("durationCloseBtn"), durationLead: el("durationLead"),
      durationButtons: [...document.querySelectorAll("[data-duration]")], difficultyWrap: el("difficultyWrap"),
      difficultyButtons: [...document.querySelectorAll("[data-difficulty]")], startModeBtn: el("startModeBtn"),
      roomDialog: el("roomDialog"), roomCloseBtn: el("roomCloseBtn"), roomStatus: el("roomStatus"), roomLink: el("roomLink"),
      toggleRoomLinkBtn: el("toggleRoomLinkBtn"), copyRoomLinkBtn: el("copyRoomLinkBtn"), challengeRoomBtn: el("challengeRoomBtn"),
      queueDialog: el("queueDialog"), queueText: el("queueText"), cancelQueueBtn: el("cancelQueueBtn"),
      leaderboardDialog: el("leaderboardDialog"), leaderboardCloseBtn: el("leaderboardCloseBtn"), leaderboardBody: el("leaderboardBody"), leaderboardStatus: el("leaderboardStatus"),
      cookieBanner: el("cookieBanner"), acceptCookieBtn: el("acceptCookieBtn"),
      languagePicker: el("languagePicker"), languageToggle: el("languageToggle"), languageFlag: document.querySelector("#languageToggle .language-flag"), languageCode: el("languageCode"), languageMenu: el("languageMenu"),
      languageOptions: [...document.querySelectorAll("[data-language]")],
      soundControl: el("soundControl"), soundMuteBtn: el("soundMuteBtn"), soundIcon: el("soundIcon"), soundExpandBtn: el("soundExpandBtn"),
      soundVolumePanel: el("soundVolumePanel"), soundVolumeSlider: el("soundVolumeSlider"), soundSliderShell: el("soundSliderShell"), soundVolumeValue: el("soundVolumeValue"),
      dailyChallengeBtn: el("dailyChallengeBtn"), dailyCountdown: el("dailyCountdown"),
      howToFloatingBtn: el("howToFloatingBtn"), onlineCounter: el("onlineCounter"), onlineCount: el("onlineCount"),
      onlineTooltip: el("onlineTooltip"), onlineActiveMatches: el("onlineActiveMatches"), onlineWaiting: el("onlineWaiting")
    };

    const ONLINE_STATS_POLL_MS = 30_000;
    const DAILY_STORAGE_KEY = "hattriko_daily_challenge_v1";
    const DAILY_TIME_ZONE = "Europe/Istanbul";
    // Günlük Grid sayacı yayına açıldığı gün olan 28 Ağustos 2026'da 1'den
    // başlar; İstanbul saatine göre her gece yarısı bir artar.
    const DAILY_EPOCH_UTC = Date.UTC(2026, 7, 28);
    const DAILY_BOARD_VERSION = "daily-v2";
    const SOUND_STORAGE_KEY = "hattriko_sound_settings_v1";
    const SOUND_START_OFFSET_SECONDS = .1;
    const SOUND_SOURCES = Object.freeze({
      matchStart: "sounds/match-start.mp3",
      correctMove: "sounds/correct-move.mp3",
      wrongMove: "sounds/wrong-move.mp3",
      countdown: "sounds/countdown.mp3",
      timeout: "sounds/timeout.mp3",
      rankedSearch: "sounds/ranked-search.mp3",
      goal: "sounds/goal.mp3"
    });

    function readSoundSettings() {
      const fallback = {volume: .7, muted: false};
      try {
        const saved = JSON.parse(localStorage.getItem(SOUND_STORAGE_KEY) || "null");
        const volume = Number(saved?.volume);
        if (!Number.isFinite(volume)) return fallback;
        const normalizedVolume = Math.min(1, Math.max(0, volume));
        return {volume: normalizedVolume, muted: Boolean(saved?.muted) || normalizedVolume === 0};
      } catch (_) {
        return fallback;
      }
    }

    const soundSettings = readSoundSettings();
    let lastAudibleVolume = soundSettings.volume > 0 ? soundSettings.volume : .7;
    const soundTracks = Object.fromEntries(Object.entries(SOUND_SOURCES).map(([name, source]) => {
      if (typeof Audio !== "function") return [name, null];
      const audio = new Audio(source);
      audio.preload = "auto";
      audio.playsInline = true;
      return [name, audio];
    }));
    if (soundTracks.rankedSearch) {
      soundTracks.rankedSearch.loop = false;
      soundTracks.rankedSearch.addEventListener("ended", () => {
        if (state.session.queueActive && !soundSettings.muted && soundSettings.volume > 0) {
          playSound("rankedSearch");
        }
      });
    }

    function persistSoundSettings() {
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify({
          volume: soundSettings.volume,
          muted: soundSettings.muted
        }));
      } catch (_) {}
    }

    function syncSoundTracks() {
      Object.values(soundTracks).forEach(audio => {
        if (!audio) return;
        audio.volume = soundSettings.volume;
        audio.muted = soundSettings.muted;
      });
    }

    function updateSoundControl() {
      if (!ui.soundControl) return;
      const volumePercent = Math.round(soundSettings.volume * 100);
      const silent = soundSettings.muted || volumePercent === 0;
      ui.soundIcon.textContent = silent ? "🔇" : volumePercent < 45 ? "🔉" : "🔊";
      ui.soundMuteBtn.setAttribute("aria-pressed", String(silent));
      ui.soundMuteBtn.setAttribute("aria-label", t(silent ? "sound.unmute" : "sound.mute"));
      ui.soundMuteBtn.title = t(silent ? "sound.unmute" : "sound.mute");
      ui.soundExpandBtn.title = t("sound.volume");
      ui.soundVolumeSlider.value = String(volumePercent);
      ui.soundSliderShell.style.setProperty("--volume", String(volumePercent));
      ui.soundVolumeValue.value = `${volumePercent}%`;
      ui.soundVolumeValue.textContent = `${volumePercent}%`;
    }

    function playSound(name, {restart = true} = {}) {
      const audio = soundTracks[name];
      if (!audio || soundSettings.muted || soundSettings.volume <= 0) return;
      try {
        if (!restart && !audio.paused) return;
        const seekPastIntro = () => {
          const maximum = Number.isFinite(audio.duration)
            ? Math.max(0, audio.duration - .01)
            : SOUND_START_OFFSET_SECONDS;
          audio.currentTime = Math.min(SOUND_START_OFFSET_SECONDS, maximum);
        };
        if (restart || audio.ended || audio.currentTime < SOUND_START_OFFSET_SECONDS) {
          if (audio.readyState >= 1) seekPastIntro();
          else audio.addEventListener("loadedmetadata", seekPastIntro, {once: true});
        }
        const playback = audio.play();
        if (playback?.catch) playback.catch(() => {});
      } catch (_) {}
    }

    function stopSound(name, rewind = true) {
      const audio = soundTracks[name];
      if (!audio) return;
      audio.pause();
      if (rewind) {
        try { audio.currentTime = 0; } catch (_) {}
      }
    }

    function playMatchStartSound() {
      ["goal", "countdown", "timeout", "correctMove", "wrongMove"].forEach(name => stopSound(name));
      playSound("matchStart");
    }

    function startRankedSearchSound() {
      playSound("rankedSearch", {restart: false});
    }

    function stopRankedSearchSound() {
      stopSound("rankedSearch");
    }

    function setSoundVolume(percent) {
      const normalized = Math.min(100, Math.max(0, Number(percent) || 0)) / 100;
      soundSettings.volume = normalized;
      if (normalized > 0) {
        lastAudibleVolume = normalized;
        soundSettings.muted = false;
      } else {
        soundSettings.muted = true;
      }
      syncSoundTracks();
      persistSoundSettings();
      updateSoundControl();
      if (!soundSettings.muted && state.session.queueActive) startRankedSearchSound();
    }

    function toggleSoundMute() {
      if (soundSettings.muted && soundSettings.volume === 0) soundSettings.volume = lastAudibleVolume;
      soundSettings.muted = !soundSettings.muted;
      syncSoundTracks();
      persistSoundSettings();
      updateSoundControl();
      if (!soundSettings.muted && state.session.queueActive) startRankedSearchSound();
    }

    function closeSoundPanel() {
      ui.soundControl?.classList.remove("is-open");
      ui.soundExpandBtn?.setAttribute("aria-expanded", "false");
    }

    syncSoundTracks();

    function dailyDateInfo(now = new Date()) {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: DAILY_TIME_ZONE,
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
      }).formatToParts(now).reduce((result, part) => {
        if (part.type !== "literal") result[part.type] = Number(part.value);
        return result;
      }, {});
      const date = `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
      const secondsElapsed = parts.hour * 3600 + parts.minute * 60 + parts.second;
      const secondsRemaining = Math.max(1, 86_400 - secondsElapsed);
      const dateUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
      const dayNumber = Math.max(1, Math.floor((dateUtc - DAILY_EPOCH_UTC) / 86_400_000) + 1);
      return {date, dayNumber, secondsRemaining};
    }

    function readDailySnapshot(date = dailyDateInfo().date) {
      try {
        const snapshot = JSON.parse(localStorage.getItem(DAILY_STORAGE_KEY) || "null");
        if (!snapshot || snapshot.version !== DAILY_BOARD_VERSION || snapshot.date !== date || !Array.isArray(snapshot.attempts) || snapshot.attempts.length !== 9) return null;
        const attempts = snapshot.attempts.map(value => value === true ? true : null);
        const cells = Array.isArray(snapshot.cells) && snapshot.cells.length === 9
          ? snapshot.cells.map(value => typeof value === "string" && clean(value) ? clean(value) : null)
          : Array(9).fill(null);
        const wrongCount = Math.max(0, Math.floor(Number(snapshot.wrongCount) || 0));
        return {date, attempts, cells, wrongCount, completed: attempts.every(value => value === true)};
      } catch (_) {
        return null;
      }
    }

    function dailyScore() {
      return state.daily.attempts.filter(value => value === true).length;
    }

    function dailyWrongCount() { return state.daily.wrongCount; }

    function persistDailySnapshot() {
      if (!state.daily.date) return;
      try {
        localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify({
          version: DAILY_BOARD_VERSION,
          date: state.daily.date,
          dayNumber: state.daily.dayNumber,
          attempts: state.daily.attempts,
          wrongCount: dailyWrongCount(),
          cells: state.cells.map(cell => cell?.player || null),
          completed: state.daily.completed,
          updatedAt: new Date().toISOString()
        }));
      } catch (_) {}
      renderDailyCard();
    }

    function renderDailyCard() {
      if (!ui.dailyChallengeBtn) return;
      const info = dailyDateInfo();
      const snapshot = state.daily.date === info.date ? state.daily : readDailySnapshot(info.date);
      const completed = Boolean(snapshot?.completed);
      ui.dailyChallengeBtn.classList.toggle("completed", completed);
      ui.dailyChallengeBtn.dataset.completed = String(completed);
      ui.dailyChallengeBtn.title = completed ? t("daily.completedBadge") : t("play.dailyLead");
    }

    let renderedDailyDate = dailyDateInfo().date;
    function updateDailyCountdown() {
      const info = dailyDateInfo();
      const hours = Math.floor(info.secondsRemaining / 3600);
      const minutes = Math.floor((info.secondsRemaining % 3600) / 60);
      const seconds = info.secondsRemaining % 60;
      if (ui.dailyCountdown) {
        ui.dailyCountdown.textContent = [hours, minutes, seconds].map(value => String(value).padStart(2, "0")).join(":");
        ui.dailyCountdown.dateTime = `PT${info.secondsRemaining}S`;
      }
      if (renderedDailyDate !== info.date) {
        renderedDailyDate = info.date;
        if (state.session.playMode === "daily" && state.players.length) startDailyChallenge(false);
      }
      renderDailyCard();
    }

    function closeLanguageMenu() {
      if (!ui.languageMenu) return;
      ui.languageMenu.hidden = true;
      ui.languageToggle?.setAttribute("aria-expanded", "false");
    }

    function renderLanguagePicker() {
      if (!ui.languageCode) return;
      ui.languageCode.textContent = currentLanguage.toUpperCase();
      if (ui.languageFlag) {
        ui.languageFlag.src = currentLanguage === "en"
          ? "https://flagcdn.com/20x15/gb.png"
          : "https://flagcdn.com/20x15/tr.png";
      }
      ui.languageOptions.forEach(option => {
        const selected = option.dataset.language === currentLanguage;
        option.classList.toggle("active", selected);
        option.setAttribute("aria-checked", String(selected));
      });
    }

    function applyLanguage(language = currentLanguage, persist = true) {
      currentLanguage = SUPPORTED_LANGUAGES.includes(language) ? language : "tr";
      if (persist) {
        try { localStorage.setItem(LANGUAGE_STORAGE_KEY, currentLanguage); } catch (_) {}
      }
      document.documentElement.lang = currentLanguage;
      document.querySelectorAll("[data-i18n]").forEach(element => {
        const translated = t(element.dataset.i18n);
        if (translated !== element.dataset.i18n) element.textContent = translated;
      });
      document.querySelectorAll("[data-i18n-html]").forEach(element => {
        const translated = element.dataset.i18nHtml.split(".").reduce((entry, part) => entry?.[part], LEGAL_I18N[currentLanguage]);
        if (typeof translated === "string") element.innerHTML = translated;
      });
      document.querySelectorAll("[data-i18n-aria-label]").forEach(element => {
        element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
      });
      document.querySelectorAll("[data-i18n-title]").forEach(element => {
        element.setAttribute("title", t(element.dataset.i18nTitle));
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
      });

      document.title = t("meta.title");
      const meta = (selector, key) => document.querySelector(selector)?.setAttribute("content", t(key));
      meta('meta[name="description"]', "meta.description");
      meta('meta[property="og:title"]', "meta.title");
      meta('meta[property="og:description"]', "meta.description");
      meta('meta[property="og:locale"]', currentLanguage === "en" ? "meta.localeEn" : "meta.localeTr");
      meta('meta[name="twitter:title"]', "meta.title");
      meta('meta[name="twitter:description"]', "meta.description");
      const schemaElement = document.querySelector('script[type="application/ld+json"]');
      if (schemaElement) {
        try {
          const schema = JSON.parse(schemaElement.textContent);
          schema.description = t("meta.schemaDescription");
          schema.inLanguage = currentLanguage;
          schemaElement.textContent = JSON.stringify(schema, null, 2);
        } catch (_) {}
      }
      if (typeof modeLabels !== "undefined") Object.assign(modeLabels, {all: t("mode.all"), super: t("mode.super"), gourmet: t("mode.gourmet")});
      if (typeof playModeLabels !== "undefined") Object.assign(playModeLabels, {local: t("session.local"), bot: t("session.bot"), private: t("session.private"), ranked: t("session.ranked"), daily: t("session.daily")});
      if (typeof durationLabels !== "undefined") Object.assign(durationLabels, {0: t("duration.0"), 15: t("duration.15Short"), 30: t("duration.30Short"), 60: t("duration.60Short")});
      renderLanguagePicker();
      updateSoundControl();
      updateDailyCountdown();
      if (typeof renderMode === "function") renderMode();
      if (typeof renderSessionState === "function") renderSessionState();
      if (typeof renderTurn === "function") renderTurn();
      if (typeof renderResultShare === "function" && state.gameOver) renderResultShare();
      if (state.session.playMode === "daily") {
        ui.round.textContent = t("daily.round", {day: state.daily.dayNumber});
        if (state.daily.completed && ui.resultDialog.open) showDailyResult();
      }
      if (typeof renderAccount === "function") renderAccount();
      if (typeof renderNewMatchRequestPrompt === "function") renderNewMatchRequestPrompt();
      if (ui.authDialog?.open && typeof showAuthPane === "function") {
        const pane = !ui.profilePane.hidden ? "profile" : !ui.verifyForm.hidden ? "verify" : !ui.registerForm.hidden ? "register" : "login";
        showAuthPane(pane);
      }
    }

    function setLanguage(language) {
      if (!SUPPORTED_LANGUAGES.includes(language)) return;
      applyLanguage(language);
      closeLanguageMenu();
    }

    function clean(value) {
      return String(value ?? "").replace(/\s+/g, " ").trim();
    }

    function nonNegativeCount(value, fallback = 0) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : fallback;
    }

    function formatCount(value) {
      return nonNegativeCount(value).toLocaleString(currentLanguage === "en" ? "en-US" : "tr-TR");
    }

    function renderOnlineStats() {
      if (!ui.onlineCounter) return;
      const {players, activeMatches, waiting} = state.online;
      ui.onlineCount.textContent = formatCount(players);
      ui.onlineActiveMatches.textContent = formatCount(activeMatches);
      ui.onlineWaiting.textContent = formatCount(waiting);
      ui.onlineTooltip.setAttribute("aria-hidden", "true");
      ui.onlineCounter.setAttribute("aria-label", t("online.ariaLabel", {
        players: formatCount(players), activeMatches: formatCount(activeMatches), waiting: formatCount(waiting)
      }));
    }

    function setOnlineStats(payload, connected = true) {
      const current = state.online;
      current.players = nonNegativeCount(payload?.online ?? payload?.players, current.players);
      current.activeMatches = nonNegativeCount(payload?.active_matches ?? payload?.activeMatches, current.activeMatches);
      current.waiting = nonNegativeCount(payload?.waiting, current.waiting);
      current.connected = connected;
      renderOnlineStats();
    }

    async function refreshOnlineStats() {
      if (state.online.loading) return;
      state.online.loading = true;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
      try {
        const response = await fetch("/api/online-stats", {
          cache: "no-store",
          headers: {Accept: "application/json"},
          signal: controller.signal
        });
        if (!response.ok) throw new Error(`online-stats HTTP ${response.status}`);
        setOnlineStats(await response.json(), true);
      } catch (_) {
        // Static deployments may not expose the optional stats endpoint; keep the
        // last known value and show the current visitor as the local fallback.
        if (!state.online.connected) setOnlineStats({online: 1, active_matches: 0, waiting: 0}, false);
      } finally {
        window.clearTimeout(timeout);
        state.online.loading = false;
      }
    }

    function normalized(value) {
      return clean(value).toLocaleLowerCase("tr-TR").normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/ø/g, "o")
        .replace(/ß/g, "ss").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    }

    function pairKey(a, b) {
      return [a, b].sort((x, y) => x === y ? 0 : x < y ? -1 : 1).join("\u241f");
    }

    function seededRandom(seedText) {
      let hash = 2166136261;
      for (const character of String(seedText)) {
        hash ^= character.charCodeAt(0);
        hash = Math.imul(hash, 16777619);
      }
      return () => {
        hash += 0x6D2B79F5;
        let value = hash;
        value = Math.imul(value ^ value >>> 15, value | 1);
        value ^= value + Math.imul(value ^ value >>> 7, value | 61);
        return ((value ^ value >>> 14) >>> 0) / 4294967296;
      };
    }

    function shuffled(items, random = Math.random) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function validatePlayers(raw) {
      if (!Array.isArray(raw)) throw new Error(t("errors.invalidPlayers"));
      const byId = new Map();
      raw.forEach((item, index) => {
        if (!item || typeof item !== "object") return;
        const id = clean(item.id) || `local-${index}`;
        const name = clean(item.base_name || item.display_name || item.name || item.short_name).replace(/\s+\((?:KL|STP|SLB|SĞB|DOS|OS|OOS|SLK|SĞK|SNT|SF)\)$/u, "");
        const teams = [...new Set((Array.isArray(item.teams) ? item.teams : []).map(clean).filter(Boolean))];
        if (!name || !teams.length) return;
        const existing = byId.get(id);
        const position = clean(item.position || item.sub_position);
        const positionCode = clean(item.position_code || item.positionCode);
        if (existing) {
          existing.teams = [...new Set([...existing.teams, ...teams])];
          if (!existing.position && position) existing.position = position;
          if (!existing.positionCode && positionCode) existing.positionCode = positionCode;
        } else {
          byId.set(id, {id, baseName: name, name, teams, nat: clean(item.nat), position, positionCode});
        }
      });
      const result = [...byId.values()];
      if (result.length < 2) throw new Error(t("errors.noPlayers"));
      const nameCounts = new Map();
      result.forEach(player => {
        const key = normalized(player.baseName);
        nameCounts.set(key, (nameCounts.get(key) || 0) + 1);
      });
      const usedCodes = new Map();
      result.forEach(player => {
        player.searchName = normalized(player.baseName);
        if (nameCounts.get(player.searchName) > 1) {
          const used = usedCodes.get(player.searchName) || new Set();
          player.positionCode = uniquePositionCode(positionAbbreviation(player), used);
          used.add(player.positionCode);
          usedCodes.set(player.searchName, used);
          player.name = `${player.baseName} (${player.positionCode})`;
        }
      });
      return result;
    }

    const STANDARD_POSITION_CODES = new Set(["KL", "STP", "SLB", "SĞB", "DOS", "OS", "OOS", "SLK", "SĞK", "SNT", "SF"]);
    const POSITION_CODES = {
      "goalkeeper": "KL", "centre-back": "STP", "center-back": "STP", "left-back": "SLB", "right-back": "SĞB",
      "defensive midfield": "DOS", "central midfield": "OS", "attacking midfield": "OOS", "left midfield": "SLK", "right midfield": "SĞK",
      "left winger": "SLK", "right winger": "SĞK", "centre-forward": "SNT", "center-forward": "SNT",
      "second striker": "SF", "striker": "SNT", "forward": "SNT",
      "goalkeeper position": "KL", "defender": "STP", "midfield": "OS", "attack": "SNT"
    };
    const POSITION_GROUP_OPTIONS = {
      KL: ["KL"],
      STP: ["STP", "SLB", "SĞB"], SLB: ["SLB", "STP", "SĞB"], SĞB: ["SĞB", "STP", "SLB"],
      DOS: ["DOS", "OS", "OOS", "SLK", "SĞK"], OS: ["OS", "OOS", "DOS", "SLK", "SĞK"],
      OOS: ["OOS", "OS", "DOS", "SLK", "SĞK"], SLK: ["SLK", "SĞK", "OS", "OOS", "DOS"], SĞK: ["SĞK", "SLK", "OS", "OOS", "DOS"],
      SNT: ["SNT", "SF"], SF: ["SF", "SNT"]
    };

    function positionAbbreviation(player) {
      const explicit = clean(player?.positionCode || player?.position_code).toLocaleUpperCase("tr-TR");
      if (STANDARD_POSITION_CODES.has(explicit)) return explicit;
      const subPosition = normalized(player?.sub_position || player?.position || "");
      return POSITION_CODES[subPosition] || "OS";
    }

    function uniquePositionCode(code, used) {
      return (POSITION_GROUP_OPTIONS[code] || [code]).find(candidate => !used.has(candidate)) || code;
    }

    function validateTeams(raw) {
      if (!Array.isArray(raw)) return [];
      const seen = new Set();
      return raw.flatMap(item => {
        const name = clean(typeof item === "string" ? item : item?.name);
        if (!name || seen.has(name)) return [];
        seen.add(name);
        const logo = clean(item?.logo).replace(/\\/g, "/");
        const league = clean(item?.league);
        return [{
          id: clean(item?.id), name, league,
          leagueName: clean(item?.league_name),
          current: item?.current !== false,
          gourmet: typeof item?.gourmet === "boolean" ? item.gourmet : league === "TR1",
          logo: /^assets\/logos\/[a-zA-Z0-9._-]+\.(?:png|jpe?g)$/i.test(logo) ? logo : ""
        }];
      });
    }

    function indexData(players, teamCatalog = []) {
      state.players = players
        .map(player => ({...player, searchName: normalized(player.baseName || player.name)}))
        .sort((a, b) => a.name.localeCompare(b.name, "tr"));
      state.teamCatalog = teamCatalog;
      state.teamLogos = new Map(teamCatalog.filter(team => team.logo).map(team => [team.name, team.logo]));
      state.pairPlayers = new Map();
      state.neighbors = new Map();
      state.players.forEach(player => {
        const teams = [...new Set(player.teams.map(clean).filter(Boolean))];
        for (let i = 0; i < teams.length; i++) {
          for (let j = i + 1; j < teams.length; j++) {
            const [a, b] = [teams[i], teams[j]];
            const key = pairKey(a, b);
            if (!state.pairPlayers.has(key)) state.pairPlayers.set(key, []);
            if (!state.pairPlayers.get(key).some(item => item.id === player.id)) state.pairPlayers.get(key).push(player);
            if (!state.neighbors.has(a)) state.neighbors.set(a, new Set());
            if (!state.neighbors.has(b)) state.neighbors.set(b, new Set());
            state.neighbors.get(a).add(b);
            state.neighbors.get(b).add(a);
          }
        }
      });
    }

    function intersection(first, second) {
      const result = [];
      const [small, large] = first.size < second.size ? [first, second] : [second, first];
      small.forEach(value => { if (large.has(value)) result.push(value); });
      return result;
    }

    function findBoard(random = Math.random) {
      const allowedTeams = new Set(
        state.teamCatalog
          .filter(team => {
            if (state.mode === "gourmet") return team.gourmet;
            if (state.mode === "super") return team.league === "TR1" && team.current;
            return team.current;
          })
          .map(team => team.name)
      );
      const isAllowed = team => allowedTeams.has(team);
      const scopedNeighbors = new Map();
      const neighborsFor = team => {
        if (!scopedNeighbors.has(team)) {
          const neighbors = state.neighbors.get(team) || new Set();
          scopedNeighbors.set(
            team,
            new Set([...neighbors].filter(isAllowed))
          );
        }
        return scopedNeighbors.get(team);
      };
      const eligible = [...state.neighbors]
        .filter(([team]) => isAllowed(team) && neighborsFor(team).size >= 3)
        .map(([team]) => team)
        .sort((a, b) => a === b ? 0 : a < b ? -1 : 1);
      const candidates = shuffled(eligible, random);

      for (let i = 0; i < candidates.length - 2; i++) {
        const a = candidates[i];
        for (let j = i + 1; j < candidates.length - 1; j++) {
          const b = candidates[j];
          const commonAB = intersection(neighborsFor(a), neighborsFor(b));
          if (commonAB.length < 3) continue;
          const commonSet = new Set(commonAB);
          for (let k = j + 1; k < candidates.length; k++) {
            const c = candidates[k];
            const common = intersection(commonSet, neighborsFor(c)).sort((first, second) => first === second ? 0 : first < second ? -1 : 1);
            if (common.length < 3) continue;
            const rows = shuffled([a, b, c], random);
            const cols = shuffled(common, random).slice(0, 3);
            const valid = rows.every(row => cols.every(col =>
              (state.pairPlayers.get(pairKey(row, col))?.length ?? 0) > 0
            ));
            if (valid) return random() > .5 ? {rows: cols, cols: rows} : {rows, cols};
          }
        }
      }
      throw new Error(t("errors.noBoard"));
    }

    function hueFor(team) {
      let hash = 0;
      for (const char of team) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
      return Math.abs(hash) % 360;
    }

    function shortCode(team) {
      const words = team.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
      return (words.length > 1 ? words.map(word => word[0]).join("") : words[0]?.slice(0,3) || "FC").slice(0,3).toLocaleUpperCase("tr-TR");
    }

    function badge(team) {
      const logo = state.teamLogos.get(team);
      if (logo) {
        const logoClass = team === "Amed SK" ? " logo-amed" : team === "Çorum FK" ? " logo-corum" : "";
        return `<span class="badge has-logo${logoClass}"><img class="badge-logo" src="${escapeHtml(logo)}" alt="" width="31" height="31"></span>`;
      }
      return `<span class="badge" style="--hue:${hueFor(team)}">${shortCode(team)}</span>`;
    }

    function teamBox(team, isRow = false) {
      return `<div class="team ${isRow ? "row" : ""}" role="${isRow ? "rowheader" : "columnheader"}" translate="no">
        ${badge(team)}<span class="team-name notranslate" translate="no" title="${escapeHtml(team)}">${escapeHtml(team)}</span>
      </div>`;
    }

    function escapeHtml(value) {
      return clean(value).replace(/[&<>"]/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[char]);
    }

    function moveVisual(mark) {
      if (mark === "X") {
        return `<span class="move-symbol symbol-cleats" aria-hidden="true"><img src="assets/x-cleats-cutout.png" alt=""></span>`;
      }
      return `<span class="move-symbol symbol-o-image" aria-hidden="true"><img src="assets/o-penalty-mark.png" alt=""></span>`;
    }

    function goalBallVisual() {
      return `<span class="goal-ball-runner"><span class="ball-trail"></span><img class="goal-ball" src="assets/football-ball.png" alt="" width="76" height="76"></span>`;
    }

    const playModeLabels = {local: "Aynı Ekranda", bot: "Bota Karşı", private: "Özel Oda", ranked: "Rekabetçi", daily: "Günün Maçı"};
    const durationLabels = {0: "Sınırsız", 15: "15 sn", 30: "30 sn", 60: "1 dk"};

    function botSymbol() {
      return state.session.localMark === "X" ? "O" : "X";
    }

    function playerName(mark) {
      if (state.session.playMode === "bot") return mark === botSymbol() ? t("player.bot") : (state.auth.user?.username || t("player.you"));
      if (["private", "ranked"].includes(state.session.playMode)) {
        return mark === state.session.localMark ? (state.auth.user?.username || t("player.you")) : (state.session.opponent?.username || t("player.opponent"));
      }
      return mark === "X" ? t("player.a") : t("player.b");
    }

    function isHumanTurn() {
      if (state.session.playMode === "bot") return state.current !== botSymbol();
      if (["private", "ranked"].includes(state.session.playMode)) return state.current === state.session.localMark;
      return true;
    }

    function renderBoard() {
      const modeName = modeLabels[state.mode];
      ui.board.dataset.mode = state.mode;
      ui.board.setAttribute("aria-label", t("game.modeBoard", {mode: modeName}));
      ui.board.dataset.intersectionCounts = state.rows
        .flatMap(row => state.cols.map(col => (state.pairPlayers.get(pairKey(row, col)) || []).length))
        .join(",");
      ui.board.innerHTML = `<div class="corner" aria-hidden="true">⌗</div>${state.cols.map(team => teamBox(team)).join("")}`;
      state.rows.forEach((row, rowIndex) => {
        ui.board.insertAdjacentHTML("beforeend", teamBox(row, true));
        state.cols.forEach((col, colIndex) => {
          const index = rowIndex * 3 + colIndex;
          const move = state.cells[index];
          const square = document.createElement("button");
          square.type = "button";
          square.className = `square${move ? ` ${move.mark.toLowerCase()}${state.lastMove === index ? " just-played" : ""}` : ""}${state.session.playMode === "daily" && move ? " daily-correct" : ""}`;
          square.dataset.index = index;
          square.setAttribute("role", "gridcell");
          square.setAttribute("aria-label", move
            ? `${row}, ${col}: ${move.player}`
            : `${row} ${t("game.and")} ${col} ${t("game.intersectionShort")}`);
          const privateLobbyWaiting = state.session.playMode === "private" && !state.session.matchReady;
          square.disabled = Boolean(move) || state.gameOver || privateLobbyWaiting || !isHumanTurn();
          square.innerHTML = move
            ? `${moveVisual(move.mark)}<span class="answer notranslate" translate="no" title="${escapeHtml(move.player)}">${escapeHtml(move.player)}</span>`
            : `<span class="plus" aria-hidden="true">＋</span>`;
          square.addEventListener("click", () => openDialog(index));
          ui.board.appendChild(square);
        });
      });
    }

    function renderTurn() {
      const color = state.current === "X" ? "#ef4444" : "#f8fafc";
      ui.turnCard.style.setProperty("--turn-color", color);
      ui.turnMark.innerHTML = moveVisual(state.current);
      if (state.session.playMode === "daily") {
        ui.turnCard.classList.add("daily-stats");
        ui.scoreMarkX.textContent = "";
        ui.scoreMarkO.textContent = t("daily.wrongLabel");
      } else {
        ui.turnCard.classList.remove("daily-stats");
        ui.scoreMarkX.innerHTML = moveVisual("X");
        ui.scoreMarkO.innerHTML = moveVisual("O");
      }
      if (!state.gameOver) {
        if (state.session.playMode === "daily") {
          ui.turnMark.textContent = "☀️";
          ui.turnTitle.textContent = t("daily.turnTitle");
          ui.turnHint.textContent = t("daily.progress", {score: dailyScore(), wrong: dailyWrongCount()});
        } else if (state.session.playMode === "private" && !state.session.matchReady) {
          ui.turnTitle.textContent = t("room.waitingTitle");
          ui.turnHint.textContent = t("room.waitingPlayer");
        } else {
          ui.turnTitle.textContent = playerName(state.current);
          ui.turnHint.textContent = isHumanTurn() ? t("game.selectIntersection") : t("game.waitOpponent");
        }
      }
      ui.scoreX.textContent = state.session.playMode === "daily" ? dailyScore() : state.score.X;
      ui.scoreO.textContent = state.session.playMode === "daily" ? dailyWrongCount() : state.score.O;
    }

    function newGame(showMessage = true) {
      closeResultDialog();
      stopTurnTimer();
      ["matchStart", "correctMove", "wrongMove", "timeout", "goal"].forEach(name => stopSound(name));
      clearTimeout(botTimer);
      state.session.turnToken += 1;
      try {
        const board = findBoard();
        state.rows = board.rows;
        state.cols = board.cols;
        state.cells = Array(9).fill(null);
        state.current = state.round % 2 === 0 ? "X" : "O";
        state.selected = null;
        state.gameOver = false;
        state.lastMove = null;
        state.session.lastWinnerMark = null;
        state.session.resultReason = "";
        clearTimeout(moveAnimationTimer);
        state.round += 1;
        const modeName = modeLabels[state.mode];
        ui.round.textContent = t("game.round", {round: String(state.round).padStart(2, "0"), mode: modeName});
        renderBoard();
        renderTurn();
        renderSessionState();
        startTurnTimer();
        scheduleBotTurn();
        broadcastBoardSync();
        if (showMessage) toast(t("game.newBoard"), "note");
      } catch (error) {
        ui.board.innerHTML = `<div class="loading">${escapeHtml(error.message)}</div>`;
        toast(error.message, "bad", 4500);
      }
    }

    function startDailyChallenge(announce = true, showCompletedResult = true) {
      if (!state.players.length || !state.teamCatalog.length) {
        toast(t("daily.unavailable"), "note");
        return;
      }
      clearNewMatchApproval();
      clearNewMatchCooldown();
      closeResultDialog();
      closeDialog();
      stopTurnTimer();
      stopRankedSearchSound();
      clearTimeout(botTimer);
      // Günün Maçı bir lobi/tek kişilik günlük deneyimdir; üstteki moddan
      // geçerken maç başlama düdüğü çalmaz.
      stopSound("matchStart");
      const previousMode = state.session.playMode;
      if (previousMode === "ranked") sendSocket({type: "cancel_queue"});
      if (["private", "ranked"].includes(previousMode)) void leaveRealtimeRoom(true).catch(() => {});

      const info = dailyDateInfo();
      const snapshot = readDailySnapshot(info.date);
      const random = seededRandom(`${DAILY_BOARD_VERSION}:${info.date}`);
      state.mode = "all";
      const board = findBoard(random);
      state.daily = {
        date: info.date,
        dayNumber: info.dayNumber,
        attempts: snapshot?.attempts || Array(9).fill(null),
        wrongCount: snapshot?.wrongCount || 0,
        completed: Boolean(snapshot?.completed)
      };
      state.rows = board.rows;
      state.cols = board.cols;
      state.cells = state.daily.attempts.map((attempt, index) => attempt === true
        ? {mark: "X", player: snapshot?.cells?.[index] || "✓"}
        : null);
      state.current = "X";
      state.selected = null;
      state.gameOver = state.daily.completed;
      state.lastMove = null;
      state.round = info.dayNumber;
      state.score = {X: dailyScore(), O: 0};
      Object.assign(state.session, {
        playMode: "daily", pendingMode: "daily", duration: 0, pendingDuration: 0,
        roomCode: null, roomHost: false, inviteUrl: "", linkVisible: false,
        matchId: null, opponent: null, matchReady: true, queueActive: false,
        localMark: "X", lastWinnerMark: null, resultReason: "", concedePending: false
      });
      state.session.turnToken += 1;
      const dailyUrl = new URL(window.location.href);
      dailyUrl.searchParams.delete("room");
      window.history.replaceState(null, "", dailyUrl);
      syncModeUrl();
      ui.round.textContent = t("daily.round", {day: info.dayNumber});
      renderBoard();
      renderTurn();
      renderSessionState();
      renderMode();
      ui.turnTimer.textContent = "∞";
      ui.turnTimer.classList.remove("danger");
      persistDailySnapshot();
      if (state.daily.completed) {
        if (announce) toast(t("daily.alreadyCompleted"), "note", 3600);
        if (showCompletedResult) resultTimer = setTimeout(showDailyResult, 120);
      } else {
        if (announce) toast(t("session.started", {mode: t("session.daily")}), "note");
      }
    }

    function finishDailyIfNeeded() {
      if (state.session.playMode !== "daily") return false;
      state.score.X = dailyScore();
      if (state.cells.some(cell => !cell)) {
        persistDailySnapshot();
        renderBoard();
        renderTurn();
        return false;
      }
      state.daily.completed = true;
      state.gameOver = true;
      state.selected = null;
      state.session.resultReason = t("daily.finished", {score: dailyScore(), wrong: dailyWrongCount()});
      stopTurnTimer();
      persistDailySnapshot();
      renderBoard();
      renderTurn();
      renderSessionState();
      ui.turnMark.textContent = "☀️";
      ui.turnTitle.textContent = t("daily.resultTitle");
      ui.turnHint.textContent = t("daily.shareScore", {score: dailyScore(), wrong: dailyWrongCount()});
      clearTimeout(resultTimer);
      resultTimer = setTimeout(showDailyResult, 240);
      toast(t("daily.finished", {score: dailyScore(), wrong: dailyWrongCount()}), "good", 3600);
      return true;
    }

    function showDailyResult() {
      if (state.session.playMode !== "daily" || !state.daily.completed) return;
      ui.resultDialog.classList.remove("is-draw", "is-loss", "letters-active");
      ui.resultDialog.classList.add("is-daily");
      document.body.classList.remove("goal-active");
      ui.resultDialog.style.setProperty("--result-color", "#4ade80");
      ui.resultSymbol.innerHTML = '<span class="daily-result-symbol" aria-hidden="true">☀️</span>';
      ui.goalWord.replaceChildren();
      ui.resultTitle.textContent = t("daily.resultTitle");
      ui.resultCopy.textContent = t("daily.resultCopy", {score: dailyScore(), wrong: dailyWrongCount()});
      clearTimeout(resultShareToastTimer);
      ui.resultShareToast.textContent = "";
      renderResultShare();
      renderNewMatchControls();
      if (!ui.resultDialog.open) ui.resultDialog.showModal();
    }

    function renderMode() {
      const rankedModeLocked = state.session.playMode === "ranked";
      const dailyActive = state.session.playMode === "daily";
      if (ui.dailyChallengeBtn) {
        ui.dailyChallengeBtn.setAttribute("aria-pressed", String(dailyActive));
        ui.dailyChallengeBtn.disabled = rankedModeLocked;
        ui.dailyChallengeBtn.title = rankedModeLocked
          ? t("ranked.modeLocked")
          : ui.dailyChallengeBtn.classList.contains("completed") ? t("daily.completedBadge") : t("play.dailyLead");
      }
      ui.modeButtons.forEach(button => {
        button.setAttribute("aria-pressed", String(!dailyActive && button.dataset.mode === state.mode));
        button.disabled = rankedModeLocked;
        button.title = rankedModeLocked ? t("ranked.modeLocked") : "";
      });
    }

    function syncModeUrl() {
      const url = new URL(window.location.href);
      url.searchParams.delete("clubs");
      url.searchParams.delete("mode");
      if (state.session.playMode === "daily") url.pathname = "/";
      else if (state.mode === "super") url.pathname = "/super-lig";
      else if (state.mode === "gourmet") url.pathname = "/super-lig-gurme";
      else url.pathname = "/karma-ligler";
      window.history.replaceState(null, "", url);
    }

    function applyMode(mode, showMessage = true) {
      if (!Object.hasOwn(modeLabels, mode) || mode === state.mode) return;
      closeDialog();
      state.mode = mode;
      state.round = 0;
      state.score = {X: 0, O: 0};
      renderMode();
      syncModeUrl();
      if (!state.players.length) return;
      newGame(false);
      if (showMessage) toast(t("mode.changed", {mode: modeLabels[mode]}), "note");
    }

    function activateLeagueModeFromDaily(mode, showMessage = true) {
      clearTimeout(resultTimer);
      closeResultDialog();
      closeDialog();
      stopTurnTimer();
      state.mode = mode;
      state.round = 0;
      state.score = {X: 0, O: 0};
      Object.assign(state.session, {
        playMode: "local", pendingMode: "local", duration: 0, pendingDuration: 30,
        roomCode: null, roomHost: false, inviteUrl: "", linkVisible: false,
        matchId: null, opponent: null, matchReady: true, queueActive: false,
        localMark: "X", lastWinnerMark: null, resultReason: "", concedePending: false
      });
      syncModeUrl();
      renderMode();
      if (state.players.length) newGame(false);
      if (showMessage) toast(t("mode.changed", {mode: modeLabels[mode]}), "note");
    }

    function setMode(mode) {
      if (!Object.hasOwn(modeLabels, mode)) return;
      if (state.session.playMode === "ranked") {
        toast(t("ranked.modeLocked"), "note");
        return;
      }
      if (state.session.playMode === "daily") {
        return activateLeagueModeFromDaily(mode);
      }
      if (mode === state.mode) return;
      if (state.session.playMode === "private" && state.session.opponent) {
        requestPrivateModeChange(mode);
        return;
      }
      applyMode(mode);
    }

    function openDialog(index) {
      if (state.gameOver || state.cells[index]) return;
      if (state.session.playMode === "private" && !state.session.matchReady) {
        toast(t("room.waitingPlayer"), "note");
        return;
      }
      if (!isHumanTurn()) {
        toast(t("game.waitOpponent"), "note");
        return;
      }
      state.selected = index;
      const row = state.rows[Math.floor(index / 3)];
      const col = state.cols[index % 3];
      ui.modalKicker.textContent = `${playerName(state.current)} ${t("game.moveSuffix")}`;
      ui.matchup.innerHTML = `<div class="match-team" translate="no">${badge(row)}<span class="team-name notranslate" translate="no">${escapeHtml(row)}</span></div><span class="versus">×</span><div class="match-team" translate="no">${badge(col)}<span class="team-name notranslate" translate="no">${escapeHtml(col)}</span></div>`;
      ui.input.value = "";
      ui.error.textContent = "";
      resetSuggestions();
      ui.dialog.showModal();
      requestAnimationFrame(() => ui.input.focus());
    }

    function closeDialog() {
      state.selected = null;
      resetSuggestions();
      if (ui.dialog.open) ui.dialog.close();
    }

    function findAnswer(value, answers) {
      const needle = normalized(value);
      if (!needle) return null;
      const exact = answers.filter(player => player.searchName === needle);
      if (exact.length === 1) return exact[0];
      const displayExact = answers.find(player => normalized(player.name) === needle);
      if (displayExact) return displayExact;
      const surnameMatches = answers.filter(player => player.searchName.split(" ").at(-1) === needle);
      return surnameMatches.length === 1 ? surnameMatches[0] : null;
    }

    function resetSuggestions() {
      state.suggestions = [];
      state.suggestionIndex = -1;
      state.chosenPlayerId = null;
      ui.suggestions.replaceChildren();
      ui.suggestions.hidden = true;
      ui.input.setAttribute("aria-expanded", "false");
      ui.input.removeAttribute("aria-activedescendant");
    }

    function hideSuggestions() {
      state.suggestionIndex = -1;
      ui.suggestions.hidden = true;
      ui.input.setAttribute("aria-expanded", "false");
      ui.input.removeAttribute("aria-activedescendant");
    }

    function suggestionRank(searchName, needle) {
      if (searchName === needle) return 0;
      if (searchName.startsWith(needle)) return 1;
      if (searchName.split(" ").some(word => word.startsWith(needle))) return 2;
      return searchName.includes(needle) ? 3 : -1;
    }

    function renderSuggestions(value) {
      const needle = normalized(value);
      if (!needle) return resetSuggestions();
      const buckets = [[], [], [], []];
      state.players.forEach(player => {
        const rank = suggestionRank(player.searchName, needle);
        if (rank >= 0) buckets[rank].push(player);
      });
      state.suggestions = buckets.flat().slice(0, 5);
      state.suggestionIndex = -1;
      ui.suggestions.replaceChildren();

      state.suggestions.forEach((player, index) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "suggestion";
        option.id = `answer-option-${index}`;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");

        const name = document.createElement("span");
        name.className = "suggestion-name notranslate";
        name.setAttribute("translate", "no");
        name.textContent = player.name;
        option.append(name);
        option.addEventListener("mousedown", event => event.preventDefault());
        option.addEventListener("click", () => chooseSuggestion(index));
        ui.suggestions.appendChild(option);
      });

      const hasResults = state.suggestions.length > 0;
      ui.suggestions.hidden = !hasResults;
      ui.input.setAttribute("aria-expanded", String(hasResults));
    }

    function setSuggestionIndex(index) {
      if (!state.suggestions.length) return;
      const length = state.suggestions.length;
      state.suggestionIndex = (index + length) % length;
      [...ui.suggestions.children].forEach((option, optionIndex) => {
        const active = optionIndex === state.suggestionIndex;
        option.classList.toggle("active", active);
        option.setAttribute("aria-selected", String(active));
      });
      const active = ui.suggestions.children[state.suggestionIndex];
      ui.input.setAttribute("aria-activedescendant", active.id);
    }

    function chooseSuggestion(index) {
      const player = state.suggestions[index];
      if (!player) return;
      ui.input.value = player.name;
      state.chosenPlayerId = player.id;
      hideSuggestions();
      ui.error.textContent = "";
      ui.input.focus();
    }

    function commitCorrectMove(index, answer, playedBy, remote = false, nextDeadline = null) {
      const answerName = typeof answer === "string" ? answer : answer.name;
      const daily = state.session.playMode === "daily";
      playSound("correctMove");
      if (daily) state.daily.attempts[index] = true;
      state.cells[index] = {mark: playedBy, player: answerName};
      state.lastMove = index;
      renderBoard();
      clearTimeout(moveAnimationTimer);
      moveAnimationTimer = setTimeout(() => {
        if (state.lastMove !== index) return;
        state.lastMove = null;
        ui.board.querySelector(`[data-index="${index}"]`)?.classList.remove("just-played");
      }, 950);
      toast(t("game.correct", {name: answerName}), "good");
      if (daily) {
        state.selected = null;
        finishDailyIfNeeded();
        return;
      }
      const sharedDeadline = nextDeadline || (state.session.playMode === "private" ? Date.now() + 15_000 : null);
      if (!remote) broadcastGameEvent({kind: "answer", index, mark: playedBy, player: answerName, deadline: sharedDeadline});
      if (!finishIfNeeded()) switchTurn(sharedDeadline);
    }

    function commitFailedMove(index, playedBy, value, remote = false, nextDeadline = null, timedOut = false) {
      if (state.session.playMode === "daily") {
        playSound("wrongMove");
        state.daily.wrongCount += 1;
        state.selected = null;
        toast(t("daily.missed"), "bad");
        persistDailySnapshot();
        renderTurn();
        showWrongFeedback(index);
        return;
      }
      const sharedDeadline = nextDeadline || (state.session.playMode === "private" ? Date.now() + 15_000 : null);
      playSound(timedOut ? "timeout" : "wrongMove");
      if (!remote) broadcastGameEvent({kind: "pass", index, mark: playedBy, player: "", deadline: sharedDeadline, timeout: timedOut});
      switchTurn(sharedDeadline);
      showWrongFeedback(index);
      ui.turnHint.textContent = t("game.wrong", {name: playerName(playedBy)});
      toast(value ? t("game.notFound", {value}) : t("game.pass", {name: playerName(playedBy)}), "bad");
    }

    function submitAnswer(event) {
      event.preventDefault();
      const value = clean(ui.input.value);
      if (!value) {
        ui.error.textContent = t("game.emptyAnswer");
        ui.input.focus();
        return;
      }
      const index = state.selected;
      if (index === null || state.cells[index] || state.gameOver) return closeDialog();
      const row = state.rows[Math.floor(index / 3)];
      const col = state.cols[index % 3];
      const answers = state.pairPlayers.get(pairKey(row, col)) || [];
      const answer = state.chosenPlayerId
        ? answers.find(player => player.id === state.chosenPlayerId) || null
        : findAnswer(value, answers);
      const playedBy = state.current;
      closeDialog();

      if (state.session.playMode === "ranked") {
        sendSocket({type: "ranked_answer", match_id: state.session.matchId, index, player_id: answer?.id || null});
        toast(t("game.submitted"), "note");
        return;
      }

      if (answer) {
        commitCorrectMove(index, answer, playedBy);
      } else {
        commitFailedMove(index, playedBy, value);
      }
    }

    function switchTurn(deadline = null) {
      state.current = state.current === "X" ? "O" : "X";
      renderTurn();
      renderBoard();
      startTurnTimer(deadline);
      scheduleBotTurn();
    }

    function showWrongFeedback(index) {
      const square = ui.board.querySelector(`[data-index="${index}"]`);
      if (!square) return;
      square.classList.remove("wrong-flash");
      square.querySelector(".invalid-burst")?.remove();
      void square.offsetWidth;
      square.classList.add("wrong-flash");
      const burst = document.createElement("span");
      burst.className = "invalid-burst";
      burst.setAttribute("aria-hidden", "true");
      burst.innerHTML = `<b>${escapeHtml(t("game.invalid"))}</b>`;
      square.appendChild(burst);
      setTimeout(() => {
        square.classList.remove("wrong-flash");
        burst.remove();
      }, 760);
    }

    function showWinCelebration(line, mark) {
      const first = ui.board.querySelector(`[data-index="${line[0]}"]`);
      const last = ui.board.querySelector(`[data-index="${line.at(-1)}"]`);
      if (!first || !last) return;
      const boardRect = ui.board.getBoundingClientRect();
      const firstRect = first.getBoundingClientRect();
      const lastRect = last.getBoundingClientRect();
      const x1 = firstRect.left - boardRect.left + firstRect.width / 2;
      const y1 = firstRect.top - boardRect.top + firstRect.height / 2;
      const x2 = lastRect.left - boardRect.left + lastRect.width / 2;
      const y2 = lastRect.top - boardRect.top + lastRect.height / 2;

      const namespace = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(namespace, "svg");
      svg.classList.add("win-line", mark.toLowerCase());
      svg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      const stroke = document.createElementNS(namespace, "line");
      stroke.setAttribute("x1", x1);
      stroke.setAttribute("y1", y1);
      stroke.setAttribute("x2", x2);
      stroke.setAttribute("y2", y2);
      stroke.setAttribute("pathLength", "1");
      svg.appendChild(stroke);
      ui.board.appendChild(svg);
      scheduleResultDialog(mark, 850);
    }

    function closeResultDialog() {
      clearTimeout(resultTimer);
      document.body.classList.remove("goal-active");
      ui.resultDialog.classList.remove("letters-active", "is-loss", "is-daily");
      if (ui.resultDialog.open) ui.resultDialog.close();
    }

    const SHARE_SITE_URL = "https://www.hattriko.com";
    const DAILY_SHARE_SITE_URL = "https://hattriko.com";

    function resultShareOutcome() {
      const winnerMark = state.session.lastWinnerMark;
      if (!winnerMark) return t("share.draw");
      if (["bot", "private", "ranked"].includes(state.session.playMode)) {
        return winnerMark === state.session.localMark ? t("share.won") : t("share.lost");
      }
      return t("share.localWinner", {name: playerName(winnerMark)});
    }

    function resultEmojiGrid() {
      if (state.session.playMode === "daily") {
        const symbols = state.daily.attempts.map(attempt => attempt === true ? "🟩" : "⬛");
        return [symbols.slice(0, 3), symbols.slice(3, 6), symbols.slice(6, 9)]
          .map(row => row.join("")).join("\n");
      }
      const symbols = state.cells.map(cell => cell?.mark === "X" ? "🔴" : cell?.mark === "O" ? "⚪" : "⬛");
      return [symbols.slice(0, 3), symbols.slice(3, 6), symbols.slice(6, 9)]
        .map(row => row.join(" ")).join("\n");
    }

    function buildResultShareText() {
      if (state.session.playMode === "daily") {
        return [
          t("daily.shareHeading", {day: state.daily.dayNumber}),
          t("daily.shareScore", {score: dailyScore(), wrong: dailyWrongCount()}),
          resultEmojiGrid(),
          `${t("daily.shareCta")} ${DAILY_SHARE_SITE_URL}`
        ].join("\n");
      }
      return [
        t("share.heading"),
        "",
        t("share.score", {result: resultShareOutcome()}),
        "",
        resultEmojiGrid(),
        "",
        `${t("share.cta")} ${SHARE_SITE_URL}`
      ].join("\n");
    }

    function renderResultShare() {
      if (!ui.resultShare) return;
      const daily = state.session.playMode === "daily";
      ui.resultShareTitle.textContent = t(daily ? "daily.shareTitle" : "share.title");
      ui.copyResultLabel.textContent = t(daily ? "daily.shareButton" : "share.copy");
      ui.shareWhatsappBtn.hidden = daily;
      ui.shareXBtn.hidden = daily;
      ui.shareTelegramBtn.hidden = daily;
      if (daily) {
        ui.resultShareScore.textContent = t("daily.shareScore", {score: dailyScore(), wrong: dailyWrongCount()});
        ui.resultEmojiGrid.textContent = resultEmojiGrid();
        ui.challengeFriendBtn.hidden = true;
        return;
      }
      ui.resultShareScore.textContent = t("share.score", {result: resultShareOutcome()});
      ui.resultEmojiGrid.textContent = resultEmojiGrid();
      const privateRoom = state.session.playMode === "private" && Boolean(state.session.roomCode);
      ui.challengeFriendBtn.hidden = !privateRoom;
    }

    async function copyText(value) {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value);
          return true;
        }
      } catch (_) {}
      try {
        const area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand("copy");
        area.remove();
        return copied;
      } catch (_) {
        return false;
      }
    }

    function openShareWindow(url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }

    function showResultShareToast(message) {
      clearTimeout(resultShareToastTimer);
      ui.resultShareToast.textContent = message;
      resultShareToastTimer = setTimeout(() => {
        ui.resultShareToast.textContent = "";
      }, 2000);
    }

    function shareResultVia(network) {
      const text = buildResultShareText();
      const encodedText = encodeURIComponent(text);
      const urls = {
        whatsapp: `https://api.whatsapp.com/send?text=${encodedText}`,
        x: `https://twitter.com/intent/tweet?text=${encodedText}`,
        telegram: `https://t.me/share/url?url=${encodeURIComponent(SHARE_SITE_URL)}&text=${encodedText}`
      };
      if (urls[network]) openShareWindow(urls[network]);
    }

    async function copyResultSummary() {
      if (state.session.playMode === "daily") return shareDailyResult();
      if (await copyText(buildResultShareText())) {
        showResultShareToast(t("share.copied"));
        toast(t("share.copied"), "good", 2000);
      } else {
        showResultShareToast(t("errors.generic"));
        toast(t("errors.generic"), "bad", 2500);
      }
    }

    async function shareDailyResult() {
      const text = buildResultShareText();
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({title: t("daily.shareHeading", {day: state.daily.dayNumber}), text});
          showResultShareToast(t("daily.shared"));
          toast(t("daily.shared"), "good", 2000);
          return;
        } catch (error) {
          if (error?.name === "AbortError") return;
        }
      }
      if (await copyText(text)) {
        showResultShareToast(t("daily.copied"));
        toast(t("daily.copied"), "good", 2000);
      } else {
        showResultShareToast(t("errors.generic"));
        toast(t("errors.generic"), "bad", 2500);
      }
    }

    function roomInviteUrl() {
      if (state.session.inviteUrl) return state.session.inviteUrl;
      const code = clean(state.session.roomCode);
      if (!code) return "";
      const url = new URL(location.href);
      url.search = `?room=${encodeURIComponent(code)}`;
      return url.href;
    }

    async function challengeFriend() {
      const inviteUrl = roomInviteUrl();
      if (!inviteUrl) return;
      const message = t("share.challengeMessage", {url: inviteUrl});
      // Open synchronously from the click handler so popup blockers do not
      // prevent the WhatsApp hand-off while the clipboard promise resolves.
      openShareWindow(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`);
      if (await copyText(inviteUrl)) {
        showResultShareToast(t("share.challengeCopied"));
        toast(t("share.challengeCopied"), "good", 2000);
      }
    }

    function showVictoryOverlay(winnerName) {
      const mark = state.session.lastWinnerMark || Object.keys(playerLabels).find(key => playerLabels[key] === winnerName) || null;
      const hasWinner = Boolean(winnerName);
      const hasLocalPerspective = ["bot", "private", "ranked"].includes(state.session.playMode);
      const isLoss = Boolean(hasWinner && hasLocalPerspective && mark && mark !== state.session.localMark);
      const resultWord = isLoss ? t("game.offside") : t("game.goal");
      const letters = Array.from(resultWord);

      ui.resultDialog.classList.remove("is-daily");
      ui.resultDialog.classList.toggle("is-draw", !hasWinner);
      ui.resultDialog.classList.toggle("is-loss", isLoss);
      ui.resultDialog.classList.remove("letters-active");
      document.body.classList.toggle("goal-active", hasWinner);
      ui.resultDialog.style.setProperty("--result-color", mark === "X" ? "#ef4444" : "#f8fafc");
      ui.resultSymbol.innerHTML = hasWinner ? goalBallVisual() : '<span class="result-draw">=</span>';
      ui.goalWord.setAttribute("aria-label", resultWord);
      ui.goalWord.replaceChildren(...letters.map((letter, index) => {
        const span = document.createElement("span");
        span.textContent = letter;
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--letter-delay", `${((index + 1) * .05).toFixed(2)}s`);
        return span;
      }));
      ui.resultTitle.textContent = hasWinner ? t("game.won", {name: winnerName}) : t("game.gameOverDraw");
      ui.resultCopy.textContent = state.session.resultReason || (hasWinner ? t("game.triple") : t("game.boardFull"));
      clearTimeout(resultShareToastTimer);
      ui.resultShareToast.textContent = "";
      renderResultShare();

      if (!ui.resultDialog.open) ui.resultDialog.showModal();
      if (!hasWinner) return;
      if (!isLoss) playSound("goal");
      // A loss uses the same result typography and layout, but the ball and
      // letter-reveal celebration are intentionally kept static.
      if (isLoss) return;

      const runner = ui.resultSymbol.querySelector(".goal-ball-runner");
      const revealLetters = () => ui.resultDialog.classList.add("letters-active");
      const onTravelEnd = event => {
        if (event.target !== runner || event.animationName !== "ballTravel") return;
        runner.removeEventListener("animationend", onTravelEnd);
        revealLetters();
      };
      runner.addEventListener("animationend", onTravelEnd);
      requestAnimationFrame(() => {
        const target = ui.resultSymbol.getBoundingClientRect();
        ui.resultDialog.style.setProperty("--goal-ball-target-x", `${target.left + target.width / 2}px`);
        ui.resultDialog.style.setProperty("--goal-ball-target-y", `${target.top + target.height / 2}px`);
        runner.classList.add("is-ready");
      });
    }

    function scheduleResultDialog(mark, delay = 0) {
      clearTimeout(resultTimer);
      resultTimer = setTimeout(() => showVictoryOverlay(mark ? playerName(mark) : null), delay);
    }

    function finishIfNeeded() {
      const line = wins.find(indices => {
        const marks = indices.map(index => state.cells[index]?.mark);
        return marks[0] && marks.every(mark => mark === marks[0]);
      });
      if (line) {
        state.gameOver = true;
        stopTurnTimer();
        state.session.resultReason = "";
        state.session.lastWinnerMark = state.current;
        state.score[state.current] += 1;
        renderBoard();
        line.forEach(index => ui.board.querySelector(`[data-index="${index}"]`)?.classList.add("win"));
        showWinCelebration(line, state.current);
        ui.turnTitle.textContent = t("game.winner", {name: playerName(state.current)});
        ui.turnHint.textContent = t("game.tripleShort");
        renderTurn();
        toast(t("game.winner", {name: playerName(state.current)}), "good", 3600);
        return true;
      }
      if (state.cells.every(Boolean)) {
        state.gameOver = true;
        stopTurnTimer();
        state.session.resultReason = "";
        state.session.lastWinnerMark = null;
        renderBoard();
        ui.turnMark.textContent = "=";
        ui.turnTitle.textContent = t("game.draw");
        ui.turnHint.textContent = t("game.boardFull");
        scheduleResultDialog(null, 240);
        toast(t("game.matchDraw"), "note");
        return true;
      }
      return false;
    }

    function setDataset(raw, teamRaw = []) {
      const players = validatePlayers(raw);
      const teams = validateTeams(teamRaw);
      indexData(players, teams);
      state.round = 0;
      state.score = {X: 0, O: 0};
      renderMode();
      syncModeUrl();
      newGame(false);
    }

    function showDatasetError(error) {
      const message = t("game.dataError", {error: error.message});
      ui.board.innerHTML = `<div class="loading">${escapeHtml(message)}<br>${escapeHtml(t("game.localHttp"))}</div>`;
      toast(message, "bad", 5200);
    }

    async function loadDefaultData() {
      try {
        const [playerResponse, teamResponse] = await Promise.all([
          fetch("./players.json"),
          fetch("./teams.json")
        ]);
        if (!playerResponse.ok) throw new Error(`players.json HTTP ${playerResponse.status}`);
        if (!teamResponse.ok) throw new Error(`teams.json HTTP ${teamResponse.status}`);
        const [players, teams] = await Promise.all([playerResponse.json(), teamResponse.json()]);
        setDataset(players, teams);
      } catch (error) {
        showDatasetError(error);
      }
    }

    function setFormStatus(element, message = "", good = false) {
      element.textContent = message;
      element.classList.toggle("good", good);
    }

    function initializeCookieConsent() {
      let accepted = false;
      try {
        accepted = localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted";
      } catch (_) {}
      ui.cookieBanner.hidden = accepted;
      document.body.classList.toggle("cookie-notice-visible", !accepted);
    }

    function acceptCookieConsent() {
      try {
        localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
      } catch (_) {}
      ui.cookieBanner.hidden = true;
      document.body.classList.remove("cookie-notice-visible");
    }

    function authInitials(name = "Misafir") {
      return clean(name).slice(0, 2).toLocaleUpperCase("tr-TR") || "M";
    }

    function renderAccount() {
      const user = state.auth.user;
      ui.accountAvatar.textContent = user ? authInitials(user.username) : "M";
      ui.accountName.textContent = user?.username || t("account.guest");
      ui.accountHint.textContent = user ? `🏆 ${user.elo_rating} ELO` : "";
      ui.identityChip.setAttribute("aria-label", user ? `${user.username}, ${user.elo_rating} ELO` : t("account.guestPlayer"));
      ui.identityChip.classList.toggle("signed-in", Boolean(user));
      ui.accountBtn.hidden = Boolean(user);
      ui.headerLogoutBtn.hidden = !user;
      if (user) {
        ui.profileAvatar.textContent = authInitials(user.username);
        ui.profileName.textContent = user.username;
        ui.profileEmail.textContent = user.email;
        ui.profileElo.textContent = user.elo_rating;
      }
    }

    function updateUIForLoggedInUser() {
      state.auth.user = currentUserProfile;
      renderAccount();
    }

    function showAuthPane(name) {
      const profile = name === "profile";
      ui.authTabs.hidden = profile || name === "verify";
      ui.loginForm.hidden = name !== "login";
      ui.registerForm.hidden = name !== "register";
      ui.verifyForm.hidden = name !== "verify";
      ui.profilePane.hidden = !profile;
      ui.authTabButtons.forEach(button => button.classList.toggle("active", button.dataset.authTab === name));
      const titles = {login: t("auth.login"), register: t("auth.register"), verify: t("auth.verifyTitle"), profile: t("auth.profile")};
      ui.authTitle.textContent = titles[name] || titles.login;
      if (name === "login") requestAnimationFrame(() => ui.loginIdentifier.focus());
      if (name === "register") requestAnimationFrame(() => ui.registerUsername.focus());
      if (name === "verify") requestAnimationFrame(() => ui.verifyEmail.focus());
    }

    function openAuth(tab = "login") {
      if (state.session.queueActive) return;
      closeDialog();
      showAuthPane(tab === "profile" && state.auth.user ? "profile" : tab);
      if (!ui.authDialog.open) ui.authDialog.showModal();
      if (state.auth.user) loadProfileCompetition().catch(error => toast(error.message, "bad", 4200));
    }

    function closeAuth() {
      if (ui.authDialog.open) ui.authDialog.close();
    }

    function requireSupabase() {
      if (!supabase) throw new Error(t("errors.supabaseClient"));
      return supabase;
    }

    async function openLeaderboard() {
      if (state.session.queueActive) return;
      closeDialog();
      ui.leaderboardBody.innerHTML = `<tr><td class="leaderboard-empty" colspan="4">${escapeHtml(t("ranked.loading"))}</td></tr>`;
      setFormStatus(ui.leaderboardStatus);
      if (!ui.leaderboardDialog.open) ui.leaderboardDialog.showModal();
      try {
        const {data, error} = await requireSupabase().rpc("get_ranked_leaderboard", {p_limit: 50});
        if (error) throw new Error(authErrorMessage(error, t("errors.eloLeaderboard")));
        const rows = Array.isArray(data) ? data : [];
        ui.leaderboardBody.innerHTML = rows.length ? rows.map(row => {
          const current = currentUserProfile && clean(row.username) === clean(currentUserProfile.username);
          return `<tr${current ? ' class="is-current"' : ""}>
            <td class="leaderboard-rank">${Number(row.rank_position || 0)}</td>
            <td>${escapeHtml(row.username)}</td>
            <td class="leaderboard-elo">${Number(row.elo_rating || 0)}</td>
            <td>${Number(row.wins || 0)} / ${Number(row.losses || 0)}</td>
          </tr>`;
        }).join("") : `<tr><td class="leaderboard-empty" colspan="4">${escapeHtml(t("leaderboard.empty"))}</td></tr>`;
      } catch (error) {
        ui.leaderboardBody.innerHTML = `<tr><td class="leaderboard-empty" colspan="4">${escapeHtml(t("leaderboard.unavailable"))}</td></tr>`;
        setFormStatus(ui.leaderboardStatus, error.message);
      }
    }

    async function loadProfileCompetition() {
      if (!currentUserProfile) return;
      const client = requireSupabase();
      const [statsResponse, historyResponse] = await Promise.all([
        client.rpc("get_my_ranked_stats"),
        client.rpc("get_my_ranked_history", {p_limit: 10})
      ]);
      if (statsResponse.error) throw new Error(authErrorMessage(statsResponse.error, t("errors.rankedStats")));
      if (historyResponse.error) throw new Error(authErrorMessage(historyResponse.error, t("errors.matchHistory")));
      const stats = Array.isArray(statsResponse.data) ? statsResponse.data[0] : statsResponse.data;
      ui.profilePlayed.textContent = Number(stats?.matches_played || 0);
      ui.profileWins.textContent = Number(stats?.wins || 0);
      ui.profileLosses.textContent = Number(stats?.losses || 0);
      ui.profileWinRate.textContent = `%${Number(stats?.win_rate || 0).toLocaleString(currentLanguage === "en" ? "en-US" : "tr-TR")}`;
      const history = Array.isArray(historyResponse.data) ? historyResponse.data : [];
      ui.profileMatchHistory.innerHTML = history.length ? history.map(match => {
        const delta = Number(match.rating_delta || 0);
        const date = new Date(match.played_at).toLocaleString(currentLanguage === "en" ? "en-US" : "tr-TR", {dateStyle: "short", timeStyle: "short"});
        return `<div class="history-row" title="${escapeHtml(date)}">
          <span class="history-result ${match.is_winner ? "win" : "loss"}">${match.is_winner ? t("history.win") : t("history.loss")}</span>
          <span class="history-opponent notranslate" translate="no">${escapeHtml(match.opponent_username || t("history.opponent"))}</span>
          <span class="history-delta ${delta >= 0 ? "positive" : "negative"}">${delta > 0 ? "+" : ""}${delta}</span>
        </div>`;
      }).join("") : `<p>${escapeHtml(t("stats.noMatches"))}</p>`;
    }

    function authErrorMessage(error, fallback = t("errors.generic")) {
      const message = clean(error?.message || error?.error_description || "");
      const lowered = message.toLocaleLowerCase("tr-TR");
      if (error?.code === "PGRST205" || lowered.includes("profiles") && lowered.includes("schema cache")) {
        return t("auth.profilesMissing");
      }
      if (error?.code === "PGRST202" && lowered.includes("delete_own_account")) {
        return t("auth.deleteFunctionMissing");
      }
      if (lowered.includes("invalid login credentials")) return t("auth.invalidCredentials");
      if (lowered.includes("email not confirmed")) return t("auth.emailNotConfirmed");
      if (lowered.includes("user already registered")) return t("auth.alreadyRegistered");
      if (lowered.includes("rate limit")) return t("auth.rateLimit");
      return message || fallback;
    }

    function authRedirectUrl() {
      return new URL(location.pathname, location.origin).href;
    }

    async function registerUser(username, email, password, passwordConfirm, legalAccepted = false) {
      const client = requireSupabase();
      const cleanUsername = clean(username);
      const cleanEmail = clean(email).toLocaleLowerCase("tr-TR");
      if (!legalAccepted) throw new Error(t("auth.legalRequired"));
      if (password !== passwordConfirm) throw new Error(t("auth.passwordsMismatch"));
      if (password.length < 8) throw new Error(t("auth.passwordMin"));
      if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(cleanUsername)) {
        throw new Error(t("auth.usernameInvalid"));
      }

      const {data: usernameAvailable, error: lookupError} = await client
        .rpc("is_username_available", {p_username: cleanUsername});
      if (lookupError) throw new Error(authErrorMessage(lookupError));
      if (!usernameAvailable) throw new Error(t("auth.usernameTaken"));

      const {data, error} = await client.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            username: cleanUsername,
            age_over_13: true,
            terms_accepted_at: new Date().toISOString(),
            terms_version: "2026-08-25-v2",
            privacy_version: "2026-08-25-v2"
          },
          emailRedirectTo: authRedirectUrl()
        }
      });
      if (error) throw new Error(authErrorMessage(error, t("errors.signup")));
      return data;
    }

    async function loginUser(identifier, password) {
      const client = requireSupabase();
      let targetEmail = clean(identifier).toLocaleLowerCase("tr-TR");
      if (!targetEmail.includes("@")) {
        const {data: profileEmail, error: profileError} = await client
          .rpc("resolve_login_email", {p_username: targetEmail});
        if (profileError) throw new Error(authErrorMessage(profileError, t("errors.usernameLookup")));
        if (!profileEmail) throw new Error(t("auth.usernameMissing"));
        targetEmail = profileEmail;
      }

      const {data, error} = await client.auth.signInWithPassword({email: targetEmail, password});
      if (error) throw new Error(authErrorMessage(error, t("errors.login")));
      state.auth.session = data.session;
      await fetchUserProfile(data.user.id);
      return data;
    }

    async function fetchUserProfile(userId) {
      const client = requireSupabase();
      const {data, error} = await client
        .from("profiles")
        .select("id, username, email, elo_rating, created_at")
        .eq("id", userId)
        .single();
      if (error) throw new Error(authErrorMessage(error, t("errors.profile")));
      currentUserProfile = {...data, elo_rating: Number(data.elo_rating ?? 1000)};
      updateUIForLoggedInUser();
      if (recoveredEloUserId !== userId) {
        recoveredEloUserId = userId;
        recoverPendingEloClaims().catch(error => {
          recoveredEloUserId = null;
          console.warn("Bekleyen ELO sonuçları alınamadı:", error.message);
        });
      }
      return currentUserProfile;
    }

    async function recoverPendingEloClaims() {
      if (!currentUserProfile) return {matchesApplied: 0, pointChange: 0};
      const client = requireSupabase();
      const {data, error} = await client.rpc("apply_pending_match_elos");
      if (error) throw new Error(authErrorMessage(error, t("errors.pendingElo")));
      const result = Array.isArray(data) ? data[0] : data;
      const matchesApplied = Number(result?.matches_applied ?? 0);
      const pointChange = Number(result?.point_change ?? 0);
      if (result) currentUserProfile.elo_rating = Number(result.new_elo ?? currentUserProfile.elo_rating);
      updateUIForLoggedInUser();
      if (matchesApplied > 0) {
        toast(t("auth.eloApplied", {count: matchesApplied, delta: `${pointChange > 0 ? "+" : ""}${pointChange}`}), pointChange >= 0 ? "good" : "bad", 5200);
      }
      return {matchesApplied, pointChange, newElo: currentUserProfile.elo_rating};
    }

    async function deleteOwnAccount() {
      if (!currentUserProfile) return;
      const confirmed = window.confirm(t("auth.accountDeleteConfirm"));
      if (!confirmed) return;

      const client = requireSupabase();
      ui.deleteAccountBtn.disabled = true;
      setFormStatus(ui.deleteAccountStatus, t("auth.accountDeleting"));
      try {
        await leaveRealtimeRoom(true);
        const {error} = await client.rpc("delete_own_account");
        if (error) throw new Error(authErrorMessage(error, t("errors.accountDelete")));

        try { await client.auth.signOut({scope: "local"}); } catch (_) {}
        state.auth.session = null;
        state.auth.user = null;
        currentUserProfile = null;
        recoveredEloUserId = null;
        reconnectSocket();
        renderAccount();
        closeAuth();
        toast(t("auth.accountDeleted"), "good", 5200);
      } catch (error) {
        setFormStatus(ui.deleteAccountStatus, error.message);
      } finally {
        ui.deleteAccountBtn.disabled = false;
      }
    }

    async function updateMatchElo(isWinner, matchId = state.session.matchId) {
      if (!currentUserProfile) throw new Error(t("errors.eloLogin"));
      if (!matchId) throw new Error(t("errors.eloMatchId"));
      const client = requireSupabase();
      const {data, error} = await client.rpc("apply_match_elo", {p_match_id: String(matchId)});
      if (error) throw new Error(authErrorMessage(error, t("errors.eloUpdate")));
      const result = Array.isArray(data) ? data[0] : data;
      if (!result) throw new Error(t("errors.eloResult"));
      const pointChange = Number(result.point_change ?? 0);
      currentUserProfile.elo_rating = Number(result.new_elo ?? currentUserProfile.elo_rating);
      updateUIForLoggedInUser();
      const expectedDirection = isWinner ? pointChange >= 0 : pointChange <= 0;
      toast(t("auth.eloUpdated", {delta: `${pointChange > 0 ? "+" : ""}${pointChange}`, elo: currentUserProfile.elo_rating}), expectedDirection && pointChange > 0 ? "good" : pointChange < 0 ? "bad" : "note", 4800);
      return {pointChange, newElo: currentUserProfile.elo_rating};
    }

    async function logoutUser() {
      const client = requireSupabase();
      await leaveRealtimeRoom(true);
      const {error} = await client.auth.signOut();
      if (error) throw new Error(authErrorMessage(error, t("errors.logout")));
      state.auth.session = null;
      state.auth.user = null;
      currentUserProfile = null;
      recoveredEloUserId = null;
      reconnectSocket();
      renderAccount();
      closeAuth();
      toast(t("auth.loggedOut"), "note");
    }

    async function restoreAuth() {
      if (!supabase) {
        renderAccount();
        return;
      }
      const {data, error} = await supabase.auth.getSession();
      if (error) throw new Error(authErrorMessage(error, t("errors.sessionInfo")));
      state.auth.session = data.session;
      if (data.session?.user) await fetchUserProfile(data.session.user.id);
      else {
        currentUserProfile = null;
        recoveredEloUserId = null;
        state.auth.user = null;
        renderAccount();
      }
    }

    function initializeSupabaseAuth() {
      if (!supabase) {
        renderAccount();
        return Promise.resolve();
      }
      supabase.auth.onAuthStateChange((event, session) => {
        state.auth.session = session;
        if (session?.access_token) Promise.resolve(supabase.realtime?.setAuth?.(session.access_token)).catch(() => {});
        if (event === "SIGNED_OUT" || !session) {
          currentUserProfile = null;
          recoveredEloUserId = null;
          state.auth.user = null;
          renderAccount();
          return;
        }
        if (["SIGNED_IN", "USER_UPDATED", "TOKEN_REFRESHED", "INITIAL_SESSION"].includes(event)) {
          setTimeout(() => fetchUserProfile(session.user.id).then(() => {
            if (event === "SIGNED_IN" && location.hash) history.replaceState(null, "", `${location.pathname}${location.search}`);
          }).catch(error => toast(error.message, "bad", 5200)), 0);
        }
      });
      return restoreAuth().catch(error => toast(error.message, "bad", 5200));
    }

    async function ensureCurrentAuthProfile() {
      if (!supabase) return false;
      await authReadyPromise;
      if (state.auth.session?.user && state.auth.user?.id === state.auth.session.user.id) return true;

      if (!state.auth.session?.user) {
        const {data, error} = await supabase.auth.getSession();
        if (error) throw new Error(authErrorMessage(error, t("errors.sessionInfo")));
        state.auth.session = data.session;
      }

      const sessionUser = state.auth.session?.user;
      if (!sessionUser) return false;
      if (!state.auth.user || state.auth.user.id !== sessionUser.id) {
        await fetchUserProfile(sessionUser.id);
      }
      return Boolean(state.auth.user);
    }

    async function submitLogin(event) {
      event.preventDefault();
      setFormStatus(ui.loginStatus);
      const identifier = clean(ui.loginIdentifier.value);
      const password = ui.loginPassword.value;
      if (!identifier || password.length < 8) return setFormStatus(ui.loginStatus, t("auth.loginMissing"));
      try {
        await loginUser(identifier, password);
        closeAuth();
        reconnectSocket();
        toast(t("auth.welcome", {name: currentUserProfile.username}), "good");
        if (state.auth.pendingIntent === "ranked") {
          state.auth.pendingIntent = null;
          startRankedFlow();
        }
      } catch (error) {
        setFormStatus(ui.loginStatus, error.message);
      }
    }

    async function submitRegister(event) {
      event.preventDefault();
      setFormStatus(ui.registerStatus);
      const username = clean(ui.registerUsername.value);
      const email = clean(ui.registerEmail.value);
      const password = ui.registerPassword.value;
      const passwordConfirm = ui.registerPasswordConfirm.value;
      if (!ui.legalConsent.checked) return setFormStatus(ui.registerStatus, t("auth.legalRequired"));
      if (password !== passwordConfirm) return setFormStatus(ui.registerStatus, t("auth.passwordsMismatch"));
      if (password.length < 8) return setFormStatus(ui.registerStatus, t("auth.passwordMin"));
      try {
        const payload = await registerUser(username, email, password, passwordConfirm, ui.legalConsent.checked);
        ui.verifyEmail.value = email;
        if (payload.session?.user) {
          state.auth.session = payload.session;
          await fetchUserProfile(payload.session.user.id);
          closeAuth();
          toast(t("auth.accountCreated"), "good");
          return;
        }
        showAuthPane("verify");
        setFormStatus(ui.verifyStatus, t("auth.verificationSent"), true);
      } catch (error) {
        setFormStatus(ui.registerStatus, error.message);
      }
    }

    async function resendVerification() {
      const email = clean(ui.verifyEmail.value);
      if (!email) return setFormStatus(ui.verifyStatus, t("auth.emailRequired"));
      try {
        const {error} = await requireSupabase().auth.resend({
          type: "signup",
          email,
          options: {emailRedirectTo: authRedirectUrl()}
        });
        if (error) throw new Error(authErrorMessage(error, t("errors.realtimeConnect")));
        setFormStatus(ui.verifyStatus, t("auth.verificationResent"), true);
      } catch (error) {
        setFormStatus(ui.verifyStatus, error.message);
      }
    }

    async function logout() {
      try {
        await logoutUser();
      } catch (error) {
        toast(error.message, "bad");
      }
    }

    function renderSessionState() {
      const session = state.session;
      const duration = durationLabels[session.playMode === "ranked" ? 15 : session.duration];
      let detail = session.playMode === "daily"
        ? `${playModeLabels.daily} · #${state.daily.dayNumber || dailyDateInfo().dayNumber}`
        : `${playModeLabels[session.playMode]} · ${duration}`;
      if (session.playMode === "bot") detail += ` · ${t(`difficulty.${session.botDifficulty}`)}`;
      ui.sessionSummary.textContent = detail;
      ui.playStateText.textContent = session.playMode === "bot" ? t("session.botCode") : session.playMode === "ranked" ? t("session.rankedCode") : session.playMode === "private" ? t("session.privateCode") : session.playMode === "daily" ? t("session.dailyCode") : t("session.localCode");
      ui.playModeButtons.forEach(button => button.classList.toggle("active", button.dataset.playMode === session.playMode));
      const queueLocked = Boolean(session.queueActive);
      [ui.identityChip, ui.accountBtn, ui.leaderboardBtn, ui.headerLogoutBtn].forEach(button => {
        if (!button) return;
        button.disabled = queueLocked;
        button.setAttribute("aria-disabled", String(queueLocked));
      });
      renderMode();
      if (typeof renderConcedeControl === "function") renderConcedeControl();
      if (typeof renderNewMatchControls === "function") renderNewMatchControls();
    }

    function focusGameTable() {
      document.querySelector(".game-card")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
    }

    function selectPlayMode(mode) {
      if (state.session.queueActive) return;
      if (mode === "daily") {
        if (state.session.playMode === "daily" && state.daily.date === dailyDateInfo().date) {
          if (state.daily.completed) showDailyResult();
          return;
        }
        return startDailyChallenge();
      }
      if (mode === "ranked") return startRankedFlow();
      if (mode === "private") {
        state.session.pendingMode = "private";
        state.session.pendingDuration = 15;
        return startSelectedMode();
      }
      state.session.pendingMode = mode;
      state.session.pendingDuration = state.session.duration || 30;
      ui.durationButtons.forEach(button => button.classList.toggle("selected", Number(button.dataset.duration) === state.session.pendingDuration));
      ui.difficultyWrap.hidden = mode !== "bot";
      ui.durationLead.textContent = t("matchSettings.durationLeadForMode", {mode: playModeLabels[mode]});
      if (!ui.durationDialog.open) ui.durationDialog.showModal();
    }

    function startSelectedMode() {
      clearNewMatchApproval();
      clearNewMatchCooldown();
      const session = state.session;
      const previousMode = session.playMode;
      session.playMode = session.pendingMode;
      session.duration = session.pendingDuration;
      session.matchId = null;
      session.opponent = null;
      session.matchReady = session.playMode !== "private";
      session.queueActive = false;
      stopRankedSearchSound();
      session.localMark = "X";
      session.concedePending = false;
      if (ui.durationDialog.open) ui.durationDialog.close();
      if (previousMode === "ranked") sendSocket({type: "cancel_queue"});
      if (session.playMode === "private") return createPrivateRoom();
      if (["private", "ranked"].includes(previousMode)) leaveRealtimeRoom(true);
      session.roomCode = null;
      session.roomHost = false;
      renderSessionState();
      renderMode();
      newGame(false);
      playMatchStartSound();
      toast(t("session.started", {mode: playModeLabels[session.playMode]}), "note");
    }

    const NEW_MATCH_APPROVAL_MS = 6_000;
    const NEW_MATCH_COOLDOWN_MS = 30_000;

    function clearNewMatchCooldown() {
      clearTimeout(newMatchCooldownTimer);
      newMatchCooldownTimer = null;
      state.session.newMatchCooldownUntil = 0;
      renderNewMatchControls();
    }

    function startNewMatchCooldown(seconds = NEW_MATCH_COOLDOWN_MS / 1000) {
      clearTimeout(newMatchCooldownTimer);
      const duration = Math.max(1, Number(seconds) || 30) * 1000;
      state.session.newMatchCooldownUntil = Date.now() + duration;
      renderNewMatchControls();
      newMatchCooldownTimer = setTimeout(() => {
        state.session.newMatchCooldownUntil = 0;
        newMatchCooldownTimer = null;
        renderNewMatchControls();
      }, duration);
    }

    function clearNewMatchApproval(closeDialog = true) {
      clearTimeout(newMatchRequestTimer);
      clearInterval(newMatchRequestTimer);
      newMatchRequestTimer = null;
      state.session.newMatchRequest = null;
      if (closeDialog && ui.newMatchRequestDialog.open) ui.newMatchRequestDialog.close();
      renderNewMatchControls();
    }

    function renderNewMatchControls() {
      const cooldownActive = Number(state.session.newMatchCooldownUntil || 0) > Date.now();
      const ranked = state.session.playMode === "ranked";
      const daily = state.session.playMode === "daily";
      const pending = Boolean(state.session.newMatchRequest) || cooldownActive || ranked || daily;
      [ui.newBtn, ui.replayBtn].forEach(button => {
        if (!button) return;
        button.disabled = pending;
        button.hidden = ranked || daily;
        button.setAttribute("aria-disabled", String(pending));
      });
    }

    function canConcedeMatch() {
      if (state.gameOver || state.session.concedePending) return false;
      if (state.session.playMode === "ranked") {
        return Boolean(state.session.matchId && state.session.matchReady);
      }
      return state.session.playMode === "private"
        && Boolean(state.session.roomCode && state.session.opponent && state.session.matchReady);
    }

    function renderConcedeControl() {
      if (!ui.concedeBtn) return;
      const available = canConcedeMatch();
      ui.concedeBtn.hidden = !available;
      ui.concedeBtn.disabled = Boolean(state.session.concedePending);
      ui.concedeBtn.setAttribute("aria-disabled", String(state.session.concedePending));
    }

    function requestConcede() {
      if (!canConcedeMatch()) {
        toast(t("concede.unavailable"), "note");
        return;
      }
      if (!ui.concedeDialog.open) ui.concedeDialog.showModal();
    }

    function cancelConcede() {
      if (ui.concedeDialog.open) ui.concedeDialog.close();
    }

    function confirmConcede() {
      if (!canConcedeMatch()) return cancelConcede();
      const privateMatch = state.session.playMode === "private";
      state.session.concedePending = true;
      renderConcedeControl();
      cancelConcede();
      const sent = sendSocket(privateMatch
        ? {type: "private_concede"}
        : {type: "ranked_concede", match_id: state.session.matchId});
      if (sent) return;
      state.session.concedePending = false;
      renderConcedeControl();
      toast(t("errors.realtimeSend"), "bad");
    }

    function renderNewMatchRequestPrompt() {
      const request = state.session.newMatchRequest;
      if (!request || request.direction !== "incoming") return;
      const seconds = Math.max(0, Math.ceil((request.expiresAt - Date.now()) / 1000));
      ui.newMatchRequestCopy.textContent = t("newMatch.incoming", {name: request.requester, seconds});
      if (seconds <= 0) {
        clearNewMatchApproval();
        startNewMatchCooldown();
        toast(t("newMatch.expired"), "note");
      }
    }

    function setNewMatchApproval(request) {
      clearInterval(newMatchRequestTimer);
      const expiresAt = Number(request?.expiresAt) || Date.now() + NEW_MATCH_APPROVAL_MS;
      state.session.newMatchRequest = {...request, expiresAt};
      renderNewMatchControls();
      const expireLocally = () => {
        if (state.session.newMatchRequest?.id !== request.id) return;
        clearNewMatchApproval();
        startNewMatchCooldown();
        toast(t("newMatch.expired"), "note");
      };
      if (request.direction === "incoming") {
        renderNewMatchRequestPrompt();
        if (!ui.newMatchRequestDialog.open) ui.newMatchRequestDialog.showModal();
        newMatchRequestTimer = setInterval(renderNewMatchRequestPrompt, 500);
      } else {
        newMatchRequestTimer = setTimeout(expireLocally, Math.max(0, expiresAt - Date.now()));
      }
    }

    function requestOnlineNewMatch() {
      const session = state.session;
      if (session.newMatchRequest) {
        toast(t("newMatch.pending"), "note");
        return;
      }
      const privateMatch = session.playMode === "private" && session.roomCode && session.opponent;
      const rankedMatch = session.playMode === "ranked" && session.matchId && !state.gameOver;
      if (!privateMatch && !rankedMatch) {
        toast(t("newMatch.unavailable"), "note");
        return;
      }
      const requestId = globalThis.crypto?.randomUUID?.() || `rematch-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const protocol = privateMatch ? "private" : "ranked";
      setNewMatchApproval({id: requestId, direction: "outgoing", protocol, expiresAt: Date.now() + NEW_MATCH_APPROVAL_MS});
      const sent = sendSocket({
        type: protocol === "private" ? "private_new_match_request" : "ranked_new_match_request",
        request_id: requestId,
        ...(protocol === "ranked" ? {match_id: session.matchId} : {})
      });
      if (!sent) {
        clearNewMatchApproval();
        toast(t("newMatch.sendFailed"), "bad");
        return;
      }
      toast(t("newMatch.sent", {seconds: 6}), "note", 4200);
    }

    function respondToNewMatchRequest(accepted) {
      const request = state.session.newMatchRequest;
      if (!request || request.direction !== "incoming") return;
      if (ui.newMatchRequestDialog.open) ui.newMatchRequestDialog.close();
      setNewMatchApproval({...request, direction: "responding"});
      const sent = sendSocket({
        type: request.protocol === "private" ? "private_new_match_response" : "ranked_new_match_response",
        request_id: request.id,
        accepted: Boolean(accepted),
        ...(request.protocol === "ranked" ? {match_id: state.session.matchId} : {})
      });
      if (!sent) {
        clearNewMatchApproval(false);
        toast(t("newMatch.sendFailed"), "bad");
      }
    }

    function requestNewMatch() {
      if (state.session.playMode === "daily") {
        if (state.daily.completed) showDailyResult();
        else toast(t("daily.noReplay"), "note");
        return;
      }
      if (state.session.playMode === "ranked") {
        toast(t("ranked.noNewMatch"), "note");
        return;
      }
      const cooldownRemaining = Math.ceil((Number(state.session.newMatchCooldownUntil || 0) - Date.now()) / 1000);
      if (cooldownRemaining > 0) {
        toast(t("newMatch.cooldown", {seconds: cooldownRemaining}), "note");
        return;
      }
      const onlineWithOpponent = state.session.playMode === "private"
        ? Boolean(state.session.roomCode && state.session.opponent)
        : Boolean(state.session.matchId && !state.gameOver);
      if (["private", "ranked"].includes(state.session.playMode) && onlineWithOpponent) {
        return requestOnlineNewMatch();
      }
      if (state.session.playMode === "ranked") {
        closeResultDialog();
        return startRankedFlow();
      }
      if (state.session.playMode === "private" && !state.session.roomHost) {
        closeResultDialog();
        toast(t("room.waitingOwner"), "note");
        return;
      }
      newGame(true);
      playMatchStartSound();
    }

    function returnToMainMenu() {
      // Sonuçtan çıkarken yeni bir günlük/base oyun tahtası kurma. Kullanıcı
      // doğrudan herkesin mod seçtiği ana lobiye döner.
      closeResultDialog();
      clearNewMatchApproval();
      if (state.session.queueActive) sendSocket({type: "cancel_queue"});
      state.session.queueActive = false;
      state.session.concedePending = false;
      stopRankedSearchSound();
      if (["private", "ranked"].includes(state.session.playMode)) {
        void leaveRealtimeRoom(false).catch(() => {});
      }
      const menuUrl = new URL(window.location.href);
      menuUrl.searchParams.delete("room");
      window.history.replaceState(null, "", menuUrl);
      renderSessionState();

      document.querySelector(".play-lobby")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
      toast(t("room.menuReturned"), "note");
    }

    function stopTurnTimer() {
      clearInterval(turnTimerId);
      turnTimerId = null;
      state.session.turnDeadline = 0;
      stopSound("countdown");
    }

    function startTurnTimer(deadline = null) {
      stopTurnTimer();
      if (state.gameOver) return;
      const online = ["private", "ranked"].includes(state.session.playMode);
      if (
        (state.session.playMode === "private" && !state.session.matchReady)
        || (state.session.playMode === "ranked" && state.session.queueActive)
      ) {
        ui.turnTimer.textContent = "—";
        ui.turnTimer.classList.remove("danger");
        return;
      }
      const seconds = online ? 15 : state.session.duration;
      if (!seconds) {
        ui.turnTimer.textContent = "∞";
        ui.turnTimer.classList.remove("danger");
        return;
      }
      const token = ++state.session.turnToken;
      const suppliedDeadline = Number(deadline);
      let countdownStarted = false;
      state.session.turnDeadline = Number.isFinite(suppliedDeadline) && suppliedDeadline > Date.now()
        ? suppliedDeadline
        : Date.now() + seconds * 1000;
      const tick = () => {
        if (token !== state.session.turnToken || state.gameOver) return stopTurnTimer();
        const remaining = Math.max(0, Math.ceil((state.session.turnDeadline - Date.now()) / 1000));
        ui.turnTimer.textContent = `${remaining}s`;
        ui.turnTimer.classList.toggle("danger", remaining <= 5);
        if (remaining > 0 && remaining <= 5 && !countdownStarted) {
          countdownStarted = true;
          playSound("countdown");
        }
        if (remaining <= 0) handleTurnTimeout(token);
      };
      tick();
      turnTimerId = setInterval(tick, 250);
    }

    function handleTurnTimeout(token) {
      if (token !== state.session.turnToken || state.gameOver) return;
      if (!isHumanTurn() && state.session.playMode !== "local") {
        stopTurnTimer();
        return;
      }
      const playedBy = state.current;
      const index = state.selected ?? state.cells.findIndex(cell => !cell);
      closeDialog();
      stopTurnTimer();
      if (state.session.playMode === "ranked") {
        sendSocket({type: "ranked_answer", match_id: state.session.matchId, index, player_id: null});
        return;
      }
      commitFailedMove(index, playedBy, t("rankedFlow.timeout"), false, null, true);
    }

    const BOT_ACCURACY = {easy: 1 / 3, medium: 1 / 2, hard: 4 / 5};

    function chooseBotIndex(mark = botSymbol()) {
      const openCells = state.cells.map((cell, index) => cell ? -1 : index).filter(index => index >= 0);
      if (!openCells.length) return -1;
      const opponent = mark === "X" ? "O" : "X";
      const completingMove = targetMark => wins.find(line => {
        const marks = line.map(index => state.cells[index]?.mark || null);
        return marks.filter(value => value === targetMark).length === 2
          && marks.filter(value => value === null).length === 1;
      });
      const ownWin = completingMove(mark);
      if (ownWin) return ownWin.find(index => !state.cells[index]);
      const forcedBlock = completingMove(opponent);
      if (forcedBlock) return forcedBlock.find(index => !state.cells[index]);

      const preference = [4, 0, 2, 6, 8, 1, 3, 5, 7];
      let bestIndex = openCells[0];
      let bestScore = -Infinity;
      for (const index of preference.filter(position => openCells.includes(position))) {
        let score = index === 4 ? 5 : [0, 2, 6, 8].includes(index) ? 2 : 0;
        for (const line of wins.filter(indices => indices.includes(index))) {
          const otherMarks = line.filter(position => position !== index).map(position => state.cells[position]?.mark || null);
          if (otherMarks.includes(opponent)) continue;
          const ownCount = otherMarks.filter(value => value === mark).length;
          score += ownCount === 1 ? 12 : 3;
        }
        if (score > bestScore) {
          bestScore = score;
          bestIndex = index;
        }
      }
      return bestIndex;
    }

    function scheduleBotTurn() {
      clearTimeout(botTimer);
      const mark = botSymbol();
      if (state.gameOver || state.session.playMode !== "bot" || state.current !== mark) return;
      const token = state.session.turnToken;
      botTimer = setTimeout(() => {
        if (state.gameOver || state.current !== mark || token !== state.session.turnToken) return;
        const index = chooseBotIndex(mark);
        if (index < 0) return;
        const row = state.rows[Math.floor(index / 3)];
        const col = state.cols[index % 3];
        const answers = state.pairPlayers.get(pairKey(row, col)) || [];
        const success = answers.length && Math.random() < BOT_ACCURACY[state.session.botDifficulty];
        if (success) commitCorrectMove(index, answers[Math.floor(Math.random() * answers.length)], mark);
        else commitFailedMove(index, mark, t("game.botPassed"));
      }, 650);
    }

    function sendSocket(payload) {
      const socket = state.network.socket;
      if (!socket || socket.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify(payload));
      return true;
    }

    function rejectSocketAuthentication(error) {
      const pending = state.network.authenticating;
      if (!pending) return false;
      clearTimeout(pending.timeout);
      state.network.authenticating = null;
      pending.reject(error);
      return true;
    }

    function resolveSocketAuthentication() {
      const pending = state.network.authenticating;
      const userId = pending?.userId || state.auth.session?.user?.id || null;
      state.network.authenticatedUserId = userId;
      if (!pending) return;
      clearTimeout(pending.timeout);
      state.network.authenticating = null;
      pending.resolve(pending.socket);
    }

    function authenticateSocket(socket = state.network.socket) {
      const accessToken = state.auth.session?.access_token;
      const userId = state.auth.session?.user?.id;
      if (!socket || socket.readyState !== WebSocket.OPEN || !accessToken || !userId) {
        return Promise.reject(new Error(t("errors.sessionInfo")));
      }
      if (state.network.authenticatedUserId === userId) return Promise.resolve(socket);
      const active = state.network.authenticating;
      if (active?.socket === socket && active.userId === userId) return active.promise;
      if (active) rejectSocketAuthentication(new Error(t("network.disconnected")));

      let resolveAuthentication;
      let rejectAuthentication;
      const promise = new Promise((resolve, reject) => {
        resolveAuthentication = resolve;
        rejectAuthentication = reject;
      });
      const timeout = setTimeout(() => {
        if (state.network.authenticating?.promise !== promise) return;
        state.network.authenticating = null;
        rejectAuthentication(new Error(t("errors.realtimeConnect")));
      }, 12_000);
      state.network.authenticating = {
        socket, userId, promise, timeout,
        resolve: resolveAuthentication,
        reject: rejectAuthentication
      };
      socket.send(JSON.stringify({
        type: "authenticate",
        token: accessToken,
        resume_match_id: state.session.playMode === "ranked" ? state.session.matchId : null
      }));
      return promise;
    }

    function reconnectSocket() {
      const socket = state.network.socket;
      clearTimeout(state.network.reconnectTimer);
      state.network.reconnectTimer = null;
      state.network.reconnectAttempts = 0;
      rejectSocketAuthentication(new Error(t("network.disconnected")));
      state.network.authenticatedUserId = null;
      if (socket) socket.close(1000, "Oturum yenilendi");
      state.network.socket = null;
      state.network.connecting = null;
      state.network.status = "offline";
    }

    function scheduleRankedReconnect() {
      if (
        state.network.reconnectTimer
        || state.session.playMode !== "ranked"
        || !state.session.matchId
        || state.gameOver
      ) return;
      const delay = Math.min(750 * (2 ** state.network.reconnectAttempts), 4_000);
      state.network.reconnectAttempts += 1;
      ui.turnHint.textContent = t("network.reconnecting", {attempt: state.network.reconnectAttempts});
      state.network.reconnectTimer = setTimeout(() => {
        state.network.reconnectTimer = null;
        ensureSocket().then(authenticateSocket).catch(() => scheduleRankedReconnect());
      }, delay);
    }

    function scheduleRankedQueueReconnect() {
      if (
        state.network.reconnectTimer
        || state.session.playMode !== "ranked"
        || !state.session.queueActive
        || state.session.matchId
      ) return;
      const delay = Math.min(750 * (2 ** state.network.reconnectAttempts), 4_000);
      state.network.reconnectAttempts += 1;
      ui.queueText.textContent = t("network.reconnecting", {attempt: state.network.reconnectAttempts});
      state.network.reconnectTimer = setTimeout(() => {
        state.network.reconnectTimer = null;
        ensureSocket().then(authenticateSocket).then(() => {
          if (state.session.queueActive && state.session.playMode === "ranked") {
            sendSocket({type: "queue_ranked", league_mode: state.mode});
          }
        }).catch(() => scheduleRankedQueueReconnect());
      }, delay);
    }

    function ensureSocket() {
      if (state.network.socket?.readyState === WebSocket.OPEN) return Promise.resolve(state.network.socket);
      if (state.network.connecting) return state.network.connecting;
      state.network.connecting = new Promise((resolve, reject) => {
        const protocol = location.protocol === "https:" ? "wss:" : "ws:";
        const socket = new WebSocket(`${protocol}//${location.host}/ws`);
        state.network.socket = socket;
        state.network.status = "connecting";
        socket.addEventListener("open", () => {
          state.network.status = "online";
          state.network.connecting = null;
          state.network.reconnectAttempts = 0;
          if (state.auth.session?.access_token) authenticateSocket(socket).catch(() => {});
          resolve(socket);
        }, {once: true});
        socket.addEventListener("message", event => {
          try { handleSocketMessage(JSON.parse(event.data)); }
          catch (_) { toast(t("errors.realtimeMessage"), "bad"); }
        });
        socket.addEventListener("close", () => {
          if (state.network.socket !== socket) return;
          state.network.status = "offline";
          state.network.socket = null;
          state.network.connecting = null;
          if (state.network.authenticating?.socket === socket) {
            rejectSocketAuthentication(new Error(t("network.disconnected")));
          }
          state.network.authenticatedUserId = null;
          if (state.session.playMode === "ranked" && state.session.matchId && !state.gameOver) {
            scheduleRankedReconnect();
          } else if (state.session.playMode === "ranked" && state.session.queueActive) {
            scheduleRankedQueueReconnect();
          } else if (state.session.playMode === "private" && !state.gameOver) {
            ui.turnHint.textContent = t("network.disconnected");
          }
        });
        socket.addEventListener("error", () => {
          if (state.network.socket !== socket) return;
          state.network.connecting = null;
          reject(new Error(t("errors.realtimeConnect")));
        }, {once: true});
      });
      return state.network.connecting;
    }

    function realtimeEventId(prefix = "event") {
      const realtime = state.network.realtime;
      realtime.eventCounter += 1;
      return `${prefix}-${realtime.clientId}-${Date.now()}-${realtime.eventCounter}`;
    }

    function rememberRealtimeEvent(eventId) {
      if (!eventId) return true;
      const seen = state.network.realtime.seenEvents;
      if (seen.has(eventId)) return false;
      seen.add(eventId);
      if (seen.size > 96) seen.delete(seen.values().next().value);
      return true;
    }

    function realtimePayload(message) {
      return message?.payload && typeof message.payload === "object" ? message.payload : message;
    }

    function sendRealtime(event, payload = {}) {
      const realtime = state.network.realtime;
      if (!realtime.channel || realtime.status !== "subscribed") return false;
      const envelope = {
        ...payload,
        room_id: realtime.roomId,
        event_id: payload.event_id || realtimeEventId(event),
        sent_at: Date.now()
      };
      Promise.resolve(realtime.channel.send({type: "broadcast", event, payload: envelope}))
        .then(status => {
          if (status && !["ok", "timed out"].includes(String(status).toLowerCase())) {
            console.warn("Supabase Broadcast durumu:", status);
          }
        })
        .catch(() => toast(t("errors.realtimeSend"), "bad", 3600));
      return true;
    }

    function finishOnlineForfeit(localWon, reason = t("network.pageLeft")) {
      if (state.gameOver || !["private", "ranked"].includes(state.session.playMode)) return;
      state.session.concedePending = false;
      const winnerMark = localWon ? state.session.localMark : (state.session.localMark === "X" ? "O" : "X");
      state.gameOver = true;
      state.session.lastWinnerMark = winnerMark;
      state.session.resultReason = reason;
      state.score[winnerMark] += 1;
      closeDialog();
      stopTurnTimer();
      renderBoard();
      renderTurn();
      ui.turnTitle.textContent = t("network.forfeitTitle", {name: playerName(winnerMark)});
      ui.turnHint.textContent = reason;
      renderConcedeControl();
      scheduleResultDialog(winnerMark, 220);
      toast(t(localWon ? "network.forfeitWin" : "network.forfeitLoss", {reason}), localWon ? "good" : "bad", 5200);
    }

    function handleRealtimeMatchEnd(message) {
      const payload = realtimePayload(message);
      if (!payload || payload.match_id && payload.match_id !== state.session.matchId) return;
      if (payload.result === "draw") {
        if (state.gameOver) return;
        state.gameOver = true;
        state.session.lastWinnerMark = null;
        state.session.resultReason = payload.reason || t("rankedFlow.draw");
        stopTurnTimer();
        renderBoard();
        scheduleResultDialog(null, 180);
        return;
      }
      if (payload.winner_mark && !state.gameOver) {
        const localWon = payload.winner_mark === state.session.localMark;
        finishOnlineForfeit(
          localWon,
          payload.reason_code === "concede"
            ? t(localWon ? "concede.opponentReason" : "concede.selfReason")
            : payload.reason || t("network.pageLeft")
        );
      }
    }

    function handleRealtimePresenceJoin(message) {
      const realtime = state.network.realtime;
      const presences = message?.newPresences || [];
      const opponentJoined = presences.some(item => item?.client_id && item.client_id !== realtime.clientId);
      if (!opponentJoined) return;
      clearTimeout(realtime.leaveTimer);
      realtime.peerSeen = true;
      if (state.session.playMode === "private" && state.session.roomHost) {
        setTimeout(broadcastBoardSync, 80);
      }
    }

    function handleRealtimePresenceSync() {
      const realtime = state.network.realtime;
      const presenceState = realtime.channel?.presenceState?.() || {};
      const opponentPresent = Object.values(presenceState)
        .flat()
        .some(item => item?.client_id && item.client_id !== realtime.clientId);
      if (!opponentPresent) return;
      const wasSeen = realtime.peerSeen;
      clearTimeout(realtime.leaveTimer);
      realtime.peerSeen = true;
      if (!wasSeen && state.session.playMode === "private" && state.session.roomHost) {
        setTimeout(broadcastBoardSync, 80);
      }
    }

    function handleRealtimePresenceLeave(message) {
      const realtime = state.network.realtime;
      if (realtime.leaving || !realtime.peerSeen || state.gameOver) return;
      const presences = message?.leftPresences || [];
      const opponentLeft = presences.some(item => item?.client_id && item.client_id !== realtime.clientId);
      if (!opponentLeft) return;
      clearTimeout(realtime.leaveTimer);
      realtime.leaveTimer = setTimeout(() => finishOnlineForfeit(true, t("network.disconnected")), 900);
    }

    async function leaveRealtimeRoom(notifyPeer = false) {
      const realtime = state.network.realtime;
      const channel = realtime.channel;
      if (!channel) return;
      realtime.leaving = true;
      clearTimeout(realtime.leaveTimer);
      if (notifyPeer && realtime.peerSeen && !state.gameOver && realtime.status === "subscribed") {
        sendRealtime("player_left", {reason: t("network.pageLeft")});
        await new Promise(resolve => setTimeout(resolve, 80));
      }
      try { await channel.untrack?.(); } catch (_) {}
      try { await supabase?.removeChannel?.(channel); } catch (_) {}
      realtime.channel = null;
      realtime.roomId = null;
      realtime.topic = null;
      realtime.status = "idle";
      realtime.peerSeen = false;
      realtime.leaving = false;
      realtime.seenEvents = new Set();
    }

    async function joinRealtimeRoom(roomId, privateChannel = false) {
      const client = requireSupabase();
      const realtime = state.network.realtime;
      const normalizedRoomId = clean(roomId).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 128);
      if (!normalizedRoomId) throw new Error(t("errors.realtimeRoom"));
      if (realtime.roomId === normalizedRoomId && realtime.status === "subscribed") return realtime.channel;
      await leaveRealtimeRoom(false);
      if (typeof client.channel !== "function") {
        realtime.status = "fallback";
        return null;
      }
      if (privateChannel && state.auth.session?.access_token) {
        await Promise.resolve(client.realtime?.setAuth?.(state.auth.session.access_token));
      }

      const topic = `room_${normalizedRoomId}`;
      const channel = client.channel(topic, {
        config: {
          private: Boolean(privateChannel),
          broadcast: {self: false, ack: true},
          presence: {key: realtime.clientId}
        }
      });
      realtime.channel = channel;
      realtime.roomId = normalizedRoomId;
      realtime.topic = topic;
      realtime.status = "connecting";
      realtime.peerSeen = false;
      realtime.seenEvents = new Set();

      channel
        .on("broadcast", {event: "move"}, message => {
          const payload = realtimePayload(message);
          if (!payload) return;
          if (state.session.playMode === "ranked") applyRankedMove(payload);
          else if (rememberRealtimeEvent(payload.event_id)) applyRemoteMove(payload);
        })
        .on("broadcast", {event: "board_sync"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id)) return;
          applyNetworkBoard(payload, state.session.playMode === "ranked" ? t("session.ranked") : t("session.private"));
        })
        .on("broadcast", {event: "turn_sync"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id) || payload.current !== state.current) return;
          startTurnTimer(payload.deadline);
        })
        .on("broadcast", {event: "mode_change"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id)) return;
          handlePrivateModeControl(payload);
        })
        .on("broadcast", {event: "match_end"}, handleRealtimeMatchEnd)
        .on("broadcast", {event: "player_left"}, message => {
          const payload = realtimePayload(message);
          if (!payload || !rememberRealtimeEvent(payload.event_id)) return;
          finishOnlineForfeit(true, payload.reason || t("network.pageLeft"));
        })
        .on("presence", {event: "sync"}, handleRealtimePresenceSync)
        .on("presence", {event: "join"}, handleRealtimePresenceJoin)
        .on("presence", {event: "leave"}, handleRealtimePresenceLeave);

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          if (realtime.channel !== channel || realtime.status === "subscribed") return;
          realtime.status = "error";
          reject(new Error(t("errors.realtimeRoomConnect")));
        }, 8_000);
        channel.subscribe(async (status, error) => {
          if (realtime.channel !== channel) return;
          if (status === "SUBSCRIBED") {
            clearTimeout(timeout);
            realtime.status = "subscribed";
            try {
              await channel.track({
                client_id: realtime.clientId,
                username: state.auth.user?.username || t("account.guest"),
                mark: state.session.localMark,
                joined_at: new Date().toISOString()
              });
            } catch (_) {}
            resolve(channel);
          } else if (["CHANNEL_ERROR", "TIMED_OUT"].includes(status)) {
            clearTimeout(timeout);
            realtime.status = "error";
            reject(new Error(error?.message || t("errors.realtimeClosed")));
          } else if (status === "CLOSED") {
            realtime.status = "closed";
          }
        });
      });
    }

    function renderRoomLink() {
      ui.roomLink.textContent = state.session.linkVisible ? state.session.inviteUrl : "••••••••";
      ui.toggleRoomLinkBtn.textContent = state.session.linkVisible ? "◌" : "◉";
      ui.toggleRoomLinkBtn.setAttribute("aria-label", state.session.linkVisible ? t("room.linkHide") : t("room.linkShow"));
      ui.challengeRoomBtn.hidden = !state.session.roomCode;
    }

    async function createPrivateRoom() {
      clearNewMatchApproval();
      await leaveRealtimeRoom(true);
      pendingOutgoingModeChange = null;
      pendingIncomingModeChange = null;
      state.session.roomHost = true;
      state.session.localMark = "X";
      state.session.duration = 15;
      state.session.roomCode = null;
      state.session.inviteUrl = "";
      state.session.linkVisible = false;
      state.session.matchReady = false;
      renderSessionState();
      newGame(false);
      ui.roomStatus.textContent = t("room.creating");
      renderRoomLink();
      if (!ui.roomDialog.open) ui.roomDialog.showModal();
      try {
        await ensureSocket();
        sendSocket({type: "create_room", duration: 15});
      } catch (error) {
        ui.roomStatus.textContent = error.message;
      }
    }

    async function joinPrivateRoom(code) {
      clearNewMatchApproval();
      await leaveRealtimeRoom(true);
      pendingOutgoingModeChange = null;
      pendingIncomingModeChange = null;
      state.session.playMode = "private";
      state.session.duration = 15;
      state.session.roomHost = false;
      state.session.localMark = "O";
      state.session.roomCode = clean(code).toUpperCase();
      state.session.inviteUrl = location.href;
      state.session.linkVisible = false;
      state.session.matchReady = false;
      renderSessionState();
      startTurnTimer();
      ui.roomStatus.textContent = t("room.connecting");
      renderRoomLink();
      // A guest arriving through an invite should enter the game immediately,
      // rather than being stopped by the host's invite dialog.
      focusGameTable();
      try {
        await ensureSocket();
        sendSocket({type: "join_room", code: state.session.roomCode});
      } catch (error) {
        ui.roomStatus.textContent = error.message;
      }
    }

    async function copyRoomLink() {
      if (!state.session.inviteUrl) return;
      if (await copyText(state.session.inviteUrl)) toast(t("room.inviteCopied"), "good");
      else toast(t("errors.generic"), "bad");
    }

    function broadcastBoardSync() {
      if (state.session.playMode !== "private" || !state.session.roomHost || !state.session.roomCode || !state.rows.length) return;
      const payload = {
        kind: "board_sync", mode: state.mode, rows: state.rows, cols: state.cols,
        cells: state.cells, round: state.round, current: state.current,
        deadline: state.session.turnDeadline,
        event_id: realtimeEventId("board")
      };
      sendRealtime("board_sync", payload);
      sendSocket({type: "room_move", payload});
    }

    function sendPrivateModeControl(payload) {
      if (state.session.playMode !== "private" || !state.session.roomCode) return false;
      const control = {...payload, event_id: realtimeEventId("mode")};
      const realtimeSent = sendRealtime("mode_change", control);
      const socketSent = sendSocket({type: "room_move", payload: control});
      return realtimeSent || socketSent;
    }

    function requestPrivateModeChange(mode) {
      if (pendingOutgoingModeChange) {
        toast(t("modeChange.waiting"), "note");
        return;
      }
      const requestId = globalThis.crypto?.randomUUID?.() || `mode-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      pendingOutgoingModeChange = {id: requestId, mode};
      if (!sendPrivateModeControl({kind: "mode_change_request", request_id: requestId, mode})) {
        pendingOutgoingModeChange = null;
        toast(t("modeChange.sendFailed"), "bad");
        return;
      }
      toast(t("modeChange.approval", {mode: modeLabels[mode]}), "note", 4200);
    }

    function handlePrivateModeControl(payload) {
      if (state.session.playMode !== "private") return;
      const mode = String(payload?.mode || "");
      if (!Object.hasOwn(modeLabels, mode)) return;

      if (payload.kind === "mode_change_request") {
        const requestId = String(payload.request_id || "");
        if (!requestId || mode === state.mode) return;
        pendingIncomingModeChange = {id: requestId, mode};
        ui.modeChangeCopy.textContent = t("modeChange.incoming", {mode: modeLabels[mode]});
        if (!ui.modeChangeDialog.open) ui.modeChangeDialog.showModal();
        return;
      }

      if (payload.kind !== "mode_change_response" || !pendingOutgoingModeChange) return;
      if (String(payload.request_id || "") !== pendingOutgoingModeChange.id) return;
      const request = pendingOutgoingModeChange;
      pendingOutgoingModeChange = null;
      if (!payload.accepted) {
        toast(t("modeChange.rejected", {mode: modeLabels[request.mode]}), "note");
        return;
      }
      if (state.session.roomHost && !payload.host_applies) {
        applyMode(request.mode, false);
      }
      toast(t("modeChange.accepted", {mode: modeLabels[request.mode]}), "good");
    }

    function respondToPrivateModeChange(accepted) {
      const request = pendingIncomingModeChange;
      if (!request) return;
      pendingIncomingModeChange = null;
      if (ui.modeChangeDialog.open) ui.modeChangeDialog.close();
      const hostApplies = Boolean(accepted && state.session.roomHost);
      sendPrivateModeControl({
        kind: "mode_change_response",
        request_id: request.id,
        mode: request.mode,
        accepted: Boolean(accepted),
        host_applies: hostApplies
      });
      if (!accepted) {
        toast(t("modeChange.reject"), "note");
        return;
      }
      if (hostApplies) applyMode(request.mode, false);
      toast(t("modeChange.confirmed", {mode: modeLabels[request.mode]}), "good");
    }

    function broadcastGameEvent(payload) {
      if (state.session.playMode !== "private" || !state.session.matchReady) return;
      const index = Number(payload.index);
      const move = {
        ...payload,
        event_id: payload.event_id || realtimeEventId("move"),
        row: Number.isInteger(index) && index >= 0 ? Math.floor(index / 3) : -1,
        col: Number.isInteger(index) && index >= 0 ? index % 3 : -1,
        symbol: payload.mark,
        next_symbol: payload.mark === "X" ? "O" : "X"
      };
      sendRealtime("move", move);
      sendRealtime("turn_sync", {
        current: move.next_symbol,
        deadline: move.deadline,
        event_id: `${move.event_id}:turn`
      });
      sendSocket({type: "room_move", payload: move});
    }

    function applyNetworkBoard(board, source = "Online") {
      if (!board?.rows?.length || !board?.cols?.length) return;
      closeResultDialog();
      stopTurnTimer();
      if (state.session.playMode === "private" && state.session.opponent) {
        // Receiving the canonical board completes the guest hand-off and
        // prevents moves against the pre-lobby local board.
        state.session.matchReady = true;
      }
      if (Object.hasOwn(modeLabels, board.mode) && board.mode !== state.mode) {
        state.mode = board.mode;
        renderMode();
        syncModeUrl();
      }
      state.rows = board.rows;
      state.cols = board.cols;
      state.cells = Array.isArray(board.cells) && board.cells.length === 9
        ? board.cells.map(move => move && ["X", "O"].includes(move.mark) ? {mark: move.mark, player: clean(move.player)} : null)
        : Array(9).fill(null);
      state.current = board.current || "X";
      state.selected = null;
      state.gameOver = false;
      state.lastMove = null;
      state.round = Number(board.round || state.round + 1);
      ui.round.textContent = `${t("game.round", {round: String(state.round).padStart(2, "0"), mode: modeLabels[state.mode]})} · ${source}`;
      renderBoard();
      renderTurn();
      renderSessionState();
      if (state.session.playMode !== "private" || state.session.matchReady) startTurnTimer(board.deadline);
    }

    function applyRemoteMove(payload) {
      const mark = payload?.symbol || payload?.mark;
      const derivedIndex = Number.isInteger(Number(payload?.row)) && Number.isInteger(Number(payload?.col))
        ? Number(payload.row) * 3 + Number(payload.col)
        : Number(payload?.index);
      if (!payload || state.gameOver || mark !== state.current || !Number.isInteger(derivedIndex) || derivedIndex < 0 || derivedIndex > 8) return;
      if (payload.kind === "answer" && !state.cells[derivedIndex]) {
        commitCorrectMove(derivedIndex, clean(payload.player), mark, true, payload.deadline);
      } else if (payload.kind === "pass") {
        commitFailedMove(derivedIndex, mark, payload.timeout ? t("rankedFlow.opponentTimeout") : t("rankedFlow.opponentPassed"), true, payload.deadline, Boolean(payload.timeout));
      }
    }

    function applyRankedMove(message) {
      if (message.match_id !== state.session.matchId || state.gameOver) return;
      if (message.event_id && !rememberRealtimeEvent(message.event_id)) return;
      const index = Number.isInteger(Number(message.row)) && Number.isInteger(Number(message.col))
        ? Number(message.row) * 3 + Number(message.col)
        : Number(message.index);
      const mark = message.symbol || message.mark;
      if (message.correct) commitCorrectMove(index, clean(message.player), mark, true, message.deadline);
      else commitFailedMove(index, mark, message.timeout ? t("rankedFlow.timeout") : t("rankedFlow.invalidAnswer"), true, message.deadline, Boolean(message.timeout));
    }

    function handleNewMatchApprovalMessage(message) {
      const type = String(message.type || "");
      const protocol = type.startsWith("private_") ? "private" : "ranked";
      const isRanked = protocol === "ranked";
      if (isRanked && message.match_id !== state.session.matchId) return;

      if (type.endsWith("_request")) {
        if (state.session.newMatchRequest?.id === message.request_id) return;
        setNewMatchApproval({
          id: String(message.request_id || ""),
          direction: "incoming",
          protocol,
          requester: message.requester || t("player.opponent"),
          expiresAt: Number(message.expires_at) || Date.now() + NEW_MATCH_APPROVAL_MS
        });
        return;
      }
      if (type.endsWith("_request_sent")) {
        const current = state.session.newMatchRequest;
        if (current?.id === message.request_id) {
          setNewMatchApproval({...current, expiresAt: Number(message.expires_at) || current.expiresAt});
        }
        return;
      }
      if (type.endsWith("_rejected")) {
        clearNewMatchApproval();
        startNewMatchCooldown();
        toast(t("newMatch.rejected"), "note");
        return;
      }
      if (type.endsWith("_expired")) {
        clearNewMatchApproval();
        startNewMatchCooldown();
        toast(t("newMatch.expired"), "note");
        return;
      }
      if (!type.endsWith("_started")) return;

      clearNewMatchApproval();
      startNewMatchCooldown();
      closeResultDialog();
      if (protocol === "private") {
        if (state.session.roomHost) newGame(false);
      } else {
        state.session.resultReason = "";
        state.session.lastWinnerMark = null;
        applyNetworkBoard({...message.board, deadline: message.deadline}, t("session.ranked"));
      }
      playMatchStartSound();
      toast(t("newMatch.accepted"), "good");
    }

    function handleSocketMessage(message) {
      if (!message || typeof message !== "object") return;
      if (message.type === "auth_ok") {
        resolveSocketAuthentication();
      } else if (message.type === "private_concede_result") {
        clearNewMatchApproval();
        state.session.concedePending = false;
        finishOnlineForfeit(
          message.result === "win",
          message.conceded ? t("concede.selfReason") : t("concede.opponentReason")
        );
      } else if (/^(private|ranked)_new_match_/.test(String(message.type || ""))) {
        handleNewMatchApprovalMessage(message);
      } else if (message.type === "room_created") {
        state.session.roomCode = message.code;
        const url = new URL(location.href);
        url.searchParams.set("room", message.code);
        state.session.inviteUrl = url.href;
        ui.roomStatus.textContent = t("room.ready", {code: message.code});
        renderRoomLink();
        joinRealtimeRoom(message.code, false).catch(error => {
          ui.roomStatus.textContent = `${error.message}${t("network.websocketFallback")}`;
        });
      } else if (message.type === "room_ready") {
        state.session.concedePending = false;
        state.session.duration = 15;
        const opponentName = message.opponent || t("player.opponent");
        state.session.opponent = {username: opponentName};
        // The host already owns the canonical board. A guest becomes ready
        // only after receiving that board via board_sync.
        state.session.matchReady = Boolean(state.session.roomHost);
        ui.roomStatus.textContent = t("room.joined", {name: opponentName});
        renderBoard();
        renderTurn();
        renderSessionState();
        if (ui.roomDialog.open) ui.roomDialog.close();
        focusGameTable();
        // The timer is deliberately started only after the room has two
        // members. Guests receive the host's exact deadline via board_sync.
        if (state.session.roomHost && !state.gameOver) startTurnTimer();
        playMatchStartSound();
        joinRealtimeRoom(message.code || state.session.roomCode, false)
          .then(() => { if (state.session.roomHost) broadcastBoardSync(); })
          .catch(() => { if (state.session.roomHost) broadcastBoardSync(); });
        toast(t("room.friendJoined"), "good");
      } else if (message.type === "room_move") {
        const payload = message.payload;
        if (payload?.event_id && !rememberRealtimeEvent(payload.event_id)) return;
        if (payload?.kind === "mode_change_request" || payload?.kind === "mode_change_response") {
          handlePrivateModeControl(payload);
        } else if (payload?.kind === "board_sync") {
          applyNetworkBoard(payload, t("session.private"));
        } else {
          applyRemoteMove(payload);
        }
      } else if (message.type === "room_peer_left") {
        clearNewMatchApproval();
        ui.roomStatus.textContent = message.message;
        finishOnlineForfeit(true, message.message || t("network.pageLeft"));
      } else if (message.type === "queue_status") {
        if (state.session.playMode !== "ranked" || !state.session.queueActive) return;
        startRankedSearchSound();
        ui.queueText.textContent = message.message || t("ranked.searching");
        if (state.session.playMode === "ranked" && !ui.queueDialog.open) ui.queueDialog.showModal();
      } else if (["match_found", "match_resumed"].includes(message.type)) {
        clearNewMatchApproval();
        state.session.concedePending = false;
        state.session.playMode = "ranked";
        state.session.duration = 15;
        state.session.queueActive = false;
        stopRankedSearchSound();
        state.session.matchReady = true;
        state.session.matchId = message.match_id;
        state.session.eloSettled = false;
        state.session.localMark = message.side === "A" ? "X" : "O";
        state.session.opponent = message.opponent;
        if (Object.hasOwn(modeLabels, message.league_mode) && message.league_mode !== state.mode) {
          state.mode = message.league_mode;
          renderMode();
          syncModeUrl();
        }
        if (ui.queueDialog.open) ui.queueDialog.close();
        renderSessionState();
        applyNetworkBoard({...message.board, deadline: message.deadline}, t("session.ranked"));
        if (message.type === "match_found") playMatchStartSound();
        joinRealtimeRoom(message.room_id || message.match_id, message.realtime_private !== false)
          .catch(error => toast(`${error.message}${t("network.websocketUsingFallback")}`, "note", 4200));
        toast(
          message.type === "match_resumed"
            ? t("rankedFlow.resumed", {name: message.opponent.username})
            : t("rankedFlow.matched", {name: message.opponent.username}),
          "good"
        );
      } else if (message.type === "ranked_session_lost") {
        if (message.match_id !== state.session.matchId) return;
        clearNewMatchApproval();
        stopTurnTimer();
        state.session.queueActive = false;
        state.session.concedePending = false;
        stopRankedSearchSound();
        state.session.matchReady = false;
        state.gameOver = true;
        state.session.matchId = null;
        state.session.resultReason = message.message;
        renderBoard();
        renderTurn();
        ui.turnTitle.textContent = t("network.rankedCancelled");
        ui.turnHint.textContent = t("network.rankedCancelledHint");
        toast(message.message, "note", 6200);
      } else if (message.type === "ranked_move") {
        applyRankedMove(message);
      } else if (message.type === "ranked_result") {
        clearNewMatchApproval();
        state.session.concedePending = false;
        if (!state.gameOver && ["win", "loss"].includes(message.result)) {
          finishOnlineForfeit(
            message.result === "win",
            message.reason_code === "concede"
              ? t(message.result === "win" ? "concede.opponentReason" : "concede.selfReason")
              : message.reason || t("rankedFlow.onlineComplete")
          );
        }
        if (message.result === "draw") {
          toast(t("rankedFlow.draw"), "note", 4200);
        } else if (!state.session.eloSettled && ["win", "loss"].includes(message.result)) {
          state.session.eloSettled = true;
          updateMatchElo(message.result === "win", message.match_id || state.session.matchId).catch(error => {
            state.session.eloSettled = false;
            toast(error.message, "bad", 5200);
          });
        }
      } else if (message.type === "auth_required") {
        const authenticationWasPending = rejectSocketAuthentication(
          new Error(message.message || t("errors.sessionInfo"))
        );
        state.network.authenticatedUserId = null;
        state.session.queueActive = false;
        stopRankedSearchSound();
        if (ui.queueDialog.open) ui.queueDialog.close();
        renderSessionState();
        if (state.auth.session?.user) {
          // The browser still owns a Supabase session. Do not misroute a
          // signed-in player to the login form if a stale socket was rejected.
          if (!authenticationWasPending) toast(message.message || t("errors.realtimeConnect"), "bad", 5200);
        } else {
          state.auth.pendingIntent = "ranked";
          openAuth("login");
        }
      } else if (["error", "server_error", "server_config_error"].includes(message.type)) {
        if (message.code === "CONCEDE_UNAVAILABLE") {
          state.session.concedePending = false;
          renderConcedeControl();
        }
        if (state.session.playMode === "ranked" && state.session.queueActive) {
          state.session.queueActive = false;
          stopRankedSearchSound();
          if (ui.queueDialog.open) ui.queueDialog.close();
        }
        if (String(message.code || "").startsWith("NEW_MATCH_") || message.code === "RANKED_NEW_MATCH_DISABLED") {
          clearNewMatchApproval();
          if (message.code === "NEW_MATCH_REQUEST_COOLDOWN") {
            startNewMatchCooldown(message.retry_after || 30);
            toast(t("newMatch.cooldown", {seconds: message.retry_after || 30}), "note");
          }
        }
        toast(message.message || t("errors.online"), "bad", 4200);
        if (ui.roomDialog.open) ui.roomStatus.textContent = message.message;
      }
    }

    async function startRankedFlow() {
      if (state.session.playMode === "ranked" && (state.session.queueActive || state.session.matchId)) {
        if (state.session.queueActive) {
          startRankedSearchSound();
          if (!ui.queueDialog.open) ui.queueDialog.showModal();
        }
        return;
      }
      clearNewMatchApproval();
      clearNewMatchCooldown();
      let signedIn = false;
      try {
        signedIn = await ensureCurrentAuthProfile();
      } catch (error) {
        toast(error.message, "bad", 5200);
      }
      if (!signedIn) {
        // A known Supabase session means profile loading failed or is still
        // recovering; showing the login screen in that case is incorrect.
        if (state.auth.session?.user) return;
        state.auth.pendingIntent = "ranked";
        ui.authLead.textContent = t("rankedFlow.authLead");
        return openAuth("login");
      }
      if (state.network.realtime.roomId && state.network.realtime.roomId !== state.session.matchId) {
        await leaveRealtimeRoom(true);
      }
      // A stale profile/auth modal must never replace the matchmaking screen.
      closeAuth();
      closeResultDialog();
      state.session.playMode = "ranked";
      state.session.duration = 15;
      state.session.roomCode = null;
      state.session.matchId = null;
      state.session.opponent = null;
      state.session.matchReady = false;
      state.session.queueActive = true;
      state.session.concedePending = false;
      startRankedSearchSound();
      stopTurnTimer();
      ui.turnTimer.textContent = "—";
      renderSessionState();
      renderMode();
      ui.queueText.textContent = t("rankedFlow.queue", {mode: modeLabels[state.mode], elo: state.auth.user.elo_rating});
      if (!ui.queueDialog.open) ui.queueDialog.showModal();
      try {
        // A socket may have been opened as a guest before the persisted
        // Supabase session finished loading. Recreate it with the current
        // access token before sending the ranked queue request.
        reconnectSocket();
        await ensureSocket();
        await authenticateSocket();
        if (state.session.queueActive) sendSocket({type: "queue_ranked", league_mode: state.mode});
      } catch (error) {
        state.session.queueActive = false;
        stopRankedSearchSound();
        if (ui.queueDialog.open) ui.queueDialog.close();
        toast(error.message, "bad");
      }
    }

    function cancelRankedQueue() {
      state.session.queueActive = false;
      stopRankedSearchSound();
      sendSocket({type: "cancel_queue"});
      if (ui.queueDialog.open) ui.queueDialog.close();
      if (!state.session.matchId) {
        state.session.playMode = "local";
        state.session.duration = 0;
        state.session.matchReady = false;
        renderSessionState();
        renderMode();
        if (state.players.length) newGame(false);
      }
    }

    async function handleRoomInvite() {
      const code = new URL(location.href).searchParams.get("room");
      if (code) await joinPrivateRoom(code);
      else if (hasLeagueRoute) activateLeagueModeFromDaily(initialMode, false);
      else startDailyChallenge(false);
    }

    let toastTimer;
    let newMatchRequestTimer;
    let newMatchCooldownTimer;
    let moveAnimationTimer;
    let resultTimer;
    let resultShareToastTimer;
    let turnTimerId;
    let botTimer;
    function toast(message, type = "note", duration = 2500) {
      clearTimeout(toastTimer);
      ui.toast.innerHTML = `<div class="toast ${type}">${escapeHtml(message)}</div>`;
      toastTimer = setTimeout(() => { ui.toast.innerHTML = ""; }, duration);
    }

    ui.newBtn.addEventListener("click", requestNewMatch);
    ui.concedeBtn.addEventListener("click", requestConcede);
    ui.concedeCloseBtn.addEventListener("click", cancelConcede);
    ui.cancelConcedeBtn.addEventListener("click", cancelConcede);
    ui.confirmConcedeBtn.addEventListener("click", confirmConcede);
    ui.concedeDialog.addEventListener("cancel", event => { event.preventDefault(); cancelConcede(); });
    ui.concedeDialog.addEventListener("click", event => { if (event.target === ui.concedeDialog) cancelConcede(); });
    ui.brandHomeBtn.addEventListener("click", () => selectPlayMode("daily"));
    ui.replayBtn.addEventListener("click", requestNewMatch);
    ui.resultMenuBtn.addEventListener("click", returnToMainMenu);
    ui.copyResultBtn.addEventListener("click", copyResultSummary);
    ui.shareWhatsappBtn.addEventListener("click", () => shareResultVia("whatsapp"));
    ui.shareXBtn.addEventListener("click", () => shareResultVia("x"));
    ui.shareTelegramBtn.addEventListener("click", () => shareResultVia("telegram"));
    ui.challengeFriendBtn.addEventListener("click", challengeFriend);
    ui.modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));
    ui.acceptModeChangeBtn.addEventListener("click", () => respondToPrivateModeChange(true));
    ui.rejectModeChangeBtn.addEventListener("click", () => respondToPrivateModeChange(false));
    ui.acceptNewMatchBtn.addEventListener("click", () => respondToNewMatchRequest(true));
    ui.rejectNewMatchBtn.addEventListener("click", () => respondToNewMatchRequest(false));
    ui.playModeButtons.forEach(button => button.addEventListener("click", () => selectPlayMode(button.dataset.playMode)));
    ui.accountBtn.addEventListener("click", () => openAuth("login"));
    ui.identityChip.addEventListener("click", () => {
      // Never leave the ranked matchmaking screen for the profile modal while
      // the player is actively waiting in the queue.
      if (state.session.queueActive) return;
      if (state.auth.user) openAuth("profile");
    });
    ui.leaderboardBtn.addEventListener("click", openLeaderboard);
    ui.leaderboardCloseBtn.addEventListener("click", () => ui.leaderboardDialog.close());
    ui.leaderboardDialog.addEventListener("click", event => { if (event.target === ui.leaderboardDialog) ui.leaderboardDialog.close(); });
    ui.authTabButtons.forEach(button => button.addEventListener("click", () => showAuthPane(button.dataset.authTab)));
    ui.authCloseBtn.addEventListener("click", closeAuth);
    ui.loginForm.addEventListener("submit", submitLogin);
    ui.registerForm.addEventListener("submit", submitRegister);
    ui.legalConsent.addEventListener("change", () => {
      if (ui.legalConsent.checked && ui.registerStatus.textContent === t("auth.legalRequired")) {
        setFormStatus(ui.registerStatus);
      }
    });
    document.querySelectorAll("[data-legal-open]").forEach(link => link.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const legalDialog = el(link.dataset.legalOpen);
      if (legalDialog && !legalDialog.open) legalDialog.showModal();
    }));
    document.querySelectorAll("[data-legal-close]").forEach(button => button.addEventListener("click", () => {
      const legalDialog = button.closest("dialog");
      if (legalDialog?.open) legalDialog.close();
    }));
    document.querySelectorAll(".legal-dialog").forEach(legalDialog => {
      legalDialog.addEventListener("click", event => { if (event.target === legalDialog) legalDialog.close(); });
      legalDialog.addEventListener("cancel", event => { event.preventDefault(); legalDialog.close(); });
    });
    ui.resendCodeBtn.addEventListener("click", resendVerification);
    ui.backToLoginBtn.addEventListener("click", () => {
      ui.loginIdentifier.value = clean(ui.verifyEmail.value);
      showAuthPane("login");
    });
    ui.logoutBtn.addEventListener("click", logout);
    ui.headerLogoutBtn.addEventListener("click", logout);
    ui.deleteAccountBtn.addEventListener("click", deleteOwnAccount);
    ui.acceptCookieBtn.addEventListener("click", acceptCookieConsent);
    ui.soundMuteBtn.addEventListener("click", event => {
      event.stopPropagation();
      toggleSoundMute();
    });
    ui.soundExpandBtn.addEventListener("click", event => {
      event.stopPropagation();
      const open = !ui.soundControl.classList.contains("is-open");
      ui.soundControl.classList.toggle("is-open", open);
      ui.soundExpandBtn.setAttribute("aria-expanded", String(open));
      if (open) ui.soundVolumeSlider.focus({preventScroll: true});
    });
    ui.soundVolumePanel.addEventListener("click", event => event.stopPropagation());
    ui.soundVolumeSlider.addEventListener("input", event => setSoundVolume(event.currentTarget.value));
    ui.languageToggle.addEventListener("click", event => {
      event.stopPropagation();
      const open = ui.languageMenu.hidden;
      ui.languageMenu.hidden = !open;
      ui.languageToggle.setAttribute("aria-expanded", String(open));
    });
    ui.languageOptions.forEach(option => option.addEventListener("click", () => setLanguage(option.dataset.language)));
    document.addEventListener("click", event => {
      if (!ui.languagePicker.contains(event.target)) closeLanguageMenu();
      if (!ui.soundControl.contains(event.target)) closeSoundPanel();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeLanguageMenu();
        closeSoundPanel();
      }
    });
    ui.howToFloatingBtn.addEventListener("click", () => {
      const target = document.getElementById("howToCard");
      if (!target) return;
      target.scrollIntoView({behavior: "smooth", block: "center"});
      target.classList.remove("how-to-highlight");
      requestAnimationFrame(() => target.classList.add("how-to-highlight"));
      window.setTimeout(() => target.classList.remove("how-to-highlight"), 1200);
    });
    ui.onlineCounter.addEventListener("focus", () => ui.onlineTooltip.setAttribute("aria-hidden", "false"));
    ui.onlineCounter.addEventListener("blur", () => ui.onlineTooltip.setAttribute("aria-hidden", "true"));
    ui.durationButtons.forEach(button => button.addEventListener("click", () => {
      state.session.pendingDuration = Number(button.dataset.duration);
      ui.durationButtons.forEach(item => item.classList.toggle("selected", item === button));
    }));
    ui.difficultyButtons.forEach(button => button.addEventListener("click", () => {
      state.session.botDifficulty = button.dataset.difficulty;
      ui.difficultyButtons.forEach(item => item.classList.toggle("selected", item === button));
    }));
    ui.startModeBtn.addEventListener("click", startSelectedMode);
    ui.durationCloseBtn.addEventListener("click", () => ui.durationDialog.close());
    ui.roomCloseBtn.addEventListener("click", () => ui.roomDialog.close());
    ui.toggleRoomLinkBtn.addEventListener("click", () => {
      state.session.linkVisible = !state.session.linkVisible;
      renderRoomLink();
    });
    ui.copyRoomLinkBtn.addEventListener("click", copyRoomLink);
    ui.challengeRoomBtn.addEventListener("click", challengeFriend);
    ui.cancelQueueBtn.addEventListener("click", cancelRankedQueue);
    ui.form.addEventListener("submit", submitAnswer);
    ui.input.addEventListener("input", () => {
      state.chosenPlayerId = null;
      ui.error.textContent = "";
      renderSuggestions(ui.input.value);
    });
    ui.input.addEventListener("focus", () => {
      if (clean(ui.input.value) && !state.chosenPlayerId) renderSuggestions(ui.input.value);
    });
    ui.input.addEventListener("blur", () => setTimeout(() => {
      // A new cell can open the answer dialog before the previous blur timer
      // fires. Do not let that stale timer close the fresh suggestion list.
      if (document.activeElement !== ui.input) hideSuggestions();
    }, 100));
    ui.input.addEventListener("keydown", event => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (ui.suggestions.hidden) renderSuggestions(ui.input.value);
        if (!state.suggestions.length) return;
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const nextIndex = state.suggestionIndex < 0
          ? (direction > 0 ? 0 : state.suggestions.length - 1)
          : state.suggestionIndex + direction;
        setSuggestionIndex(nextIndex);
      } else if (event.key === "Enter" && !ui.suggestions.hidden && state.suggestions.length) {
        event.preventDefault();
        chooseSuggestion(state.suggestionIndex >= 0 ? state.suggestionIndex : 0);
      } else if (event.key === "Escape" && !ui.suggestions.hidden) {
        event.preventDefault();
        event.stopPropagation();
        hideSuggestions();
      }
    });
    ui.closeBtn.addEventListener("click", closeDialog);
    ui.cancelBtn.addEventListener("click", closeDialog);
    ui.dialog.addEventListener("click", event => { if (event.target === ui.dialog) closeDialog(); });
    ui.dialog.addEventListener("cancel", event => { event.preventDefault(); closeDialog(); });
    ui.resultDialog.addEventListener("cancel", event => event.preventDefault());
    ui.authDialog.addEventListener("cancel", event => { event.preventDefault(); closeAuth(); });
    ui.queueDialog.addEventListener("cancel", event => { event.preventDefault(); cancelRankedQueue(); });
    ui.modeChangeDialog.addEventListener("cancel", event => {
      event.preventDefault();
      respondToPrivateModeChange(false);
    });
    ui.newMatchRequestDialog.addEventListener("cancel", event => {
      event.preventDefault();
      respondToNewMatchRequest(false);
    });
    ui.newMatchRequestDialog.addEventListener("click", event => {
      if (event.target === ui.newMatchRequestDialog) respondToNewMatchRequest(false);
    });
    window.addEventListener("pagehide", () => {
      stopRankedSearchSound();
      if (["private", "ranked"].includes(state.session.playMode) && !state.gameOver) {
        sendRealtime("player_left", {reason: t("network.pageLeft")});
      }
    });

    applyLanguage(currentLanguage, false);
    updateSoundControl();
    updateDailyCountdown();
    window.setInterval(updateDailyCountdown, 1000);
    initializeCookieConsent();
    renderOnlineStats();
    refreshOnlineStats();
    window.setInterval(refreshOnlineStats, ONLINE_STATS_POLL_MS);
    renderAccount();
    renderSessionState();
    authReadyPromise = initializeSupabaseAuth();
    loadDefaultData().then(handleRoomInvite);
