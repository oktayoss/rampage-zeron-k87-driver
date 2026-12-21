# Zeron Control

[Türkçe](README.md) | **English**

An unofficial Windows control app for the **Rampage K87 Zeron** keyboard. The keyboard ships without any software, so this was written from scratch.

> The app is available in **English** and **Turkish**. It uses the language you pick in the installer; you can change it later in **Settings → Language**.

## Download and install

1. Download `ZeronControlSetup-....exe` from the [latest release](https://github.com/oktayoss/rampage-zeron-k87-driver/releases/latest).
2. Run it and finish the setup. The **"Create a desktop shortcut"** box comes checked; uncheck it if you don't want one.
3. The app is added to the Start menu: type **Zeron Control** in Windows search to open it.

> If Windows shows "Windows protected your PC", click **More info → Run anyway**. The warning appears because the app is not code-signed.

**Updates:** The app checks for new versions itself; when one is out, an **Update** button appears in the sidebar. Click it to download and install, and the app reopens (can be turned off in Settings → Updates).

No admin rights needed. To remove it: **Settings → Apps → Zeron Control → Uninstall**. Requires Windows 10/11. The WebView2 Runtime is preinstalled on Windows 11 and up-to-date Windows 10; otherwise get it from [Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/).

## Features

- **Overview** shows the keyboard connection and battery level in one card. Open **Details** to see the connection channels.
- **Settings → Interface design** offers five color schemes. Try Classic, Graphite, Orbit, Lilac and Ada across all five pages in light or dark mode with **Design tour**. The layout stays the same when you switch colors.

- **Connection status:** Shows live whether the keyboard is connected via Bluetooth 1, Bluetooth 2 or the 2.4 GHz receiver.
- **Battery:** Battery percentage over Bluetooth, a charging estimate and a low-battery notification.
- **Keyboard map:** The full Turkish Q 75% layout. Keys with a macro or action are colored, and keys light up live as you press them.
- **Macros:** Key, text and delay steps; live recording; run once / repeat / toggle loop modes.
- **Key actions:** Give a key one of these jobs:
  - send another key or a shortcut (like Ctrl + C),
  - open a program, file or website,
  - type a piece of text,
  - run a macro,
  - or disable the key entirely.
- English and Turkish interface, runs in the system tray, starts with Windows, light/dark theme, settings export/import.

Macros and actions run in software (through a Windows keyboard hook); nothing is written to the keyboard's memory. They work while the app is running, and because Windows does not tell keyboards apart, they apply to every connected keyboard.

## Building

Requirements: Windows 10/11, **Visual Studio 2022 or later** (the "Desktop development with C++" workload), WebView2 Runtime.

```bat
app\build.bat
```

The first build downloads the WebView2 SDK from NuGet automatically. Output: `app\build\ZeronControl.exe` (together with the `ui` folder next to it).

The installer needs [Inno Setup 6](https://jrsoftware.org/isinfo.php) (`winget install JRSoftware.InnoSetup`): running `app\installer.bat` produces `app\build\ZeronControlSetup-<version>.exe`.

Settings are stored in `%APPDATA%\ZeronControl\config.json`.

## What we learned about the keyboard

| | |
|---|---|
| 2.4 GHz receiver | USB `VID 32C2 / PID 0018`, "Rampage ZERON". Vendor channel on interface 2: usage page `0xFFB5`, report ID `0xB5`, 8-byte reports. |
| Link query | `B5 01 00 00 00 00 00 00` → when the keyboard is linked, the address bytes in the reply are filled; otherwise they are zero. |
| Bluetooth | `VID 32C2 / PID 6621` (Nordic nRF52). No vendor HID channel; the battery level is read through Windows' BLE battery service. |
| USB-C cable | Charging only; no data. |
| Lighting | Handled inside the keyboard with Fn keys; nothing is sent to the PC. No way to control it from the PC has been found yet. |

The Python scripts in the root folder (`listen.py`, `probe.py`, `send.py`, ...) were used to find these and need `hidapi` (`pip install hidapi`).

> ⚠️ **Warning:** `probe.py` and `send.py` send unknown commands to the receiver. Some commands can drop the 2.4 GHz link or reset the receiver (unplugging and replugging it fixes this). Never touch the `FE59` (Nordic DFU / firmware update) service on the Bluetooth side.

## Contributing

Contributions are welcome: open an **Issue** to report a bug or a **Pull Request** to propose a change. Help is especially wanted with lighting control (the receiver's lighting commands) and support for other Rampage or similar keyboards.

The interface lives in `app/ui` (HTML/CSS/JS); the device and macro engine in `app/src` (C++). To see an interface change you don't need to rebuild: copy the files into `app/build/ui` and restart the app.

## License

The keyboard image comes from the [Rampage RM-K87 Zeron product page](https://www.rampage.com.tr/products/rm-k87-zeron-beyaz-2-4g-bt-wireless-rgb-aydinlatmali-q-75-membrane-gaming-oyuncu-klavye). The license below covers the project code.

[MIT](LICENSE). You are free to use, modify and distribute the code; just keep the license notice.

## Disclaimer

This is an independent project with no affiliation to Rampage. Use at your own risk.
