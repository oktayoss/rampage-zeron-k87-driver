"""Alıcıya TEK bir paket gönderir ve cevabı gösterir.
Kullanım: py send.py 03            -> B5 03 00 00 00 00 00 00
          py send.py 03 01 FF      -> B5 03 01 FF 00 00 00 00
Her gönderim send_log.txt dosyasına kaydedilir.
"""
import os, sys, time, hid

VID, PID, PAGE = 0x32C2, 0x0018, 0xFFB5
LOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "send_log.txt")

def main():
    args = [int(x, 16) for x in sys.argv[1:]]
    if not args or len(args) > 7:
        raise SystemExit("1-7 adet hex bayt ver, örn: py send.py 03 01")
    paket = [0xB5] + args + [0] * (7 - len(args))
    d = next((x for x in hid.enumerate(VID, PID) if x['usage_page'] == PAGE), None)
    if not d:
        raise SystemExit("Alıcı bulunamadı - takılı mı?")
    dev = hid.device(); dev.open_path(d['path']); dev.set_nonblocking(True)
    dev.write(paket)
    cevaplar = []; son = time.time() + 0.4
    while time.time() < son:
        r = dev.read(64)
        if r: cevaplar.append(r)
        else: time.sleep(0.005)
    dev.close()
    hx = lambda b: " ".join(f"{x:02X}" for x in b)
    satir = f"{time.strftime('%H:%M:%S')} gonderildi: {hx(paket)} -> " + (" | ".join(hx(c) for c in cevaplar) or "cevap yok")
    print(satir)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(satir + "\n")

if __name__ == "__main__":
    main()
