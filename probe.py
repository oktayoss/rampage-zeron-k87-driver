"""Rampage ZERON - komut taraması.
Her komut kodu için B5 <kod> 00 00 00 00 00 00 gönderir, gelen cevapları kaydeder.
Kullanım: py probe.py <başlangıç_hex> <bitiş_hex>
"""
import os, sys, time, hid

VID, PID, PAGE = 0x32C2, 0x0018, 0xFFB5
LOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "probe_log.txt")

def open_vendor():
    for d in hid.enumerate(VID, PID):
        if d['usage_page'] == PAGE:
            dev = hid.device()
            dev.open_path(d['path'])
            dev.set_nonblocking(True)
            return dev
    return None

def hx(b):
    return " ".join(f"{x:02X}" for x in b)

def main():
    bas = int(sys.argv[1], 16); bit = int(sys.argv[2], 16)
    dev = open_vendor()
    if not dev:
        raise SystemExit("Kontrol kanalı bulunamadı.")
    with open(LOG, "a", encoding="utf-8") as log:
        for kod in range(bas, bit + 1):
            paket = [0xB5, kod, 0, 0, 0, 0, 0, 0]
            try:
                n = dev.write(paket)
            except Exception as e:
                print(f"{kod:02X}: YAZMA HATASI {e} - duruyorum"); break
            cevaplar = []
            son = time.time() + 0.25
            while time.time() < son:
                r = dev.read(64)
                if r: cevaplar.append(r)
                else: time.sleep(0.005)
            satir = f"{kod:02X}: yazildi={n} " + (" | ".join(hx(c) for c in cevaplar) if cevaplar else "cevap yok")
            print(satir, flush=True); log.write(satir + "\n"); log.flush()
            # klavye hâlâ orada mı?
            if not any(d['usage_page'] == PAGE for d in hid.enumerate(VID, PID)):
                print("!!! Klavye kayboldu - duruyorum"); break
            time.sleep(0.05)
    dev.close()

if __name__ == "__main__":
    main()
