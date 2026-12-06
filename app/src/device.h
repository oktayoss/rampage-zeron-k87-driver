#pragma once
#include <windows.h>
#include <string>

// Klavye durumunu arka plan iş parçacığında periyodik olarak okur.
// Her turda hedef pencereye WM_APP_STATUS gönderir; lParam = new std::string (JSON, UTF-8).
// Alıcı sahibi string'i delete etmelidir.
namespace device {
constexpr UINT WM_APP_STATUS = WM_APP + 10;

void Start(HWND target);
void Stop();
void RefreshNow();
void SetPollDongle(bool on);
}
