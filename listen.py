"""Rampage ZERON - satıcı kanalını (usage page 0xFFB5) pasif dinler.
Klavyeye hiçbir şey göndermez. Kullanım: py listen.py [saniye]
"""
import sys, time, hid

VID, PID, PAGE = 0x32C2, 0x0018, 0xFFB5

def open_vendor():
    for d in hid.enumerate(VID, PID):
        if d['usage_page'] == PAGE:
            dev = hid.device()
            dev.open_path(d['path'])
            dev.set_nonblocking(True)
            return dev
    raise SystemExit("Kontrol kanalı bulunamadı - klavye takılı mı?")

def main():
    sure = float(sys.argv[1]) if len(sys.argv) > 1 else 60
    dev = open_vendor()
    print(f"Dinleniyor ({sure:.0f} sn). Şimdi Fn + ışık/parlaklık/hız tuşlarına bas...")
    bitis = time.time() + sure
    sayac = 0
    while time.time() < bitis:
        veri = dev.read(64)
        if veri:
            sayac += 1
            print(f"{time.strftime('%H:%M:%S')}  " + " ".join(f"{b:02X}" for b in veri), flush=True)
        else:
            time.sleep(0.005)
    dev.close()
    print(f"Bitti. {sayac} paket yakalandı.")

if __name__ == "__main__":
    main()
