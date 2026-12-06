#include "macro.h"

#include <objbase.h>
#include <shellapi.h>

#include <algorithm>
#include <atomic>
#include <climits>
#include <cwctype>
#include <map>
#include <memory>
#include <mutex>
#include <thread>
#include <vector>

#include "json.h"

namespace macro {
namespace {

constexpr ULONG_PTR kMagic = 0x5A45524F;  // "ZERO": kendi gönderdiğimiz tuşları tanımak için

enum class StepType { Key, Text, Delay };
enum class KeyAction { Press, Down, Up };
enum class PlayMode { Once, Repeat, Toggle };

struct Step {
    StepType type = StepType::Key;
    int vk = 0;
    KeyAction action = KeyAction::Press;
    std::wstring text;
    int ms = 0;
};

struct Mods {
    bool ctrl = false, shift = false, alt = false, win = false;
    bool operator==(const Mods& o) const { return ctrl == o.ctrl && shift == o.shift && alt == o.alt && win == o.win; }
};

struct Macro {
    std::string id, name;
    int vk = 0;
    Mods mods;
    PlayMode mode = PlayMode::Once;
    int repeat = 1;
    std::vector<Step> steps;
};

enum class HookMode { Normal, Capture, Record };

// Tuş eylemi (Tuş Atama sayfası): bir tuşa basınca ne olacağı
enum class ActType { None, Key, Open, Text, Disable, Macro };
struct Action {
    ActType type = ActType::None;
    int vk = 0;            // Key: gönderilecek tuş
    Mods mods;             // Key: birlikte basılacak değiştiriciler
    std::wstring path, args;  // Open
    std::string label;     // etkinlik listesi için
    std::string macroId;   // Macro
    std::wstring text;     // Text
};


HWND g_target = nullptr;
HHOOK g_hook = nullptr;
bool g_enabled = true;
bool g_live = false;
HookMode g_mode = HookMode::Normal;
ULONGLONG g_recStart = 0;

std::vector<Macro> g_macros;  // sadece ana iş parçacığı (kanca) kullanır
Action g_act[256];
bool g_actHeld[256] = {};
std::map<std::string, Macro> g_allMacros;  // tetiksiz olanlar dahil (Makro çalıştır eylemi için)
bool g_suppressUp[256] = {};
bool g_triggerHeld[256] = {};
bool g_recHeld[256] = {};

std::mutex g_runMutex;
std::map<std::string, std::shared_ptr<std::atomic<bool>>> g_running;

std::wstring Wide(const std::string& s) {
    if (s.empty()) return {};
    int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), nullptr, 0);
    std::wstring w(n, L'\0');
    MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), w.data(), n);
    return w;
}

std::string Utf8(const std::wstring& w) {
    if (w.empty()) return {};
    int n = WideCharToMultiByte(CP_UTF8, 0, w.data(), (int)w.size(), nullptr, 0, nullptr, nullptr);
    std::string s(n, '\0');
    WideCharToMultiByte(CP_UTF8, 0, w.data(), (int)w.size(), s.data(), n, nullptr, nullptr);
    return s;
}

void Post(const Json& j) {
    if (g_target) PostMessageW(g_target, WM_APP_HOOK, 0, (LPARAM) new std::string(j.dump()));
}

bool IsModifier(int vk) {
    switch (vk) {
    case VK_SHIFT: case VK_LSHIFT: case VK_RSHIFT:
    case VK_CONTROL: case VK_LCONTROL: case VK_RCONTROL:
    case VK_MENU: case VK_LMENU: case VK_RMENU:
    case VK_LWIN: case VK_RWIN:
        return true;
    }
    return false;
}

bool IsExtended(int vk) {
    switch (vk) {
    case VK_RCONTROL: case VK_RMENU: case VK_INSERT: case VK_DELETE: case VK_HOME: case VK_END:
    case VK_PRIOR: case VK_NEXT: case VK_LEFT: case VK_RIGHT: case VK_UP: case VK_DOWN:
    case VK_NUMLOCK: case VK_DIVIDE: case VK_LWIN: case VK_RWIN: case VK_APPS: case VK_SNAPSHOT:
    case VK_VOLUME_MUTE: case VK_VOLUME_DOWN: case VK_VOLUME_UP: case VK_MEDIA_NEXT_TRACK:
    case VK_MEDIA_PREV_TRACK: case VK_MEDIA_STOP: case VK_MEDIA_PLAY_PAUSE:
        return true;
    }
    return false;
}

bool Down(int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; }

