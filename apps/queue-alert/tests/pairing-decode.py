"""Decode a grayscale PGM on stdin with ZBar, independent of the browser encoder."""
from ctypes import CDLL, c_char_p, c_int, c_uint, c_ulong, c_void_p, create_string_buffer
from ctypes.util import find_library
import sys


def main():
    library_path = find_library("zbar")
    if not library_path:
        return 77  # Native decoder is an optional test dependency.
    library = CDLL(library_path)

    def native(name, result, *args):
        function = getattr(library, name)
        function.restype = result
        function.argtypes = args
        return function

    scanner = native("zbar_image_scanner_create", c_void_p)()
    image = native("zbar_image_create", c_void_p)()
    try:
        header, dimensions, max_value, data = sys.stdin.buffer.read().split(b"\n", 3)
        assert header == b"P5" and max_value == b"255"
        width, height = (int(value) for value in dimensions.split())
        assert len(data) == width * height
        pixels = create_string_buffer(data)
        native("zbar_image_set_format", None, c_void_p, c_ulong)(image, int.from_bytes(b"Y800", "little"))
        native("zbar_image_set_size", None, c_void_p, c_uint, c_uint)(image, width, height)
        native("zbar_image_set_data", None, c_void_p, c_void_p, c_ulong, c_void_p)(image, pixels, len(data), None)
        count = native("zbar_scan_image", c_int, c_void_p, c_void_p)(scanner, image)
        if count != 1:
            raise ValueError(f"Expected a single QR payload, decoded {count}.")
        symbol = native("zbar_image_first_symbol", c_void_p, c_void_p)(image)
        print(native("zbar_symbol_get_data", c_char_p, c_void_p)(symbol).decode("ascii"))
        return 0
    finally:
        native("zbar_image_destroy", None, c_void_p)(image)
        native("zbar_image_scanner_destroy", None, c_void_p)(scanner)


if __name__ == "__main__":
    raise SystemExit(main())
