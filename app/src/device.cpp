#include "device.h"

#include <initguid.h>
#include <devpkey.h>
#include <setupapi.h>
#include <hidsdi.h>

#include <algorithm>
#include <atomic>
#include <cwctype>
#include <thread>
#include <vector>

#include "json.h"

// Windows'un Bluetooth pil özelliği (Ayarlar > Bluetooth'taki yüzde)
DEFINE_DEVPROPKEY(PKEY_BtBatteryLevel, 0x104EA319, 0x6EE2, 0x4701, 0xBD, 0x47, 0x8D, 0xDB, 0xF4, 0x25, 0xBB, 0xE5, 2);
DEFINE_DEVPROPKEY(PKEY_BtBatteryTime, 0x104EA319, 0x6EE2, 0x4701, 0xBD, 0x47, 0x8D, 0xDB, 0xF4, 0x25, 0xBB, 0xE5, 7);

namespace device {
namespace {

HWND g_target = nullptr;
std::thread g_thread;
std::atomic<bool> g_run{false};
std::atomic<bool> g_pollDongle{true};
HANDLE g_wake = nullptr;

std::string Utf8(const std::wstring& w) {
    if (w.empty()) return {};
    int n = WideCharToMultiByte(CP_UTF8, 0, w.data(), (int)w.size(), nullptr, 0, nullptr, nullptr);
    std::string s(n, '\0');
    WideCharToMultiByte(CP_UTF8, 0, w.data(), (int)w.size(), s.data(), n, nullptr, nullptr);
    return s;
}

std::wstring Upper(std::wstring s) {
    std::transform(s.begin(), s.end(), s.begin(), [](wchar_t c) { return (wchar_t)towupper(c); });
    return s;
}

double FileTimeToEpochMs(const FILETIME& ft) {
    ULARGE_INTEGER u;
    u.LowPart = ft.dwLowDateTime;
    u.HighPart = ft.dwHighDateTime;
    if (u.QuadPart < 116444736000000000ULL) return 0;
    return (double)((u.QuadPart - 116444736000000000ULL) / 10000ULL);
}

// ---------- 2.4G alıcısı ----------

std::wstring FindDonglePath() {
    GUID hidGuid;
    HidD_GetHidGuid(&hidGuid);
    HDEVINFO di = SetupDiGetClassDevsW(&hidGuid, nullptr, nullptr, DIGCF_PRESENT | DIGCF_DEVICEINTERFACE);
    if (di == INVALID_HANDLE_VALUE) return L"";
    std::wstring found;
    SP_DEVICE_INTERFACE_DATA ifd{sizeof(ifd)};
    for (DWORD i = 0; SetupDiEnumDeviceInterfaces(di, nullptr, &hidGuid, i, &ifd); ++i) {
        DWORD need = 0;
        SetupDiGetDeviceInterfaceDetailW(di, &ifd, nullptr, 0, &need, nullptr);
        if (!need) continue;
        std::vector<BYTE> buf(need);
        auto* det = reinterpret_cast<SP_DEVICE_INTERFACE_DETAIL_DATA_W*>(buf.data());
        det->cbSize = sizeof(SP_DEVICE_INTERFACE_DETAIL_DATA_W);
        if (!SetupDiGetDeviceInterfaceDetailW(di, &ifd, det, need, nullptr, nullptr)) continue;
        std::wstring p = Upper(det->DevicePath);
        // Kontrol kanalı: arayüz 2, koleksiyon 2 (usage page 0xFFB5)
        if (p.find(L"VID_32C2&PID_0018&MI_02&COL02") != std::wstring::npos) {
            found = det->DevicePath;
            break;
        }
    }
    SetupDiDestroyDeviceInfoList(di);
    return found;
}

// Alıcıya 01 (durum okuma) komutu gönderir.
// Cevap: B5 01 01 38 <adr0> <adr1> <adr2> 00 -> adres baytları doluysa klavye 2.4G'ye bağlı.
// Dönüş: 1 bağlı, 0 bağlı değil, -1 okunamadı.
int QueryDongleLink(const std::wstring& path) {
    HANDLE h = CreateFileW(path.c_str(), GENERIC_READ | GENERIC_WRITE, FILE_SHARE_READ | FILE_SHARE_WRITE, nullptr,
                           OPEN_EXISTING, FILE_FLAG_OVERLAPPED, nullptr);
    if (h == INVALID_HANDLE_VALUE) return -1;
    OVERLAPPED ov{};
    ov.hEvent = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    int result = -1;

    auto waitIo = [&](DWORD ms, DWORD& got) -> bool {
        if (WaitForSingleObject(ov.hEvent, ms) != WAIT_OBJECT_0) {
            CancelIo(h);
            GetOverlappedResult(h, &ov, &got, TRUE);  // iptalin bitmesini bekle
            return false;
        }
        return GetOverlappedResult(h, &ov, &got, FALSE) != FALSE;
    };

    do {
        BYTE out[8] = {0xB5, 0x01, 0, 0, 0, 0, 0, 0};
        DWORD got = 0;
        ResetEvent(ov.hEvent);
        if (!WriteFile(h, out, sizeof out, nullptr, &ov) && GetLastError() != ERROR_IO_PENDING) break;
        if (!waitIo(500, got)) break;

        ULONGLONG deadline = GetTickCount64() + 600;
        while (GetTickCount64() < deadline) {
            BYTE in[8] = {};
            ResetEvent(ov.hEvent);
            if (!ReadFile(h, in, sizeof in, nullptr, &ov) && GetLastError() != ERROR_IO_PENDING) break;
            DWORD left = (DWORD)(deadline - std::min(deadline, GetTickCount64()));
            if (!waitIo(left, got)) break;
            if (got >= 8 && in[0] == 0xB5 && in[1] == 0x01) {
                result = (in[4] | in[5] | in[6]) ? 1 : 0;
                break;
            }
        }
    } while (false);

    CloseHandle(ov.hEvent);
    CloseHandle(h);
    return result;
}

// ---------- Bluetooth ----------

struct BtDevice {
    std::wstring name, mac;
    int battery = -1;
    double batteryTime = 0;
    bool connected = false;
};

std::vector<std::wstring> PresentHidInstanceIds() {
    std::vector<std::wstring> ids;
    HDEVINFO di = SetupDiGetClassDevsW(nullptr, L"HID", nullptr, DIGCF_ALLCLASSES | DIGCF_PRESENT);
    if (di == INVALID_HANDLE_VALUE) return ids;
    SP_DEVINFO_DATA dev{sizeof(dev)};
    wchar_t buf[512];
    for (DWORD i = 0; SetupDiEnumDeviceInfo(di, i, &dev); ++i)
        if (SetupDiGetDeviceInstanceIdW(di, &dev, buf, 512, nullptr)) ids.push_back(Upper(buf));
    SetupDiDestroyDeviceInfoList(di);
    return ids;
}

std::vector<BtDevice> ZeronBtDevices() {
    std::vector<BtDevice> out;
    HDEVINFO di = SetupDiGetClassDevsW(nullptr, L"BTHLE", nullptr, DIGCF_ALLCLASSES);  // eşleşmiş tümü
    if (di == INVALID_HANDLE_VALUE) return out;
    SP_DEVINFO_DATA dev{sizeof(dev)};
    wchar_t idBuf[512];
    for (DWORD i = 0; SetupDiEnumDeviceInfo(di, i, &dev); ++i) {
        if (!SetupDiGetDeviceInstanceIdW(di, &dev, idBuf, 512, nullptr)) continue;
        std::wstring id = Upper(idBuf);
        if (id.rfind(L"BTHLE\\DEV_", 0) != 0) continue;  // sadece cihaz düğümleri, servisler değil
        DEVPROPTYPE type = 0;
        wchar_t name[256] = {};
        if (!SetupDiGetDevicePropertyW(di, &dev, &DEVPKEY_Device_FriendlyName, &type, (PBYTE)name, sizeof(name), nullptr, 0))
            continue;
        if (Upper(name).find(L"ZERON") == std::wstring::npos) continue;

        BtDevice d;
        d.name = name;
        d.mac = id.substr(10, 12);
        BYTE level = 0;
        if (SetupDiGetDevicePropertyW(di, &dev, &PKEY_BtBatteryLevel, &type, &level, sizeof level, nullptr, 0) &&
            type == DEVPROP_TYPE_BYTE)
            d.battery = level;
        FILETIME ft{};
        if (SetupDiGetDevicePropertyW(di, &dev, &PKEY_BtBatteryTime, &type, (PBYTE)&ft, sizeof ft, nullptr, 0) &&
            type == DEVPROP_TYPE_FILETIME)
            d.batteryTime = FileTimeToEpochMs(ft);
        out.push_back(d);
    }
    SetupDiDestroyDeviceInfoList(di);

    // Bağlıyken klavyenin BT HID koleksiyonları sistemde "mevcut" olur.
    auto hids = PresentHidInstanceIds();
    for (auto& d : out)
        for (auto& h : hids)
            if (h.find(d.mac) != std::wstring::npos) { d.connected = true; break; }
    return out;
}

std::string ModeFromName(const std::wstring& name) {
    std::wstring u = Upper(name);
    for (int k = 1; k <= 5; ++k)
        if (u.find(L"BT" + std::to_wstring(k)) != std::wstring::npos) return "BT" + std::to_string(k);
    return "BT1";
}

std::string BuildStatus() {
    Json st = Json::O();
    st.set("type", Json::S("status"));

    // Alıcı
    std::wstring path = FindDonglePath();
    int linked = -1;
    if (!path.empty() && g_pollDongle) linked = QueryDongleLink(path);
    Json dongle = Json::O();
    dongle.set("present", Json::B(!path.empty()));
    dongle.set("linked", Json::N(linked));
    dongle.set("polled", Json::B(g_pollDongle.load()));
    st.set("dongle", dongle);

    // Bluetooth
    auto bts = ZeronBtDevices();
    Json devs = Json::A();
    const BtDevice* active = nullptr;
    const BtDevice* newest = nullptr;
    for (auto& d : bts) {
        Json j = Json::O();
        j.set("name", Json::S(Utf8(d.name)));
        j.set("mac", Json::S(Utf8(d.mac)));
        j.set("slot", Json::S(ModeFromName(d.name)));
        j.set("connected", Json::B(d.connected));
        j.set("battery", Json::N(d.battery));
        j.set("batteryTime", Json::N(d.batteryTime));
        devs.push(j);
        if (d.connected && !active) active = &d;
        if (d.battery >= 0 && (!newest || d.batteryTime > newest->batteryTime)) newest = &d;
    }
    st.set("bt", devs);

    std::string mode = "none";
    if (active) mode = ModeFromName(active->name);
    else if (linked == 1) mode = "2.4G";
    st.set("mode", Json::S(mode));

    // Pil: bağlı BT cihazından canlı; değilse en son BT ölçümü (aynı fiziksel pil)
    if (active && active->battery >= 0) {
        st.set("battery", Json::N(active->battery));
        st.set("batteryTime", Json::N(active->batteryTime));
        st.set("batterySource", Json::S("live"));
    } else if (newest) {
        st.set("battery", Json::N(newest->battery));
        st.set("batteryTime", Json::N(newest->batteryTime));
        st.set("batterySource", Json::S("last"));
    } else {
        st.set("battery", Json::N(-1));
        st.set("batteryTime", Json::N(0));
        st.set("batterySource", Json::S("none"));
    }
    FILETIME now;
    GetSystemTimeAsFileTime(&now);
    st.set("time", Json::N(FileTimeToEpochMs(now)));
    return st.dump();
}

void Loop() {
    while (g_run) {
        std::string s = BuildStatus();
        if (g_target) PostMessageW(g_target, WM_APP_STATUS, 0, (LPARAM) new std::string(std::move(s)));
        WaitForSingleObject(g_wake, 4000);
    }
}

}  // namespace

void Start(HWND target) {
    g_target = target;
    g_wake = CreateEventW(nullptr, FALSE, FALSE, nullptr);
    g_run = true;
    g_thread = std::thread(Loop);
}

void Stop() {
    g_run = false;
    if (g_wake) SetEvent(g_wake);
    if (g_thread.joinable()) g_thread.join();
    if (g_wake) CloseHandle(g_wake);
    g_wake = nullptr;
    g_target = nullptr;
}

void RefreshNow() {
    if (g_wake) SetEvent(g_wake);
}

void SetPollDongle(bool on) { g_pollDongle = on; }

}  // namespace device
