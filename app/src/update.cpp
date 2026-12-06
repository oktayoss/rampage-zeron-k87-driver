#include "update.h"

#include <shellapi.h>
#include <winhttp.h>

#include <atomic>
#include <fstream>
#include <functional>
#include <mutex>
#include <thread>
#include <vector>

#include "json.h"

namespace update {
namespace {

constexpr wchar_t kApiUrl[] = L"https://api.github.com/repos/oktayoss/rampage-zeron-k87-driver/releases/latest";

std::atomic<bool> g_busy{false};
std::mutex g_mx;
std::string g_assetUrl, g_assetName, g_latest;
long long g_assetSize = 0;

void Post(HWND hwnd, const Json& j) { PostMessageW(hwnd, WM_APP_UPDATE, 0, (LPARAM) new std::string(j.dump())); }

std::wstring Wide(const std::string& s) {
    if (s.empty()) return {};
    int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), nullptr, 0);
    std::wstring w(n, L'\0');
    MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), w.data(), n);
    return w;
}

// HTTPS GET; yönlendirmeleri (GitHub → indirme sunucusu) WinHTTP kendisi izler.
// sink her veri parçası için çağrılır; total bilinmiyorsa -1.
bool HttpGet(const std::wstring& url, const wchar_t* accept,
             const std::function<bool(const char*, DWORD, long long total)>& sink) {
    URL_COMPONENTS uc{sizeof(uc)};
    wchar_t host[256] = {}, path[2048] = {};
    uc.lpszHostName = host;
    uc.dwHostNameLength = (DWORD)std::size(host);
    uc.lpszUrlPath = path;
    uc.dwUrlPathLength = (DWORD)std::size(path);
    if (!WinHttpCrackUrl(url.c_str(), 0, 0, &uc) || uc.nScheme != INTERNET_SCHEME_HTTPS) return false;

    bool ok = false;
    HINTERNET ses = WinHttpOpen(L"ZeronControl-Updater", WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY, WINHTTP_NO_PROXY_NAME,
                                WINHTTP_NO_PROXY_BYPASS, 0);
    if (!ses) return false;
    WinHttpSetTimeouts(ses, 10000, 10000, 15000, 30000);
    HINTERNET con = WinHttpConnect(ses, host, uc.nPort, 0);
    HINTERNET req = con ? WinHttpOpenRequest(con, L"GET", path, nullptr, WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES,
                                             WINHTTP_FLAG_SECURE)
                        : nullptr;
    if (req) {
        std::wstring hdr = std::wstring(L"Accept: ") + accept + L"\r\n";
        if (WinHttpSendRequest(req, hdr.c_str(), (DWORD)-1L, WINHTTP_NO_REQUEST_DATA, 0, 0, 0) &&
            WinHttpReceiveResponse(req, nullptr)) {
            DWORD status = 0, sz = sizeof(status);
            WinHttpQueryHeaders(req, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER, WINHTTP_HEADER_NAME_BY_INDEX,
                                &status, &sz, WINHTTP_NO_HEADER_INDEX);
            wchar_t lenBuf[32] = {};
            DWORD lenSz = sizeof(lenBuf);
            long long total = -1;
            if (WinHttpQueryHeaders(req, WINHTTP_QUERY_CONTENT_LENGTH, WINHTTP_HEADER_NAME_BY_INDEX, lenBuf, &lenSz,
                                    WINHTTP_NO_HEADER_INDEX))
                total = _wtoi64(lenBuf);
            if (status == 200) {
                ok = true;
                std::vector<char> buf(64 * 1024);
                for (;;) {
                    DWORD got = 0;
                    if (!WinHttpReadData(req, buf.data(), (DWORD)buf.size(), &got)) { ok = false; break; }
                    if (!got) break;
                    if (!sink(buf.data(), got, total)) { ok = false; break; }
                }
            }
        }
        WinHttpCloseHandle(req);
    }
    if (con) WinHttpCloseHandle(con);
    WinHttpCloseHandle(ses);
    return ok;
}

// "v1.10.2" → {1,10,2}
std::vector<int> ParseVer(std::string v) {
    if (!v.empty() && (v[0] == 'v' || v[0] == 'V')) v.erase(0, 1);
    std::vector<int> out;
    size_t i = 0;
    while (i < v.size() && out.size() < 4) {
        if (!isdigit((unsigned char)v[i])) break;
        int n = 0;
        while (i < v.size() && isdigit((unsigned char)v[i])) n = n * 10 + (v[i++] - '0');
        out.push_back(n);
        if (i < v.size() && v[i] == '.') ++i; else break;
    }
    while (out.size() < 3) out.push_back(0);
    return out;
}

}  // namespace

