// Zeron Control - Rampage K87 ZERON için kontrol uygulaması
// C++ (Win32) + WebView2 arayüz
#include <windows.h>
#include <windowsx.h>
#include <dwmapi.h>
#include <shellapi.h>
#include <commdlg.h>
#include <shlobj.h>
#include <wrl.h>

#include <cmath>
#include <fstream>
#include <sstream>
#include <string>

#include "WebView2.h"
#include "device.h"
#include "json.h"
#include "macro.h"
#include "update.h"

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;

namespace {

constexpr wchar_t kClass[] = L"ZeronControlWindow";
constexpr wchar_t kTitle[] = L"Zeron Control";
constexpr wchar_t kRunKey[] = L"Software\\Microsoft\\Windows\\CurrentVersion\\Run";
constexpr wchar_t kRunValue[] = L"ZeronControl";
constexpr char kVersion[] = "1.1.0";

constexpr UINT WM_APP_TRAY = WM_APP + 1;
constexpr UINT WM_APP_SHOW = WM_APP + 2;
constexpr UINT ID_TRAY_OPEN = 1001, ID_TRAY_TOGGLE = 1002, ID_TRAY_QUIT = 1003;

HWND g_hwnd = nullptr;
HICON g_iconBig = nullptr, g_iconSmall = nullptr;
NOTIFYICONDATAW g_nid{};
UINT g_taskbarCreated = 0;
bool g_quitting = false;
bool g_mica = false;
bool g_hookOk = false;

ComPtr<ICoreWebView2Controller> g_controller;
ComPtr<ICoreWebView2> g_webview;
bool g_uiReady = false;

Json g_config;
std::string g_lastStatus;
bool g_lowNotified = false;
std::string g_lastUpdate;          // son güncelleme denetimi sonucu (arayüz yeniden yüklenince tekrar gönderilir)
std::string g_updateNotifiedFor;   // tepsi bildirimi gösterilen sürüm
constexpr UINT_PTR ID_TIMER_UPDATE = 2001;
constexpr UINT kUpdateFirstDelay = 15 * 1000, kUpdateInterval = 24 * 60 * 60 * 1000;
std::wstring g_trayTip = L"Zeron Control";

std::wstring g_exeDir, g_dataDir, g_configPath;

// ---------- yardımcılar ----------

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

std::wstring KnownFolder(REFKNOWNFOLDERID id) {
    PWSTR p = nullptr;
    std::wstring out;
    if (SUCCEEDED(SHGetKnownFolderPath(id, 0, nullptr, &p))) out = p;
    CoTaskMemFree(p);
    return out;
}

void InitPaths() {
    wchar_t buf[MAX_PATH];
    GetModuleFileNameW(nullptr, buf, MAX_PATH);
    g_exeDir = buf;
    g_exeDir = g_exeDir.substr(0, g_exeDir.find_last_of(L"\\/"));
    g_dataDir = KnownFolder(FOLDERID_RoamingAppData) + L"\\ZeronControl";
    CreateDirectoryW(g_dataDir.c_str(), nullptr);
    g_configPath = g_dataDir + L"\\config.json";
}

// ---------- ayarlar ----------

Json DefaultConfig() {
    return Json::parse(R"({"settings":{"autostart":false,"closeToTray":true,"notify":true,"lowBattery":20,
        "theme":"dark","pollDongle":true,"enabled":true,"autoUpdate":true},"macros":[],"remaps":[]})");
}

const Json& Settings() { return g_config["settings"]; }

// ---------- dil ----------
// Öncelik: Ayarlar'daki seçim > kurulumun yazdığı dil (HKCU\Software\ZeronControl\Language) > Windows dili
std::string Lang() {
    std::string l = Settings()["language"].str();
    if (l == "tr" || l == "en") return l;
    wchar_t buf[16] = {};
    DWORD sz = sizeof(buf);
    if (RegGetValueW(HKEY_CURRENT_USER, L"Software\\ZeronControl", L"Language", RRF_RT_REG_SZ, nullptr, buf, &sz) == ERROR_SUCCESS) {
        if (!wcscmp(buf, L"tr")) return "tr";
        if (!wcscmp(buf, L"en")) return "en";
    }
    return PRIMARYLANGID(GetUserDefaultUILanguage()) == LANG_TURKISH ? "tr" : "en";
}

