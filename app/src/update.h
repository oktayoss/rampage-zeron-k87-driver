#pragma once
// GitHub Releases üzerinden güncelleme denetimi ve kurulumu
#include <windows.h>
#include <string>

namespace update {

constexpr UINT WM_APP_UPDATE = WM_APP + 12;  // lParam: new std::string (arayüze gidecek JSON)

// Arka planda en son sürümü denetler; sonuç {type:"update", state:"available"|"none"|"error", ...} olarak gelir.
void CheckAsync(HWND hwnd, const char* currentVersion, bool manual);

// Bulunan kurulum dosyasını indirir ({type:"updateProgress", pct}) ve sessiz kurulumu başlatır.
// Başarılıysa {type:"updateLaunched"} gelir: uygulama kapanmalı, kurulum onu yeniden açar.
void InstallAsync(HWND hwnd, const std::string& lang);

bool Busy();

}  // namespace update
