import ctypes, ctypes.wintypes as w, hid
k32 = ctypes.windll.kernel32; hidd = ctypes.windll.hid
k32.CreateFileW.restype = w.HANDLE

class CAPS(ctypes.Structure):
    _fields_ = [("Usage", w.USHORT), ("UsagePage", w.USHORT),
                ("InputReportByteLength", w.USHORT), ("OutputReportByteLength", w.USHORT),
                ("FeatureReportByteLength", w.USHORT), ("Reserved", w.USHORT * 17),
                ("NumberLinkCollectionNodes", w.USHORT),
                ("NumberInputButtonCaps", w.USHORT), ("NumberInputValueCaps", w.USHORT), ("NumberInputDataIndices", w.USHORT),
                ("NumberOutputButtonCaps", w.USHORT), ("NumberOutputValueCaps", w.USHORT), ("NumberOutputDataIndices", w.USHORT),
                ("NumberFeatureButtonCaps", w.USHORT), ("NumberFeatureValueCaps", w.USHORT), ("NumberFeatureDataIndices", w.USHORT)]

class VALCAPS(ctypes.Structure):
    _fields_ = [("UsagePage", w.USHORT), ("ReportID", ctypes.c_ubyte), ("IsAlias", ctypes.c_ubyte),
                ("BitField", w.USHORT), ("LinkCollection", w.USHORT), ("LinkUsage", w.USHORT), ("LinkUsagePage", w.USHORT),
                ("IsRange", ctypes.c_ubyte), ("IsStringRange", ctypes.c_ubyte), ("IsDesignatorRange", ctypes.c_ubyte), ("IsAbsolute", ctypes.c_ubyte),
                ("HasNull", ctypes.c_ubyte), ("Reserved", ctypes.c_ubyte), ("BitSize", w.USHORT), ("ReportCount", w.USHORT),
                ("Reserved2", w.USHORT * 5), ("UnitsExp", w.ULONG), ("Units", w.ULONG),
                ("LogicalMin", ctypes.c_long), ("LogicalMax", ctypes.c_long), ("PhysicalMin", ctypes.c_long), ("PhysicalMax", ctypes.c_long),
                ("UsageMin", w.USHORT), ("UsageMax", w.USHORT), ("Rest", w.USHORT * 6)]

for d in hid.enumerate(0x32C2, 0x0018):
    if d['interface_number'] != 2: continue
    path = d['path'].decode()
    h = k32.CreateFileW(path, 0, 3, None, 3, 0, None)
    pp = ctypes.c_void_p()
    if not hidd.HidD_GetPreparsedData(h, ctypes.byref(pp)):
        print("preparsed fail", path); continue
    c = CAPS(); hidd.HidP_GetCaps(pp, ctypes.byref(c))
    print(f"\nUsagePage=0x{c.UsagePage:04X} Usage=0x{c.Usage:04X}  in={c.InputReportByteLength} out={c.OutputReportByteLength} feat={c.FeatureReportByteLength}")
    for typ, name, n in ((0, "INPUT", c.NumberInputValueCaps), (1, "OUTPUT", c.NumberOutputValueCaps), (2, "FEATURE", c.NumberFeatureValueCaps)):
        if not n: continue
        arr = (VALCAPS * n)(); ln = w.USHORT(n)
        hidd.HidP_GetValueCaps(typ, arr, ctypes.byref(ln), pp)
        for v in arr[:ln.value]:
            print(f"  {name}: reportID={v.ReportID} bits={v.BitSize} count={v.ReportCount} usage=0x{v.UsageMin:02X}")
    hidd.HidD_FreePreparsedData(pp); k32.CloseHandle(h)