const wchar_t* T(const wchar_t* tr, const wchar_t* en) { return Lang() == "en" ? en : tr; }

void LoadConfig() {
    std::ifstream f(g_configPath, std::ios::binary);
    if (f) {
        std::stringstream ss;
        ss << f.rdbuf();
        bool ok = false;
        Json j = Json::parse(ss.str(), &ok);
        if (ok && j.t == Json::Obj) { g_config = j; return; }
        // bozuk dosyayı sakla, varsayılanla devam et
        MoveFileExW(g_configPath.c_str(), (g_configPath + L".bozuk").c_str(), MOVEFILE_REPLACE_EXISTING);
    }
    g_config = DefaultConfig();
}

void WriteConfig() {
    std::wstring tmp = g_configPath + L".tmp";
    {
        std::ofstream f(tmp, std::ios::binary | std::ios::trunc);
        f << g_config.dump();
    }
    MoveFileExW(tmp.c_str(), g_configPath.c_str(), MOVEFILE_REPLACE_EXISTING);
}

bool AutostartEnabled() {
    HKEY k;
    if (RegOpenKeyExW(HKEY_CURRENT_USER, kRunKey, 0, KEY_READ, &k) != ERROR_SUCCESS) return false;
    bool on = RegQueryValueExW(k, kRunValue, nullptr, nullptr, nullptr, nullptr) == ERROR_SUCCESS;
    RegCloseKey(k);
    return on;
}

void SetAutostart(bool on) {
    HKEY k;
    if (RegOpenKeyExW(HKEY_CURRENT_USER, kRunKey, 0, KEY_SET_VALUE, &k) != ERROR_SUCCESS) return;
    if (on) {
        wchar_t exe[MAX_PATH];
        GetModuleFileNameW(nullptr, exe, MAX_PATH);
        std::wstring cmd = L"\"" + std::wstring(exe) + L"\" --minimized";
        RegSetValueExW(k, kRunValue, 0, REG_SZ, (const BYTE*)cmd.c_str(), (DWORD)((cmd.size() + 1) * sizeof(wchar_t)));
    } else {
        RegDeleteValueW(k, kRunValue);
    }
    RegCloseKey(k);
}

void ApplyTheme() {
    BOOL dark = Settings()["theme"].str("dark") != "light";
    DwmSetWindowAttribute(g_hwnd, 20 /*DWMWA_USE_IMMERSIVE_DARK_MODE*/, &dark, sizeof dark);
}

void ApplyConfig() {
    macro::Apply(g_config);
    macro::SetEnabled(Settings()["enabled"].boolean(true));
    device::SetPollDongle(Settings()["pollDongle"].boolean(true));
    bool wantAuto = Settings()["autostart"].boolean(false);
    if (wantAuto != AutostartEnabled()) SetAutostart(wantAuto);
    ApplyTheme();
}

// ---------- arayüz iletişimi ----------

void SendToUi(const std::string& json) {
    if (g_webview && g_uiReady) g_webview->PostWebMessageAsJson(Wide(json).c_str());
}

void SendConfig(const char* type) {
    Json j = Json::O();
    j.set("type", Json::S(type));
    j.set("config", g_config);
    j.set("version", Json::S(kVersion));
    j.set("hookOk", Json::B(g_hookOk));
    j.set("mica", Json::B(g_mica));
    j.set("configPath", Json::S(Utf8(g_configPath)));
    SendToUi(j.dump());
}

void ShowMain() {
    ShowWindow(g_hwnd, IsIconic(g_hwnd) ? SW_RESTORE : SW_SHOW);
    SetForegroundWindow(g_hwnd);
}

void SetEnabledFromTray(bool on) {
    Json s = Settings();
    s.set("enabled", Json::B(on));
    g_config.set("settings", s);
    WriteConfig();
    ApplyConfig();
    SendConfig("config");
}

