"""Uygulama simgesini (app/res/app.ico) üretir. main.cpp'deki MakeIcon ile aynı çizim.
Kullanım: py app/tools/make_icon.py
"""
import math, os, struct

SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]


def render(size):
    s = float(size)
    r = s * 0.24
    pad = s * 0.2
    kx0, kx1, ky0, ky1 = pad, s - pad, s * 0.3, s * 0.72

    def round_rect(x, y, x0, y0, x1, y1, rad):
        cx = max(x0 + rad, min(x, x1 - rad))
        cy = max(y0 + rad, min(y, y1 - rad))
        return math.hypot(x - cx, y - cy) - rad

    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            fx, fy = x + 0.5, y + 0.5
            a = min(1.0, max(0.0, 0.5 - round_rect(fx, fy, 0, 0, s, s, r)))
            t = (fx + fy) / (2 * s)
            R, G, B = 124 + (34 - 124) * t, 92 + (211 - 92) * t, 255 + (238 - 255) * t
            if kx0 < fx < kx1 and ky0 < fy < ky1:
                row_h, col_w = (ky1 - ky0) / 3, (kx1 - kx0) / 4
                rw = int((fy - ky0) / row_h)
                lx, ly = fx - kx0, fy - ky0 - rw * row_h
                if rw == 2:
                    key = col_w * 0.6 < lx < (kx1 - kx0) - col_w * 0.6 and row_h * 0.18 < ly < row_h * 0.82
                else:
                    cx = math.fmod(lx, col_w)
                    key = col_w * 0.16 < cx < col_w * 0.84 and row_h * 0.18 < ly < row_h * 0.82
                if key:
                    R = G = B = 255
            row += bytes((int(B + 0.5), int(G + 0.5), int(R + 0.5), int(a * 255 + 0.5)))
        rows.append(bytes(row))
    return rows


def dib(size):
    rows = render(size)
    header = struct.pack("<IiiHHIIiiII", 40, size, size * 2, 1, 32, 0, 0, 0, 0, 0, 0)
    pixels = b"".join(reversed(rows))  # BMP alttan yukarı
    mask_row = ((size + 31) // 32) * 4
    return header + pixels + b"\0" * (mask_row * size)


def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "res", "app.ico")
    images = [dib(n) for n in SIZES]
    data = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)
    for n, img in zip(SIZES, images):
        data += struct.pack("<BBBBHHII", n % 256, n % 256, 0, 0, 1, 32, len(img), offset)
        offset += len(img)
    data += b"".join(images)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "wb") as f:
        f.write(data)
    print("yazıldı:", os.path.normpath(out), len(data), "bayt")


if __name__ == "__main__":
    main()
