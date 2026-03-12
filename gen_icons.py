#!/usr/bin/env python3
"""生成插件图标"""
import struct
import zlib

def create_png(size, color=(76, 175, 80)):
    """创建纯色PNG"""
    r, g, b = color
    # PNG header
    header = b'\x89PNG\r\n\x1a\n'

    # IHDR chunk
    ihdr_data = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data) & 0xffffffff
    ihdr = struct.pack('>I', 13) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc)

    # IDAT chunk (image data)
    raw_data = b''
    for y in range(size):
        raw_data += b'\x00'  # filter type
        for x in range(size):
            # Draw a simple "H" shape
            margin = size // 6
            bar_w = size // 8
            mid_y = size // 2
            mid_h = size // 8

            in_left = margin <= x < margin + bar_w
            in_right = size - margin - bar_w <= x < size - margin
            in_mid = mid_y - mid_h <= y < mid_y + mid_h
            in_bar = margin <= y < size - margin

            if (in_left or in_right) and in_bar or (in_mid and margin <= x < size - margin):
                raw_data += bytes([r, g, b])
            else:
                raw_data += bytes([30, 30, 30])

    compressed = zlib.compress(raw_data)
    idat_crc = zlib.crc32(b'IDAT' + compressed) & 0xffffffff
    idat = struct.pack('>I', len(compressed)) + b'IDAT' + compressed + struct.pack('>I', idat_crc)

    # IEND chunk
    iend_crc = zlib.crc32(b'IEND') & 0xffffffff
    iend = struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc)

    return header + ihdr + idat + iend

import os
os.chdir('/Users/vulcanx/Desktop/code/chrome-extension')

for size, name in [(16, 'icon16.png'), (48, 'icon48.png'), (128, 'icon128.png')]:
    with open(name, 'wb') as f:
        f.write(create_png(size))
    print(f"生成 {name}")
