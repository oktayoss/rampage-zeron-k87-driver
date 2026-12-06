import hid
for d in hid.enumerate(0x32C2, 0x0018):
    print(f"if={d['interface_number']} usage_page=0x{d['usage_page']:04X} usage=0x{d['usage']:04X} path={d['path'].decode()}")