void HandleUiMessage(const std::string& text) {
    bool ok = false;
    Json msg = Json::parse(text, &ok);
    if (!ok) return;
    std::string cmd = msg["cmd"].str();

    if (cmd == "ready") {
        g_uiReady = true;
        SendConfig("init");
        if (!g_lastStatus.empty()) SendToUi(g_lastStatus);
        if (!g_lastUpdate.empty()) SendToUi(g_lastUpdate);
    } else if (cmd == "saveConfig") {
        if (msg["config"].t == Json::Obj) {
            g_config = msg["config"];
            WriteConfig();
            ApplyConfig();
        }
    } else if (cmd == "captureKey") {
        macro::StartCapture();
    } else if (cmd == "startRecord") {
        macro::StartRecord();
    } else if (cmd == "stopModes") {
        macro::StopModes();
    } else if (cmd == "playMacro") {
        macro::Play(msg["macro"]);
    } else if (cmd == "stopMacros") {
        macro::StopAll();
    } else if (cmd == "pickFile") {
        wchar_t file[MAX_PATH * 4] = {};
        OPENFILENAMEW ofn{sizeof(ofn)};
        ofn.hwndOwner = g_hwnd;
        ofn.lpstrFilter = T(L"Programlar ve kısayollar (*.exe;*.lnk;*.bat;*.cmd)\0*.exe;*.lnk;*.bat;*.cmd\0Tüm dosyalar (*.*)\0*.*\0",
                            L"Programs and shortcuts (*.exe;*.lnk;*.bat;*.cmd)\0*.exe;*.lnk;*.bat;*.cmd\0All files (*.*)\0*.*\0");
        ofn.lpstrFile = file;
        ofn.nMaxFile = (DWORD)std::size(file);
        ofn.lpstrTitle = T(L"Açılacak programı veya dosyayı seç", L"Select a program or file to open");
        ofn.Flags = OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NODEREFERENCELINKS | OFN_NOCHANGEDIR;
        Json out = Json::O();
        out.set("type", Json::S("filePicked"));
        out.set("path", Json::S(GetOpenFileNameW(&ofn) ? Utf8(file) : ""));
        SendToUi(out.dump());
    } else if (cmd == "liveKeys") {
        macro::SetLive(msg["on"].boolean());
    } else if (cmd == "layoutInfo") {
        // Tarama kodlarını kullanıcının klavye düzenine göre VK ve etikete çevir (Türkçe Q: Ğ, Ü, Ş, İ, Ö, Ç ...)
        Json out = Json::O();
        out.set("type", Json::S("layoutInfo"));
        Json keys = Json::A();
        HKL hkl = GetKeyboardLayout(0);
        const Json& req = msg["keys"];
        for (size_t i = 0; i < req.size(); ++i) {
            int sc = req[i]["sc"].integer(0) & 0xFF;
            bool ext = req[i]["ext"].boolean();
            if (!sc) continue;
            UINT vk = MapVirtualKeyExW(ext ? (0xE000u | sc) : (UINT)sc, MAPVK_VSC_TO_VK_EX, hkl);
            wchar_t name[64] = {};
            int n = GetKeyNameTextW((LONG)((sc << 16) | (ext ? (1 << 24) : 0)), name, 64);
            Json k = Json::O();
            k.set("sc", Json::N(sc));
            k.set("ext", Json::B(ext));
            k.set("vk", Json::N(vk));
            k.set("label", Json::S(Utf8(std::wstring(name, n > 0 ? n : 0))));
            keys.push(k);
        }
        out.set("keys", keys);
        SendToUi(out.dump());
    } else if (cmd == "checkUpdate") {
        update::CheckAsync(g_hwnd, kVersion, true);
    } else if (cmd == "installUpdate") {
        update::InstallAsync(g_hwnd, Lang());
    } else if (cmd == "refresh") {
        device::RefreshNow();
    } else if (cmd == "openConfigFolder") {
        ShellExecuteW(nullptr, L"open", g_dataDir.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
    } else if (cmd == "hide") {
        ShowWindow(g_hwnd, SW_HIDE);
    } else if (cmd == "quit") {
        g_quitting = true;
        DestroyWindow(g_hwnd);
    }
}

// ---------- tepsi ----------

void UpdateTray() {
    wcsncpy_s(g_nid.szTip, g_trayTip.c_str(), _TRUNCATE);
    g_nid.uFlags = NIF_TIP | NIF_SHOWTIP;
    Shell_NotifyIconW(NIM_MODIFY, &g_nid);
}

void AddTray() {
    g_nid = {};
    g_nid.cbSize = sizeof(g_nid);
    g_nid.hWnd = g_hwnd;
    g_nid.uID = 1;
    g_nid.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP | NIF_SHOWTIP;
    g_nid.uCallbackMessage = WM_APP_TRAY;
    g_nid.hIcon = g_iconSmall;
    wcsncpy_s(g_nid.szTip, g_trayTip.c_str(), _TRUNCATE);
    Shell_NotifyIconW(NIM_ADD, &g_nid);
    g_nid.uVersion = NOTIFYICON_VERSION_4;
    Shell_NotifyIconW(NIM_SETVERSION, &g_nid);
}

void Balloon(const std::wstring& title, const std::wstring& text) {
    NOTIFYICONDATAW n = g_nid;
    n.uFlags = NIF_INFO;
    n.dwInfoFlags = NIIF_WARNING;
    wcsncpy_s(n.szInfoTitle, title.c_str(), _TRUNCATE);
    wcsncpy_s(n.szInfo, text.c_str(), _TRUNCATE);
    Shell_NotifyIconW(NIM_MODIFY, &n);
}

void TrayMenu(int x, int y) {
    HMENU m = CreatePopupMenu();
    bool enabled = macro::Enabled();
    AppendMenuW(m, MF_STRING, ID_TRAY_OPEN, T(L"Zeron Control'ü aç", L"Open Zeron Control"));
    AppendMenuW(m, MF_STRING | (enabled ? MF_CHECKED : 0), ID_TRAY_TOGGLE, T(L"Makrolar ve tuş atamaları etkin", L"Macros and key actions enabled"));
    AppendMenuW(m, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(m, MF_STRING, ID_TRAY_QUIT, T(L"Çıkış", L"Exit"));
    SetMenuDefaultItem(m, ID_TRAY_OPEN, FALSE);
    SetForegroundWindow(g_hwnd);
    UINT id = TrackPopupMenu(m, TPM_RETURNCMD | TPM_RIGHTBUTTON | TPM_BOTTOMALIGN, x, y, 0, g_hwnd, nullptr);
    DestroyMenu(m);
    if (id == ID_TRAY_OPEN) ShowMain();
    else if (id == ID_TRAY_TOGGLE) SetEnabledFromTray(!enabled);
    else if (id == ID_TRAY_QUIT) { g_quitting = true; DestroyWindow(g_hwnd); }
}

// ---------- durum ----------

void OnStatus(const std::string& s) {
    g_lastStatus = s;
    SendToUi(s);

    Json st = Json::parse(s);
    std::string mode = st["mode"].str("none");
    int battery = st["battery"].integer(-1);
    std::wstring tip = L"Zeron Control - ";
    tip += mode == "none" ? std::wstring(T(L"bağlı değil", L"not connected")) : Wide(mode);
    if (battery >= 0) tip += Lang() == "en" ? L" · " + std::to_wstring(battery) + L"%" : L" · %" + std::to_wstring(battery);
    if (tip != g_trayTip) { g_trayTip = tip; UpdateTray(); }

    int threshold = Settings()["lowBattery"].integer(20);
    if (battery >= 0) {
        if (battery <= threshold && !g_lowNotified) {
            g_lowNotified = true;
            if (Settings()["notify"].boolean(true))
                Balloon(T(L"Klavye pili düşük", L"Keyboard battery low"),
                        Lang() == "en" ? L"Rampage Zeron battery is at " + std::to_wstring(battery) + L"%. Remember to charge it."
                                       : L"Rampage Zeron pili %" + std::to_wstring(battery) + L". Şarja takmayı unutma.");
        } else if (battery > threshold + 3) {
            g_lowNotified = false;
        }
    }
}

// ---------- simge (çalışma anında çizilir) ----------

HICON MakeIcon(int size) {
    BITMAPV5HEADER bh{};
    bh.bV5Size = sizeof(bh);
    bh.bV5Width = size;
    bh.bV5Height = -size;
    bh.bV5Planes = 1;
    bh.bV5BitCount = 32;
    bh.bV5Compression = BI_BITFIELDS;
    bh.bV5RedMask = 0x00FF0000;
    bh.bV5GreenMask = 0x0000FF00;
    bh.bV5BlueMask = 0x000000FF;
    bh.bV5AlphaMask = 0xFF000000;
    void* bits = nullptr;
    HDC dc = GetDC(nullptr);
    HBITMAP color = CreateDIBSection(dc, (BITMAPINFO*)&bh, DIB_RGB_COLORS, &bits, nullptr, 0);
    ReleaseDC(nullptr, dc);
    auto* px = static_cast<UINT32*>(bits);

    const double s = size, r = s * 0.24;
    auto roundRect = [](double x, double y, double x0, double y0, double x1, double y1, double rad) {
        double cx = std::fmax(x0 + rad, std::fmin(x, x1 - rad));
        double cy = std::fmax(y0 + rad, std::fmin(y, y1 - rad));
        return std::hypot(x - cx, y - cy) - rad;  // < 0 içeride
    };
    // tuş ızgarası: 3 satır
    const double pad = s * 0.2, kx0 = pad, kx1 = s - pad, ky0 = s * 0.3, ky1 = s * 0.72;
    for (int y = 0; y < size; ++y)
        for (int x = 0; x < size; ++x) {
            double fx = x + 0.5, fy = y + 0.5;
            double d = roundRect(fx, fy, 0, 0, s, s, r);
            double a = std::fmin(1.0, std::fmax(0.0, 0.5 - d));
            // mor -> camgöbeği degrade
            double t = (fx + fy) / (2 * s);
            double R = 124 + (34 - 124) * t, G = 92 + (211 - 92) * t, B = 255 + (238 - 255) * t;
            // tuşlar
            if (fx > kx0 && fx < kx1 && fy > ky0 && fy < ky1) {
                double rowH = (ky1 - ky0) / 3, colW = (kx1 - kx0) / 4;
                int row = (int)((fy - ky0) / rowH);
                double lx = fx - kx0, ly = fy - ky0 - row * rowH;
                bool key;
                if (row == 2) key = lx > colW * 0.6 && lx < (kx1 - kx0) - colW * 0.6 && ly > rowH * 0.18 && ly < rowH * 0.82;
                else {
                    double cx = std::fmod(lx, colW);
                    key = cx > colW * 0.16 && cx < colW * 0.84 && ly > rowH * 0.18 && ly < rowH * 0.82;
                }
                if (key) { R = 255; G = 255; B = 255; }
            }
            UINT32 A = (UINT32)(a * 255 + 0.5);
            px[y * size + x] = (A << 24) | ((UINT32)(R * a) << 16) | ((UINT32)(G * a) << 8) | (UINT32)(B * a);
        }
    HBITMAP mask = CreateBitmap(size, size, 1, 1, nullptr);
    ICONINFO ii{TRUE, 0, 0, mask, color};
    HICON icon = CreateIconIndirect(&ii);
    DeleteObject(mask);
    DeleteObject(color);
    return icon;
}

// ---------- WebView2 ----------

void ResizeWebView() {
    if (!g_controller) return;
    RECT rc;
    GetClientRect(g_hwnd, &rc);
    g_controller->put_Bounds(rc);
}

void CreateWebView() {
    std::wstring udf = KnownFolder(FOLDERID_LocalAppData) + L"\\ZeronControl\\WebView2";
    CreateCoreWebView2EnvironmentWithOptions(
        nullptr, udf.c_str(), nullptr,
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
            [](HRESULT hr, ICoreWebView2Environment* env) -> HRESULT {
                if (FAILED(hr) || !env) {
                    MessageBoxW(g_hwnd, T(L"WebView2 başlatılamadı. Microsoft Edge WebView2 Runtime kurulu olmalı.",
                                         L"WebView2 could not be started. Microsoft Edge WebView2 Runtime must be installed."), kTitle, MB_ICONERROR);
                    return S_OK;
                }
                env->CreateCoreWebView2Controller(
                    g_hwnd, Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
                                [](HRESULT hr, ICoreWebView2Controller* ctrl) -> HRESULT {
                                    if (FAILED(hr) || !ctrl) return S_OK;
                                    g_controller = ctrl;
                                    g_controller->get_CoreWebView2(&g_webview);

                                    ComPtr<ICoreWebView2Controller2> c2;
                                    if (SUCCEEDED(g_controller.As(&c2))) {
                                        COREWEBVIEW2_COLOR transparent{0, 0, 0, 0};
                                        c2->put_DefaultBackgroundColor(transparent);
                                    }

                                    ComPtr<ICoreWebView2Settings> st;
                                    g_webview->get_Settings(&st);
                                    st->put_AreDefaultContextMenusEnabled(FALSE);
                                    st->put_IsStatusBarEnabled(FALSE);
                                    st->put_IsZoomControlEnabled(FALSE);
#ifndef _DEBUG
                                    st->put_AreDevToolsEnabled(FALSE);
#endif
                                    ComPtr<ICoreWebView2Settings3> st3;
                                    if (SUCCEEDED(st.As(&st3))) st3->put_AreBrowserAcceleratorKeysEnabled(FALSE);

                                    g_webview->add_WebMessageReceived(
                                        Callback<ICoreWebView2WebMessageReceivedEventHandler>(
                                            [](ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
                                                LPWSTR s = nullptr;
                                                if (SUCCEEDED(args->TryGetWebMessageAsString(&s)) && s) {
                                                    HandleUiMessage(Utf8(s));
                                                    CoTaskMemFree(s);
                                                }
                                                return S_OK;
                                            })
                                            .Get(),
                                        nullptr);

                                    ComPtr<ICoreWebView2_3> wv3;
                                    std::wstring ui = g_exeDir + L"\\ui";
                                    if (SUCCEEDED(g_webview.As(&wv3)))
                                        wv3->SetVirtualHostNameToFolderMapping(L"zeron.app", ui.c_str(),
                                                                               COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_ALLOW);
                                    ResizeWebView();
                                    g_webview->Navigate((L"https://zeron.app/index.html?lang=" + Wide(Lang())).c_str());
                                    return S_OK;
                                })
                                .Get());
                return S_OK;
            })
            .Get());
}

