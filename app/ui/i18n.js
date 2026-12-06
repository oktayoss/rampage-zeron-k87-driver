'use strict';
/* ================= dil ================= */
// Dil, uygulama tarafından adres satırında ?lang=tr|en olarak verilir (kurulum dili ya da Ayarlar'daki seçim).
// Tarayıcıda önizlemede ?lang yoksa tarayıcı dili kullanılır.
const LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'tr' || q === 'en') return q;
  return (navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en';
})();
const LOCALE = LANG === 'tr' ? 'tr-TR' : 'en-US';

// Anahtar: Türkçe metin. {ad} yer tutucuları t() parametreleriyle doldurulur.
const EN = {
  // --- index.html ---
  'Genel Bakış': 'Overview',
  'Klavye': 'Keyboard',
  'Makrolar': 'Macros',
  'Tuş Atama': 'Key Actions',
  'Ayarlar': 'Settings',
  'Makro motoru': 'Macro engine',
  'Etkin': 'Enabled',
  'Bağlanıyor…': 'Connecting…',
  'Pil: —': 'Battery: —',
  'Klavyenin bağlantı ve pil durumu': 'Keyboard connection and battery status',
  'Yenile': 'Refresh',
  'Bağlantı': 'Connection',
  'Durum okunuyor': 'Reading status',
  'Pil': 'Battery',
  'Bilinmiyor': 'Unknown',
  'etkin makro': 'active macros',
  'Makro ekle': 'Add macro',
  'Tuş atamaları': 'Key actions',
  'etkin atama': 'active actions',
  'Atama ekle': 'Add action',
  'Son etkinlik': 'Recent activity',
  'Bir tuşa tıklayıp makro veya atama ekle. Pencere öndeyken bastığın tuşlar haritada yanar.':
    'Click a key to add a macro or action. Keys you press light up on the map while this window is in front.',
  'Makro': 'Macro',
  'Tuş ataması': 'Key action',
  'İkisi birden': 'Both',
  "Dizilim, Rampage K87 Zeron'un Türkçe Q %75 düzenine göre çizildi. Tuş etiketleri Windows'taki klavye düzeninden okunur.":
    "The map follows the Rampage K87 Zeron's Turkish Q 75% layout. Key labels are read from your Windows keyboard layout.",
  'Bir tuşa veya kısayola tuş dizisi, metin ve bekleme ata': 'Assign key sequences, text and delays to a key or shortcut',
  'Çalışanları durdur': 'Stop running',
  'Yeni makro': 'New macro',
  'Bir tuşa kısayol, program veya site açma, metin yazma ya da makro ata':
    'Give a key a shortcut, open a program or website, type text or run a macro',
  'Yeni atama': 'New action',
  'Atamalar ve makrolar uygulama arka planda (sistem tepsisinde) çalışırken geçerlidir. Windows hangi klavyeden geldiğini ayırt etmediği için bilgisayara bağlı <b>tüm klavyelerde</b> geçerli olurlar.':
    'Actions and macros work while the app is running in the background (system tray). Windows does not tell keyboards apart, so they apply to <b>every keyboard</b> connected to this PC.',
  'Uygulama davranışı ve cihaz bilgileri': 'App behavior and device info',

  // --- genel ---
  'bugün {t}': 'today {t}',
  'Klavye kancası kurulamadı, makrolar çalışmayacak': 'Keyboard hook could not be installed, macros will not work',
  'Kayıt 2 dakika sınırında otomatik durdu': 'Recording stopped automatically at the 2-minute limit',
  'Test': 'Test',
  'Makro çalıştı: {n}': 'Macro ran: {n}',
  'Tuş eylemi': 'Key action',
  'Duraklatıldı': 'Paused',
  'etkin makro · toplam {n}': 'active macros · {n} total',

  // --- tuş adları ---
  'Değiştiriciler': 'Modifiers',
  'Sol Ctrl': 'Left Ctrl',
  'Sağ Ctrl': 'Right Ctrl',
  'Sol Shift': 'Left Shift',
  'Sağ Shift': 'Right Shift',
  'Medya': 'Media',
  'Oynat/Duraklat': 'Play/Pause',
  'Sonraki parça': 'Next track',
  'Önceki parça': 'Previous track',
  'Medya durdur': 'Stop media',
  'Sessiz': 'Mute',
  'Ses -': 'Volume -',
  'Ses +': 'Volume +',
  'Ekstra F tuşları (klavyede yok, makro için ideal)': 'Extra F keys (not on the keyboard, ideal for macros)',
  'Diğer': 'Other',
  'Menü': 'Menu',
  'Boşluk': 'Space',
  'Yön tuşları': 'Arrow keys',
  '↑ Yukarı': '↑ Up',
  '↓ Aşağı': '↓ Down',
  '← Sol': '← Left',
  '→ Sağ': '→ Right',

  // --- genel bakış ---
  '2.4 GHz kablosuz': '2.4 GHz wireless',
  'Bağlı değil': 'Not connected',
  'Bağlı': 'Connected',
  'Bağlantı yok': 'No connection',
  'Klavye USB alıcısı (dongle) üzerinden bağlı': 'Keyboard connected through the USB receiver (dongle)',
  '{n} üzerinden bağlı': 'Connected via {n}',
  "2.4G algılama kapalı. Ayarlar'dan açabilirsin.": '2.4G detection is off. You can turn it on in Settings.',
  'Klavye kapalı ya da uykuda olabilir. Bir tuşa bas veya kanal seç.': 'The keyboard may be off or asleep. Press a key or pick a channel.',
  'Alıcı takılı': 'Receiver plugged in',
  'Alıcı takılı değil': 'Receiver not plugged in',
  'Eşleşmiş': 'Paired',
  'Bu bilgisayarla eşleşmemiş': 'Not paired with this PC',
  '2.4G alıcı': '2.4G receiver',
  'Takılı · klavye bağlı': 'Plugged in · keyboard linked',
  'Takılı · klavye bağlı değil': 'Plugged in · keyboard not linked',
  'Takılı': 'Plugged in',
  'Takılı değil': 'Not plugged in',
  'Bluetooth eşleşmeleri': 'Bluetooth pairings',
  'Yok': 'None',
  'Son güncelleme': 'Last update',
  'Pil bilgisi henüz yok. Klavyeyi bir kez Bluetooth ile bağladığında Windows pil seviyesini kaydeder.':
    'No battery info yet. Once the keyboard connects over Bluetooth, Windows records its battery level.',
  'Şarj oluyor (tahmini)': 'Charging (estimated)',
  'Dolu': 'Full',
  'Pilden çalışıyor': 'On battery',
  'Şarj durumu bilinmiyor': 'Charging status unknown',
  'Canlı · Bluetooth · ölçüm {t}': 'Live · Bluetooth · measured {t}',
  'Son Bluetooth ölçümü: {t}.': 'Last Bluetooth reading: {t}.',
  ' 2.4G modunda pil seviyesi okunamıyor.': ' The battery level cannot be read in 2.4G mode.',
  'Pil: %{v}': 'Battery: {v}%',
  ' (son ölçüm)': ' (last reading)',
  'Henüz makro çalıştırılmadı': 'Nothing has run yet',

  // --- tuş seçici / pencereler ---
  'Bir tuşa veya kısayola bas': 'Press a key or shortcut',
  'Esc: iptal': 'Esc: cancel',
  'veya listeden seç': 'or pick from the list',
  'İptal': 'Cancel',
  'Sil': 'Delete',
  'Vazgeç': 'Cancel',

  // --- klavye haritası ---
  '☀ ışık': '☀ light',
  'Yukarı ok': 'Up arrow',
  'Sol ok': 'Left arrow',
  'Aşağı ok': 'Down arrow',
  'Sağ ok': 'Right arrow',
  'Sağa çevir': 'Turn right',
  'Sola çevir': 'Turn left',
  'Bas': 'Press',
  'makro + atama': 'macro + action',
  '{n} makro': '{n} macros',
  'kapalı': 'off',
  'Fn klavyenin içinde işlenir, bilgisayar göremez': 'Fn is handled inside the keyboard; the PC cannot see it',
  'Makro: {n} ({c})': 'Macro: {n} ({c})',
  'Eylem: {s}': 'Action: {s}',
  'Döner düğme': 'Knob',
  'Açma/kapama anahtarı': 'Power switch',
  'Mod anahtarı': 'Mode switch',
  'Kapalı': 'Off',
  'Düzenle': 'Edit',
  'Atanmış makro yok.': 'No macros assigned.',
  'Atamayı kaldır': 'Remove action',
  'Kendi görevini yapıyor.': 'Works as normal.',
  'Bu tuşta atama var. Atama makrodan önce çalıştığı için makrolar tetiklenmez.':
    'This key has an action. Actions run before macros, so its macros will not trigger.',
  'Değiştirici tuşlar (Ctrl, Shift, Alt, Win) makro kısayolu olamaz, ama başka bir tuşa dönüştürülebilir.':
    'Modifier keys (Ctrl, Shift, Alt, Win) cannot be macro shortcuts, but they can be given an action.',
  'Makro ata': 'Assign macro',
  'Eylemi değiştir': 'Change action',
  'Eylem ata': 'Assign action',
  'Düğme bilgisayara medya tuşu olarak gelir. Bu sayfa açıkken çevir: düğme haritada yanarsa aşağıdaki tuşları gönderiyor demektir.':
    'The knob reaches the PC as media keys. Turn it while this page is open: if it lights up on the map, it sends the keys below.',
  'Bir tuş seç': 'Select a key',
  'Haritadaki bir tuşa ya da döner düğmeye tıkla: makro ya da başka bir tuşun görevini atayabilirsin.':
    'Click a key or the knob on the map to assign a macro or an action.',
  'Fn tuşu': 'Fn key',
  'Fn klavyenin kendi içinde işlenir ve bilgisayara sinyal göndermez, bu yüzden ona makro ya da atama verilemez. Fn kombinasyonları (Fn+1/2/3 kanal, Fn+, ışık, Fn+Win kilidi, Fn+Tab Win/Mac) klavyede çalışmaya devam eder.':
    'Fn is handled inside the keyboard and sends nothing to the PC, so it cannot get a macro or action. Fn combinations (Fn+1/2/3 channel, Fn+, lighting, Fn+Win lock, Fn+Tab Win/Mac) keep working on the keyboard.',
  'tarama kodu': 'scan code',
  'Fn ile: {s}': 'with Fn: {s}',
  '{n} makrosu': '{n} macro',

  // --- makrolar ---
  'Makro yok': 'No macros',
  'Sağ üstten ilk makronu oluştur.': 'Create your first macro from the top right.',
  'Adsız makro': 'Untitled macro',
  'Kısayol atanmadı': 'No shortcut',
  '{n} adım': '{n} steps',
  'Makro seç': 'Select a macro',
  'Soldan bir makro seç veya yeni bir tane oluştur.': 'Select a macro on the left or create a new one.',
  'Bir kez': 'Once',
  'Tekrarla': 'Repeat',
  'Aç / kapat döngü': 'Toggle loop',
  'Makro adı': 'Macro name',
  'Kısayol': 'Shortcut',
  'Atanmadı': 'Not assigned',
  'Değiştir': 'Change',
  'Kısayol ata': 'Assign shortcut',
  '"{n}" ile aynı kısayol': 'Same shortcut as "{n}"',
  'Çalışma şekli': 'Run mode',
  'kez': 'times',
  'Kısayola bas: başlar · tekrar bas: durur': 'Press the shortcut: starts · press again: stops',
  'Durum': 'Status',
  'Devre dışı': 'Disabled',
  'Adımlar': 'Steps',
  'Kaydet': 'Record',
  'Tuş': 'Key',
  'Metin': 'Text',
  'Bekleme': 'Delay',
  "<b>Kaydet</b>'e basıp tuşlara basarak ya da yukarıdaki düğmelerle adım ekle.":
    'Press <b>Record</b> and type, or add steps with the buttons above.',
  'Test et': 'Test',
  'Kaydedildi': 'Saved',
  'Değiştirmek için tıkla': 'Click to change',
  'Bas ve bırak': 'Press and release',
  'Basılı tut': 'Hold down',
  'Bırak': 'Release',
  'Yazılacak metin': 'Text to type',
  'Bekle': 'Wait',
  'Yukarı': 'Up',
  'Aşağı': 'Down',
  'Makro {n}': 'Macro {n}',
  'Kaydediliyor': 'Recording',
  'Tuşlara bas. Klavye şu an sadece kayda yazıyor.': 'Press keys. The keyboard is only writing to the recording right now.',
  'Gecikmeler': 'Delays',
  'Durdur': 'Stop',
  'Tuş bekleniyor…': 'Waiting for keys…',
  '{n} adım eklendi': '{n} steps added',
  'Test birazdan başlıyor. Not Defteri gibi bir metin alanına tıkla.': 'The test starts shortly. Click into a text field such as Notepad.',
  'Makro kısayolu': 'Macro shortcut',
  'Ctrl, Shift, Alt veya Win ile birlikte de basabilirsin. Kullanmadığın bir tuş (ör. F13–F24, Pause, Scroll Lock) en iyisidir.':
    'You can also hold Ctrl, Shift, Alt or Win. A key you never use (e.g. F13–F24, Pause, Scroll Lock) works best.',
  'Adım için tuş': 'Key for the step',
  'Ctrl+C gibi bir kısayola basarsan gerekli adımlar otomatik eklenir.': 'If you press a shortcut such as Ctrl+C, the needed steps are added automatically.',
  'Tuşu değiştir': 'Change key',
  'Sadece tuş alınır, Ctrl/Shift yok sayılır.': 'Only the key is taken; Ctrl/Shift are ignored.',
  'Makroyu sil': 'Delete macro',
  '"{n}" kalıcı olarak silinecek.': '"{n}" will be deleted permanently.',
  ' Bu makroyu çalıştıran {n} tuş eylemi de çalışmaz hale gelir.': ' {n} key actions that run this macro will stop working too.',

  // --- tuş eylemleri ---
  'Tuş / kısayol gönder': 'Send key / shortcut',
  'Başka bir tuş veya Ctrl + C gibi bir kısayol': 'Another key or a shortcut like Ctrl + C',
  'Program, dosya veya site aç': 'Open program, file or website',
  'Uygulama, klasör, belge ya da web sitesi': 'An app, folder, document or website',
  'Metin yaz': 'Type text',
  'Hazır bir yazıyı tek tuşla yaz': 'Type a saved piece of text with one key',
  'Tuşu devre dışı bırak': 'Disable key',
  'Tuşa basınca hiçbir şey olmasın': 'Nothing happens when the key is pressed',
  'Makro çalıştır': 'Run macro',
  'Makrolar sayfasındaki bir makroyu başlat': 'Start a macro from the Macros page',
  '{c} gönder': 'Send {c}',
  'Tuş seçilmedi': 'No key selected',
  '{n} aç': 'Open {n}',
  'Yol seçilmedi': 'No path selected',
  'Yaz: “{s}”': 'Type: “{s}”',
  'Metin boş': 'Text is empty',
  'Makro: {n}': 'Macro: {n}',
  'Makro seçilmedi': 'No macro selected',
  '✎ metin': '✎ text',
  '⦸ kapalı': '⦸ off',
  'Tuş ataması yok': 'No key actions',
  'Bir tuşa başka bir tuşun ya da kısayolun görevini verebilir, program veya site açtırabilir, metin yazdırabilir ya da tuşu kapatabilirsin.':
    'You can make a key send another key or shortcut, open a program or website, type text, or switch it off.',
  'Basılan tuş': 'Pressed key',
  'Hesap Makinesi': 'Calculator',
  'Not Defteri': 'Notepad',
  'Dosya Gezgini': 'File Explorer',
  'Görev Yöneticisi': 'Task Manager',
  'Seçilmedi': 'Not selected',
  'Kısayol yakala': 'Capture shortcut',
  'Ctrl + C gibi bir kısayola basabilir ya da listeden medya tuşu seçebilirsin.': 'Press a shortcut like Ctrl + C, or pick a media key from the list.',
  'C:\\...\\program.exe veya https://site.com': 'C:\\...\\program.exe or https://site.com',
  'Seç': 'Browse',
  'Parametreler (isteğe bağlı)': 'Arguments (optional)',
  'Hızlı seçim': 'Quick pick',
  "Bu tuşa basınca yazılacak metin. Alt satıra geçmek Enter'a basmak gibidir.": 'Text to type when this key is pressed. A new line works like pressing Enter.',
  'Bu tuşa basınca hiçbir şey olmayacak. Geri açmak için atamayı kapat ya da kaldır.': 'Nothing will happen when this key is pressed. To bring it back, turn off or remove the action.',
  'Makro seç…': 'Select a macro…',
  'Makronun kendi kısayolu olmasa da bu tuşla çalışır.': 'Runs with this key even if the macro has no shortcut of its own.',
  'Henüz makro yok. Önce Makrolar sayfasından bir makro oluştur.': 'No macros yet. Create one on the Macros page first.',
  'tuşuna basınca:': 'when pressed:',
  'Ata': 'Assign',
  'Gönderilecek tuş': 'Key to send',
  'Tek bir tuşa ya da Ctrl + C gibi bir kısayola bas.': 'Press a single key or a shortcut like Ctrl + C.',
  'Atama kaldırıldı': 'Action removed',
  'Gönderilecek tuşu seç': 'Select the key to send',
  'Açılacak programı ya da siteyi seç': 'Select the program or website to open',
  'Yazılacak metni gir': 'Enter the text to type',
  'Bir makro seç': 'Select a macro',
  'Eksik bilgi': 'Missing information',
  'Hangi tuş?': 'Which key?',
  'Görevini değiştirmek istediğin tuşa bas ya da listeden seç.': 'Press the key you want to change, or pick it from the list.',

  // --- ayarlar ---
  'Genel': 'General',
  'Windows açılışında başlat': 'Start with Windows',
  'Oturum açınca uygulama sistem tepsisinde gizli olarak başlar.': 'The app starts hidden in the system tray when you sign in.',
  'Kapatınca sistem tepsisine küçült': 'Minimize to tray on close',
  "Pencereyi kapatsan da makrolar çalışmaya devam eder. Tamamen kapatmak için tepsi simgesine sağ tıklayıp Çıkış'ı seç.":
    'Macros keep working after you close the window. To quit completely, right-click the tray icon and choose Exit.',
  'Tema': 'Theme',
  'Uygulamanın görünümü': 'How the app looks',
  'Koyu': 'Dark',
  'Açık': 'Light',
  'Dil': 'Language',
  'Uygulamanın dili': 'The app\'s language',
  'Düşük pil bildirimi': 'Low battery notification',
  'Pil eşiğin altına düşünce Windows bildirimi gösterilir.': 'Shows a Windows notification when the battery drops below the threshold.',
  'Bildirim eşiği': 'Notification threshold',
  'Pil bu yüzdeye inince uyar': 'Warn when the battery reaches this level',
  'Cihaz': 'Device',
  '2.4G bağlantısını algıla': 'Detect 2.4G connection',
  'Alıcıya 4 saniyede bir salt okunur durum komutu (01) gönderir. Kapatırsan 2.4G modu algılanamaz.':
    'Sends a read-only status command (01) to the receiver every 4 seconds. If turned off, 2.4G mode cannot be detected.',
  'USB 32C2:0018 · kontrol kanalı 0xFFB5': 'USB 32C2:0018 · control channel 0xFFB5',
  'Klavye kancası': 'Keyboard hook',
  'Çalışıyor': 'Working',
  'Kurulamadı': 'Failed',
  'Sürüm': 'Version',
  'Veri': 'Data',
  'Dışa aktar': 'Export',
  'Makro ve tuş atamalarını bir JSON dosyasına kaydet.': 'Save macros and key actions to a JSON file.',
  'İçe aktar': 'Import',
  'Dışa aktarılmış dosyadaki makro ve atamaları ekle.': 'Add the macros and actions from an exported file.',
  'Ayar klasörü': 'Settings folder',
  'Klasörü aç': 'Open folder',
  '{m} makro, {r} atama içe aktarıldı': 'Imported {m} macros and {r} actions',
  'Dosya okunamadı': 'Could not read the file',
  'Durum yenileniyor': 'Refreshing status',
  'Çalışan makrolar durduruldu': 'Running macros stopped',

  // --- güncelleme ---
  'Güncellemeler': 'Updates',
  'Güncellemeleri otomatik denetle': 'Check for updates automatically',
  "Açılışta ve günde bir kez GitHub'da yeni sürüm olup olmadığına bakar. Güncelleme sadece sen onaylayınca kurulur.":
    'Looks for a new version on GitHub at startup and once a day. Updates are only installed when you confirm.',
  'Yeni sürüm: {v}': 'New version: {v}',
  'Yeni sürüm hazır: {v}': 'New version available: {v}',
  'En güncel sürümü kullanıyorsun': 'You are on the latest version',
  'Güncelleme denetlenemedi. İnternet bağlantını kontrol et.': 'Could not check for updates. Check your internet connection.',
  'Güncelleme indirilemedi. Daha sonra tekrar dene.': 'Could not download the update. Try again later.',
  'Kuruluyor… uygulama yeniden açılacak': 'Installing… the app will reopen',
  'İndiriliyor… {p}': 'Downloading… {p}',
  'Güncelle': 'Update',
  'Denetleniyor…': 'Checking…',
  '{v} sürümü hazır': '{v} is available',
  'En güncel sürüm': 'Up to date',
  'Denetlenemedi': 'Check failed',
  'Neler yeni?': "What's new?",
  'Şimdi denetle': 'Check now',
  'Kapat': 'Close',

  // --- önizleme örnekleri ---
  'E-posta imzası': 'Email signature',
  'Saygılarımla,': 'Best regards,',
  'Oyun: hızlı tıklama': 'Game: rapid click',
  'Ekran görüntüsü': 'Screenshot',
  'Merhaba, nasılsın?': 'Hi, how are you?',
};

// İngilizcede sayı 1 olunca kullanılan tekil biçimler
const EN_ONE = {
  '{n} adım': '{n} step',
  '{n} adım eklendi': '{n} step added',
  ' Bu makroyu çalıştıran {n} tuş eylemi de çalışmaz hale gelir.': ' 1 key action that runs this macro will stop working too.',
};

function t(s, p) {
  let r = LANG === 'en' && EN[s] !== undefined ? EN[s] : s;
  if (LANG === 'en' && p && Number(p.n) === 1 && EN_ONE[s]) r = EN_ONE[s];
  if (p) r = r.replace(/\{(\w+)\}/g, (_, k) => (p[k] ?? ''));
  return r;
}

// index.html'deki sabit metinleri çevir
function translateDom(root = document.body) {
  document.documentElement.lang = LANG;
  if (LANG !== 'en') return;
  $$('[data-i18n-html]', root).forEach(el => { el.innerHTML = t(el.innerHTML.trim().replace(/\s+/g, ' ')); });
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const s = n.nodeValue.trim().replace(/\s+/g, ' ');
    if (s && EN[s] !== undefined) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), EN[s]);
  }
}