Mods CurrentMods() {
    Mods m;
    m.ctrl = Down(VK_CONTROL);
    m.shift = Down(VK_SHIFT);
    m.alt = Down(VK_MENU);
    m.win = Down(VK_LWIN) || Down(VK_RWIN);
    return m;
}

void SendKey(int vk, bool up) {
    INPUT in{};
    in.type = INPUT_KEYBOARD;
    in.ki.wVk = (WORD)vk;
    in.ki.wScan = (WORD)MapVirtualKeyW(vk, MAPVK_VK_TO_VSC);
    in.ki.dwFlags = (up ? KEYEVENTF_KEYUP : 0) | (IsExtended(vk) ? KEYEVENTF_EXTENDEDKEY : 0);
    in.ki.dwExtraInfo = kMagic;
    SendInput(1, &in, sizeof(INPUT));
}

void SendText(const std::wstring& text) {
    for (wchar_t ch : text) {
        if (ch == L'\r') continue;
        if (ch == L'\n') { SendKey(VK_RETURN, false); SendKey(VK_RETURN, true); Sleep(2); continue; }
        INPUT in[2]{};
        for (int k = 0; k < 2; ++k) {
            in[k].type = INPUT_KEYBOARD;
            in[k].ki.wScan = ch;
            in[k].ki.dwFlags = KEYEVENTF_UNICODE | (k ? KEYEVENTF_KEYUP : 0);
            in[k].ki.dwExtraInfo = kMagic;
        }
        SendInput(2, in, sizeof(INPUT));
        Sleep(2);
    }
}

// Tetik kombinasyonundaki basılı değiştirici tuşları bırak, yoksa makro "Ctrl+harf" yazar.
void ReleaseHeldModifiers() {
    const int mods[] = {VK_LCONTROL, VK_RCONTROL, VK_LSHIFT, VK_RSHIFT, VK_LMENU, VK_RMENU, VK_LWIN, VK_RWIN};
    bool masked = false;
    for (int vk : mods) {
        if (!Down(vk)) continue;
        if (!masked && (vk == VK_LWIN || vk == VK_RWIN || vk == VK_LMENU || vk == VK_RMENU)) {
            // Tek başına Win/Alt bırakılırsa Başlat menüsü / menü çubuğu açılır; araya boş tuş koy.
            SendKey(0xE8, false);
            SendKey(0xE8, true);
            masked = true;
        }
        SendKey(vk, true);
    }
}

bool SleepUnlessStopped(const std::atomic<bool>& stop, int ms) {
    ULONGLONG end = GetTickCount64() + (ULONGLONG)std::max(0, ms);
    while (!stop) {
        ULONGLONG now = GetTickCount64();
        if (now >= end) return true;
        Sleep((DWORD)std::min<ULONGLONG>(15, end - now));
    }
    return false;
}

void RunMacro(Macro m, std::shared_ptr<std::atomic<bool>> stop) {
    ReleaseHeldModifiers();
    bool heldByUs[256] = {};
    bool hasDelay = std::any_of(m.steps.begin(), m.steps.end(), [](const Step& s) { return s.type == StepType::Delay; });
    long long loops = m.mode == PlayMode::Toggle ? LLONG_MAX : (m.mode == PlayMode::Repeat ? std::max(1, m.repeat) : 1);

    for (long long r = 0; r < loops && !*stop; ++r) {
        for (const Step& s : m.steps) {
            if (*stop) break;
            switch (s.type) {
            case StepType::Key:
                if (s.action != KeyAction::Up) { SendKey(s.vk, false); heldByUs[s.vk & 0xFF] = true; }
                if (s.action == KeyAction::Press) Sleep(8);
                if (s.action != KeyAction::Down) { SendKey(s.vk, true); heldByUs[s.vk & 0xFF] = false; }
                Sleep(4);
                break;
            case StepType::Text:
                SendText(s.text);
                break;
            case StepType::Delay:
                SleepUnlessStopped(*stop, s.ms);
                break;
            }
        }
        if (m.mode != PlayMode::Once && !hasDelay) SleepUnlessStopped(*stop, 30);  // CPU'yu boğma
    }
    for (int vk = 0; vk < 256; ++vk)
        if (heldByUs[vk]) SendKey(vk, true);  // basılı kalan tuş bırakma

    {
        std::lock_guard<std::mutex> lk(g_runMutex);
        auto it = g_running.find(m.id);
        if (it != g_running.end() && it->second == stop) g_running.erase(it);
    }
    Json j = Json::O();
    j.set("type", Json::S("macroDone"));
    j.set("id", Json::S(m.id));
    Post(j);
}