bool Busy() { return g_busy; }

void CheckAsync(HWND hwnd, const char* currentVersion, bool manual) {
    if (g_busy.exchange(true)) return;
    std::string cur = currentVersion;
    std::thread([hwnd, cur, manual] {
        std::string body;
        bool ok = HttpGet(kApiUrl, L"application/vnd.github+json", [&](const char* d, DWORD n, long long) {
            body.append(d, n);
            return body.size() < 4 * 1024 * 1024;
        });
        Json out = Json::O();
        out.set("type", Json::S("update"));
        out.set("current", Json::S(cur));
        out.set("manual", Json::B(manual));
        bool parsed = false;
        Json rel = ok ? Json::parse(body, &parsed) : Json();
        if (!ok || !parsed || rel.t != Json::Obj) {
            out.set("state", Json::S("error"));
        } else {
            std::string tag = rel["tag_name"].str();
            // kurulum dosyası: ZeronControlSetup-*.exe
            const Json& assets = rel["assets"];
            std::string url, name;
            long long size = 0;
            for (size_t i = 0; i < assets.size(); ++i) {
                std::string n = assets[i]["name"].str();
                if (n.rfind("ZeronControlSetup", 0) == 0 && n.size() > 4 && n.substr(n.size() - 4) == ".exe") {
                    url = assets[i]["browser_download_url"].str();
                    name = n;
                    size = (long long)assets[i]["size"].num();
                    break;
                }
            }
            bool newer = !tag.empty() && ParseVer(tag) > ParseVer(cur);
            out.set("latest", Json::S(tag));
            out.set("notes", Json::S(rel["body"].str()));
            out.set("page", Json::S(rel["html_url"].str()));
            out.set("state", Json::S(newer && !url.empty() ? "available" : "none"));
            std::lock_guard<std::mutex> lk(g_mx);
            g_assetUrl = newer ? url : "";
            g_assetName = name;
            g_assetSize = size;
            g_latest = tag;
        }
        g_busy = false;
        Post(hwnd, out);
    }).detach();
}

void InstallAsync(HWND hwnd, const std::string& lang) {
    std::string url, name;
    long long expect;
    {
        std::lock_guard<std::mutex> lk(g_mx);
        url = g_assetUrl;
        name = g_assetName;
        expect = g_assetSize;
    }
    if (url.empty() || g_busy.exchange(true)) return;
    std::thread([hwnd, url, name, expect, lang] {
        auto fail = [&](const char* why) {
            Json j = Json::O();
            j.set("type", Json::S("updateError"));
            j.set("error", Json::S(why));
            g_busy = false;
            Post(hwnd, j);
        };
        wchar_t tmp[MAX_PATH];
        GetTempPathW(MAX_PATH, tmp);
        std::wstring file = std::wstring(tmp) + Wide(name.empty() ? "ZeronControlSetup.exe" : name);
        long long got = 0;
        int lastPct = -1;
        {
            std::ofstream f(file, std::ios::binary | std::ios::trunc);
            if (!f) return fail("write");
            bool ok = HttpGet(Wide(url), L"application/octet-stream", [&](const char* d, DWORD n, long long total) {
                f.write(d, n);
                got += n;
                long long all = total > 0 ? total : expect;
                int pct = all > 0 ? (int)(got * 100 / all) : -1;
                if (pct != lastPct) {
                    lastPct = pct;
                    Json j = Json::O();
                    j.set("type", Json::S("updateProgress"));
                    j.set("pct", Json::N(pct));
                    Post(hwnd, j);
                }
                return true;
            });
            if (!ok || !f) return fail("download");
        }
        if (expect > 0 && got != expect) return fail("size");

        // Sessiz kurulum: kurulum uygulamayı kapatır, dosyaları değiştirir ve uygulamayı yeniden açar.
        std::wstring args = L"/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /LANG=" + std::wstring(lang == "en" ? L"english" : L"turkish");
        HINSTANCE r = ShellExecuteW(nullptr, L"open", file.c_str(), args.c_str(), nullptr, SW_SHOWNORMAL);
        if ((INT_PTR)r <= 32) return fail("launch");
        Json j = Json::O();
        j.set("type", Json::S("updateLaunched"));
        Post(hwnd, j);
    }).detach();
}

}  // namespace update