// ---------- pencere ----------

LRESULT CALLBACK WndProc(HWND h, UINT msg, WPARAM wp, LPARAM lp) {
    if (msg == g_taskbarCreated && g_taskbarCreated) { AddTray(); return 0; }
    switch (msg) {
    case WM_SIZE:
        ResizeWebView();
        if (g_controller) g_controller->put_IsVisible(wp != SIZE_MINIMIZED);
        return 0;
    case WM_GETMINMAXINFO: {
        UINT dpi = GetDpiForWindow(h);
        auto* mm = reinterpret_cast<MINMAXINFO*>(lp);
        mm->ptMinTrackSize = {MulDiv(980, dpi, 96), MulDiv(640, dpi, 96)};
        return 0;
    }
    case WM_DPICHANGED: {
        auto* r = reinterpret_cast<RECT*>(lp);
        SetWindowPos(h, nullptr, r->left, r->top, r->right - r->left, r->bottom - r->top, SWP_NOZORDER | SWP_NOACTIVATE);
        return 0;
    }
    case WM_CLOSE:
        if (!g_quitting && Settings()["closeToTray"].boolean(true)) {
            ShowWindow(h, SW_HIDE);
            return 0;
        }
        DestroyWindow(h);
        return 0;
    case WM_APP_SHOW:
        ShowMain();
        return 0;
    case WM_APP_TRAY:
        switch (LOWORD(lp)) {
        case NIN_SELECT:
        case NIN_KEYSELECT:
        case WM_LBUTTONUP:
            ShowMain();
            break;
        case WM_CONTEXTMENU:
            TrayMenu(GET_X_LPARAM(wp), GET_Y_LPARAM(wp));
            break;
        }
        return 0;
    case device::WM_APP_STATUS: {
        auto* s = reinterpret_cast<std::string*>(lp);
        OnStatus(*s);
        delete s;
        return 0;
    }
    case WM_TIMER:
        if (wp == ID_TIMER_UPDATE) {
            SetTimer(h, ID_TIMER_UPDATE, kUpdateInterval, nullptr);
            if (Settings()["autoUpdate"].boolean(true)) update::CheckAsync(h, kVersion, false);
        }
        return 0;
    case update::WM_APP_UPDATE: {
        auto* s = reinterpret_cast<std::string*>(lp);
        Json j = Json::parse(*s);
        std::string type = j["type"].str();
        if (type == "update") g_lastUpdate = *s;
        SendToUi(*s);
        delete s;
        if (type == "updateLaunched") {
            // kurulum uygulamayı kapatıp yeniden açacak
            g_quitting = true;
            DestroyWindow(h);
        } else if (type == "update" && j["state"].str() == "available" && !j["manual"].boolean() &&
                   !IsWindowVisible(h) && g_updateNotifiedFor != j["latest"].str()) {
            g_updateNotifiedFor = j["latest"].str();
            std::wstring v = Wide(j["latest"].str());
            Balloon(T(L"Yeni sürüm hazır", L"Update available"),
                    Lang() == "en" ? L"Zeron Control " + v + L" is available. Open the app to update."
                                   : L"Zeron Control " + v + L" çıktı. Güncellemek için uygulamayı aç.");
        }
        return 0;
    }
    case macro::WM_APP_HOOK: {
        auto* s = reinterpret_cast<std::string*>(lp);
        SendToUi(*s);
        delete s;
        return 0;
    }
    case WM_DESTROY:
        device::Stop();
        macro::Uninstall();
        Shell_NotifyIconW(NIM_DELETE, &g_nid);
        g_controller.Reset();
        g_webview.Reset();
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(h, msg, wp, lp);
}

}  // namespace