void Trigger(const Macro& m) {
    std::shared_ptr<std::atomic<bool>> stop;
    {
        std::lock_guard<std::mutex> lk(g_runMutex);
        auto it = g_running.find(m.id);
        if (it != g_running.end()) {
            // Zaten çalışıyor: döngü modunda durdur, diğerlerinde yok say.
            if (m.mode == PlayMode::Toggle) *it->second = true;
            return;
        }
        stop = std::make_shared<std::atomic<bool>>(false);
        g_running[m.id] = stop;
    }
    Json j = Json::O();
    j.set("type", Json::S("macroFired"));
    j.set("id", Json::S(m.id));
    j.set("name", Json::S(m.name));
    Post(j);
    std::thread(RunMacro, m, stop).detach();
}

Json KeyEvent(const char* type, int vk) {
    Json j = Json::O();
    j.set("type", Json::S(type));
    j.set("vk", Json::N(vk));
    j.set("name", Json::S(KeyName(vk)));
    return j;
}

void PostActivity(const std::string& name) {
    Json j = Json::O();
    j.set("type", Json::S("actionFired"));
    j.set("name", Json::S(name));
    Post(j);
}

void RunAction(int vk, bool down) {
    const Action& a = g_act[vk];
    bool first = down && !g_actHeld[vk];
    g_actHeld[vk] = down;
    switch (a.type) {
    case ActType::Key: {
        const int mods[4][2] = {{a.mods.ctrl, VK_LCONTROL}, {a.mods.shift, VK_LSHIFT}, {a.mods.alt, VK_LMENU}, {a.mods.win, VK_LWIN}};
        if (down) {
            if (first)
                for (auto& m : mods) if (m[0]) SendKey(m[1], false);
            SendKey(a.vk, false);  // basılı tutunca tekrar etsin
        } else {
            SendKey(a.vk, true);
            for (int i = 3; i >= 0; --i) if (mods[i][0]) SendKey(mods[i][1], true);
        }
        break;
    }
    case ActType::Open:
        if (first && !a.path.empty()) {
            std::wstring path = a.path, args = a.args;
            std::thread([path, args] {
                CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE);
                ShellExecuteW(nullptr, L"open", path.c_str(), args.empty() ? nullptr : args.c_str(), nullptr, SW_SHOWNORMAL);
                CoUninitialize();
            }).detach();
            PostActivity(a.label);
        }
        break;
    case ActType::Text:
        if (first) {
            Macro m;
            m.id = "text:" + std::to_string(vk);
            m.name = a.label;
            Step st;
            st.type = StepType::Text;
            st.text = a.text;
            m.steps.push_back(st);
            Trigger(m);
        }
        break;
    case ActType::Macro:
        if (first) {
            auto it = g_allMacros.find(a.macroId);
            if (it != g_allMacros.end()) Trigger(it->second);
        }
        break;
    case ActType::Disable:
    case ActType::None:
        break;
    }
}

