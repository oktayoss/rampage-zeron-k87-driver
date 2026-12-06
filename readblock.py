"""Alıcının 0x05 ayar bloğunu okur ve probe_log.txt'deki ilk okumayla karşılaştırır (salt okunur)."""
import os, time, hid, re
VID, PID, PAGE = 0x32C2, 0x0018, 0xFFB5
def oku(dev, kod):
    dev.write([0xB5, kod, 0, 0, 0, 0, 0, 0]); out=[]; son=time.time()+0.4
    while time.time()<son:
        r=dev.read(64)
        if r: out.append(r)
        else: time.sleep(0.005)
    return out
d=[x for x in hid.enumerate(VID,PID) if x['usage_page']==PAGE][0]
dev=hid.device(); dev.open_path(d['path']); dev.set_nonblocking(True)
yeni={r[2]:r[4:8] for r in oku(dev,0x05)}
print("01 ->", " ".join(f"{b:02X}" for b in (oku(dev,0x01) or [[]])[0]))
dev.close()
eski={}
for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "probe_log.txt"),encoding="utf-8"):
    if line.startswith("05:"):
        for m in re.finditer(r"B5 05 ([0-9A-F]{2}) 04 ((?:[0-9A-F]{2} ?){4})", line):
            eski[int(m.group(1),16)]=[int(x,16) for x in m.group(2).split()]
        break
fark=0
for a in sorted(set(eski)|set(yeni)):
    if eski.get(a)!=yeni.get(a):
        fark+=1
        print(f"adres {a:02X}: önce {eski.get(a)}  şimdi {yeni.get(a)}")
print(f"{len(yeni)} parça okundu, {fark} fark")
