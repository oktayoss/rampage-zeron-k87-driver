#pragma once
#include <windows.h>
#include <string>

struct Json;

// Yazılımsal makro ve tuş atama motoru (WH_KEYBOARD_LL kancası).
// Kanca, Install'u çağıran iş parçacığında (mesaj döngüsü olan ana iş parçacığı) çalışır.
// Arayüze giden olaylar: hedef pencereye WM_APP_HOOK, lParam = new std::string (JSON).
namespace macro {
constexpr UINT WM_APP_HOOK = WM_APP + 11;

bool Install(HWND target);
void Uninstall();

void Apply(const Json& config);  // config.macros + config.remaps
void SetEnabled(bool on);
bool Enabled();

void StartCapture();   // sonraki tuş kombinasyonunu yakala -> {"type":"captured",...}
void StartRecord();    // tüm tuşları kaydet -> {"type":"recEvent",...}
void StopModes();      // yakalama / kaydı bitir
void Play(const Json& macroJson);  // test için bir kez çalıştır
void StopAll();
void SetLive(bool on);  // pencere öndeyken basılan tuşları arayüze bildir (klavye haritası)

std::string KeyName(int vk);
}