LRESULT CALLBACK HookProc(int code, WPARAM wp, LPARAM lp) {
    if (code != HC_ACTION) return CallNextHookEx(g_hook, code, wp, lp);
    auto* k = reinterpret_cast<KBDLLHOOKSTRUCT*>(lp);
    if (k->dwExtraInfo == kMagic) return CallNextHookEx(g_hook, code, wp, lp);

    int vk = (int)(k->vkCode & 0xFF);
    bool down = wp == WM_KEYDOWN || wp == WM_SYSKEYDOWN;

    // Klavye haritası: sadece uygulama penceresi öndeyken, hiçbir yere kaydedilmez
    if (g_live && GetForegroundWindow() == g_target) {
        Json j = Json::O();
        j.set("type", Json::S("keyLive"));
        j.set("vk", Json::N(vk));
        j.set("sc", Json::N((double)(k->scanCode & 0xFF)));
        j.set("ext", Json::B((k->flags & LLKHF_EXTENDED) != 0));
        j.set("down", Json::B(down));
        Post(j);
    }

    // Daha önce yuttuğumuz tuşun bırakılması
    if (!down && g_suppressUp[vk]) {
        g_suppressUp[vk] = false;
        g_triggerHeld[vk] = false;
        return 1;
    }

    if (g_mode == HookMode::Capture) {
        if (down && vk == VK_ESCAPE) {
            g_mode = HookMode::Normal;
            g_suppressUp[vk] = true;
            Post(KeyEvent("captureCancelled", vk));
            return 1;
        }
        if (down && !IsModifier(vk)) {
            Mods m = CurrentMods();
            Json j = KeyEvent("captured", vk);
            j.set("ctrl", Json::B(m.ctrl));
            j.set("shift", Json::B(m.shift));
            j.set("alt", Json::B(m.alt));
            j.set("win", Json::B(m.win));
            g_mode = HookMode::Normal;
            g_suppressUp[vk] = true;
            Post(j);
            return 1;
        }
        return CallNextHookEx(g_hook, code, wp, lp);  // değiştiriciler geçsin
    }

    if (g_mode == HookMode::Record) {
        ULONGLONG t = GetTickCount64() - g_recStart;
        if (t > 120000) {  // güvenlik: 2 dakikada otomatik dur
            g_mode = HookMode::Normal;
            Json j = Json::O();
            j.set("type", Json::S("recordStopped"));
            Post(j);
        } else {
            if (down) {
                if (g_recHeld[vk]) return 1;  // otomatik tekrarları kaydetme
                g_recHeld[vk] = true;
            } else {
                g_recHeld[vk] = false;
            }
            Json j = KeyEvent("recEvent", vk);
            j.set("down", Json::B(down));
            j.set("t", Json::N((double)t));
            Post(j);
            return 1;
        }
    }

    if (!g_enabled) return CallNextHookEx(g_hook, code, wp, lp);

    if (g_act[vk].type != ActType::None) {
        RunAction(vk, down);
        return 1;
    }

    if (down) {
        Mods m = CurrentMods();
        for (const Macro& mc : g_macros) {
            if (mc.vk != vk || !(mc.mods == m)) continue;
            g_suppressUp[vk] = true;
            if (!g_triggerHeld[vk]) {  // basılı tutunca tekrar tetikleme
                g_triggerHeld[vk] = true;
                Trigger(mc);
            }
            return 1;
        }
    }
    return CallNextHookEx(g_hook, code, wp, lp);
}

bool ParseMacro(const Json& j, Macro& m, bool needTrigger) {
    const Json& tr = j["trigger"];
    int vk = tr["vk"].integer(0);
    if (needTrigger && (vk <= 0 || vk > 255)) return false;
    m.id = j["id"].str();
    m.name = j["name"].str();
    m.vk = vk;
    m.mods.ctrl = tr["ctrl"].boolean();
    m.mods.shift = tr["shift"].boolean();
    m.mods.alt = tr["alt"].boolean();
    m.mods.win = tr["win"].boolean();
    std::string mode = j["mode"].str("once");
    m.mode = mode == "toggle" ? PlayMode::Toggle : (mode == "repeat" ? PlayMode::Repeat : PlayMode::Once);
    m.repeat = std::clamp(j["repeat"].integer(1), 1, 9999);
    const Json& steps = j["steps"];
    for (size_t s = 0; s < steps.size(); ++s) {
        const Json& sj = steps[s];
        Step st;
        std::string t = sj["t"].str();
        if (t == "key") {
            st.type = StepType::Key;
            st.vk = sj["vk"].integer(0) & 0xFF;
            if (!st.vk) continue;
            std::string a = sj["a"].str("press");
            st.action = a == "down" ? KeyAction::Down : (a == "up" ? KeyAction::Up : KeyAction::Press);
        } else if (t == "text") {
            st.type = StepType::Text;
            st.text = Wide(sj["s"].str());
        } else if (t == "delay") {
            st.type = StepType::Delay;
            st.ms = std::clamp(sj["ms"].integer(0), 0, 600000);
        } else {
            continue;
        }
        m.steps.push_back(std::move(st));
    }
    return true;
}

}  // namespace

bool Install(HWND target) {
    g_target = target;
    g_hook = SetWindowsHookExW(WH_KEYBOARD_LL, HookProc, GetModuleHandleW(nullptr), 0);
    return g_hook != nullptr;
}

void Uninstall() {
    StopAll();
    if (g_hook) UnhookWindowsHookEx(g_hook);
    g_hook = nullptr;
}