int WINAPI wWinMain(HINSTANCE inst, HINSTANCE, PWSTR cmdLine, int) {
    HANDLE single = CreateMutexW(nullptr, TRUE, L"ZeronControl.SingleInstance");
    if (GetLastError() == ERROR_ALREADY_EXISTS) {
        if (HWND other = FindWindowW(kClass, nullptr)) PostMessageW(other, WM_APP_SHOW, 0, 0);
        return 0;
    }
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    InitPaths();
    LoadConfig();

    bool startHidden = cmdLine && wcsstr(cmdLine, L"--minimized");
    g_iconBig = MakeIcon(GetSystemMetrics(SM_CXICON) * 2);
    g_iconSmall = MakeIcon(GetSystemMetrics(SM_CXSMICON));

    WNDCLASSEXW wc{sizeof(wc)};
    wc.lpfnWndProc = WndProc;
    wc.hInstance = inst;
    wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)GetStockObject(BLACK_BRUSH);
    wc.lpszClassName = kClass;
    wc.hIcon = g_iconBig;
    wc.hIconSm = g_iconSmall;
    RegisterClassExW(&wc);

    UINT dpi = GetDpiForSystem();
    int w = MulDiv(1180, dpi, 96), hgt = MulDiv(760, dpi, 96);
    RECT wa;
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
    g_hwnd = CreateWindowExW(0, kClass, kTitle, WS_OVERLAPPEDWINDOW, wa.left + (wa.right - wa.left - w) / 2,
                             wa.top + (wa.bottom - wa.top - hgt) / 2, w, hgt, nullptr, nullptr, inst, nullptr);

    // Windows 11 Mica arka planı
    ApplyTheme();
    int backdrop = 2;  // DWMSBT_MAINWINDOW
    g_mica = SUCCEEDED(DwmSetWindowAttribute(g_hwnd, 38 /*DWMWA_SYSTEMBACKDROP_TYPE*/, &backdrop, sizeof backdrop));
    if (g_mica) {
        MARGINS m{-1, -1, -1, -1};
        DwmExtendFrameIntoClientArea(g_hwnd, &m);
    }

    g_taskbarCreated = RegisterWindowMessageW(L"TaskbarCreated");
    AddTray();
    g_hookOk = macro::Install(g_hwnd);
    ApplyConfig();
    device::Start(g_hwnd);
    SetTimer(g_hwnd, ID_TIMER_UPDATE, kUpdateFirstDelay, nullptr);
    CreateWebView();

    if (!startHidden) {
        ShowWindow(g_hwnd, SW_SHOW);
        UpdateWindow(g_hwnd);
    }

    MSG m;
    while (GetMessageW(&m, nullptr, 0, 0)) {
        TranslateMessage(&m);
        DispatchMessageW(&m);
    }
    CoUninitialize();
    if (single) CloseHandle(single);
    return 0;
}