void Apply(const Json& config) {
    g_macros.clear();
    const Json& ms = config["macros"];
    for (size_t i = 0; i < ms.size(); ++i) {
        if (!ms[i]["enabled"].boolean(true)) continue;
        Macro m;
        if (ParseMacro(ms[i], m, true)) g_macros.push_back(std::move(m));
    }

    g_allMacros.clear();
    for (size_t i = 0; i < ms.size(); ++i) {
        Macro m;
        if (ParseMacro(ms[i], m, false) && !m.id.empty()) g_allMacros[m.id] = std::move(m);
    }

    for (auto& a : g_act) a = Action{};
    std::fill(std::begin(g_actHeld), std::end(g_actHeld), false);
    const Json& rs = config["remaps"];
    for (size_t i = 0; i < rs.size(); ++i) {
        const Json& r = rs[i];
        if (!r["enabled"].boolean(true)) continue;
        int from = r["from"].integer(0);
        if (from <= 0 || from > 255) continue;
        Action a;
        std::string type = r["action"].str("key");
        a.label = r["label"].str();
        if (type == "key") {
            int to = r["to"].integer(0);
            if (to <= 0 || to > 255) continue;
            a.type = ActType::Key;
            a.vk = to;
            a.mods.ctrl = r["ctrl"].boolean();
            a.mods.shift = r["shift"].boolean();
            a.mods.alt = r["alt"].boolean();
            a.mods.win = r["win"].boolean();
            if (to == from && !a.mods.ctrl && !a.mods.shift && !a.mods.alt && !a.mods.win) continue;
        } else if (type == "open") {
            a.type = ActType::Open;
            a.path = Wide(r["path"].str());
            a.args = Wide(r["args"].str());
            if (a.path.empty()) continue;
        } else if (type == "text") {
            a.type = ActType::Text;
            a.text = Wide(r["text"].str());
        } else if (type == "disable") {
            a.type = ActType::Disable;
        } else if (type == "macro") {
            a.type = ActType::Macro;
            a.macroId = r["macroId"].str();
        } else {
            continue;
        }
        g_act[from] = std::move(a);
    }
}

void SetEnabled(bool on) {
    g_enabled = on;
    if (!on) StopAll();
}

bool Enabled() { return g_enabled; }

void StartCapture() { g_mode = HookMode::Capture; }

void StartRecord() {
    std::fill(std::begin(g_recHeld), std::end(g_recHeld), false);
    g_recStart = GetTickCount64();
    g_mode = HookMode::Record;
}

void StopModes() {
    // Kayıt sırasında basılı kalan tuşların bırakılmasını da yut
    if (g_mode == HookMode::Record)
        for (int vk = 0; vk < 256; ++vk)
            if (g_recHeld[vk]) g_suppressUp[vk] = true;
    g_mode = HookMode::Normal;
}

void Play(const Json& macroJson) {
    // Arayüzden test: tetik tuşu olmasa da çalıştır
    Macro m;
    if (ParseMacro(macroJson, m, false)) {
        if (m.mode == PlayMode::Toggle) m.mode = PlayMode::Once;  // testte sonsuz döngü olmasın
        Trigger(m);
    }
}

void SetLive(bool on) { g_live = on; }

void StopAll() {
    std::lock_guard<std::mutex> lk(g_runMutex);
    for (auto& kv : g_running) *kv.second = true;
}

std::string KeyName(int vk) {
    switch (vk) {  // GetKeyNameText'in boş/yanlış döndürdüğü tuşlar
    case VK_LCONTROL: return "Sol Ctrl";
    case VK_RCONTROL: return "Sağ Ctrl";
    case VK_LSHIFT: return "Sol Shift";
    case VK_RSHIFT: return "Sağ Shift";
    case VK_LMENU: return "Alt";
    case VK_RMENU: return "AltGr";
    case VK_LWIN: return "Win";
    case VK_RWIN: return "Sağ Win";
    case VK_VOLUME_MUTE: return "Sessiz";
    case VK_VOLUME_DOWN: return "Ses -";
    case VK_VOLUME_UP: return "Ses +";
    case VK_MEDIA_NEXT_TRACK: return "Sonraki parça";
    case VK_MEDIA_PREV_TRACK: return "Önceki parça";
    case VK_MEDIA_PLAY_PAUSE: return "Oynat/Duraklat";
    case VK_MEDIA_STOP: return "Medya durdur";
    }
    if (vk >= VK_F13 && vk <= VK_F24) return "F" + std::to_string(vk - VK_F1 + 1);
    UINT sc = MapVirtualKeyW(vk, MAPVK_VK_TO_VSC);
    if (sc) {
        LONG lp = (LONG)(sc << 16) | (IsExtended(vk) ? (1 << 24) : 0);
        wchar_t buf[64];
        int n = GetKeyNameTextW(lp, buf, 64);
        if (n > 0) {
            std::wstring w(buf, n);
            // "A" gibi tek harfler büyük kalsın, diğerlerinde baş harf büyük
            if (w.size() > 1) {
                for (size_t i = 1; i < w.size(); ++i)
                    if (w[i - 1] != L' ') w[i] = (wchar_t)towlower(w[i]);
            }
            return Utf8(w);
        }
    }
    char buf[16];
    snprintf(buf, sizeof buf, "VK %02X", vk);
    return buf;
}

}  // namespace macro
