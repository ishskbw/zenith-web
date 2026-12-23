# -*- coding: utf-8 -*-
"""첨부 공고문(hwpx, hwp, pdf, docx)에서 글자만 뽑는다. 파일을 저장하거나 실행하지 않는다.
hwp는 olefile, pdf는 PyMuPDF 또는 pdfminer가 있어야 읽는다. 없으면 ValueError."""
import html
import io
import re
import struct
import threading
import zipfile
import zlib

LIMIT = 40 * 1024 * 1024        # 압축을 풀었을 때의 최대 크기
PAGES = 30
PDF_LOCK = threading.Lock()      # PyMuPDF는 동시에 쓰면 안 된다


def _xml(data, part, para, run):
    out, total = [], 0
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        names = [n for n in z.namelist() if re.fullmatch(part, n)]
        for n in sorted(names, key=lambda n: [int(x) for x in re.findall(r'\d+', n)]):
            total += z.getinfo(n).file_size
            if total > LIMIT:
                raise ValueError('문서가 너무 큼')
            t = z.read(n).decode('utf-8', 'replace')
            for m in re.finditer(rf'<{run}(?:\s[^>]*)?(?<!/)>(.*?)</{run}>|</{para}>', t, re.S):
                out.append('\n' if m[1] is None else html.unescape(re.sub(r'<[^>]+>', ' ', m[1])))
    return ''.join(out)


def _hwp(data):
    try:
        import olefile
    except ImportError:
        raise ValueError('hwp 읽기 모듈 없음')
    out = []
    with olefile.OleFileIO(io.BytesIO(data)) as o:
        flags = struct.unpack('<I', o.openstream('FileHeader').read()[36:40])[0]
        if flags & 2:
            raise ValueError('암호가 걸린 문서')
        if flags & 4:
            raise ValueError('배포용 문서')
        secs = [e for e in o.listdir() if len(e) == 2 and e[0] == 'BodyText']
        for e in sorted(secs, key=lambda e: int(re.sub(r'\D', '', e[1]) or 0)):
            b = o.openstream(e).read()
            if flags & 1:
                b = zlib.decompressobj(-15).decompress(b, LIMIT)
            i = 0
            while i + 4 <= len(b):
                h = struct.unpack_from('<I', b, i)[0]
                i += 4
                tag, size = h & 0x3FF, h >> 20
                if size == 0xFFF:
                    size = struct.unpack_from('<I', b, i)[0]
                    i += 4
                if tag == 67:                       # 문단 글자
                    out.append(_para(b[i:i + size]) + '\n')
                i += size
    return ''.join(out)


def _para(b):
    out, i = [], 0
    while i + 2 <= len(b):
        c = b[i] | b[i + 1] << 8
        if c >= 32:
            out.append(b[i:i + 2])
            i += 2
        elif c in (0, 10, 13) or 24 <= c <= 31:     # 한 글자짜리 제어문자
            out.append(b' \0')
            i += 2
        else:                                       # 표·그림 등 8글자짜리 제어문자
            out.append(b' \0')
            i += 16
    return b''.join(out).decode('utf-16-le', 'replace')


def _pdf(data):
    try:
        import pymupdf
        with PDF_LOCK, pymupdf.open(stream=data, filetype='pdf') as d:
            return '\n'.join(d[i].get_text() for i in range(min(PAGES, d.page_count)))
    except ImportError:
        pass
    try:
        from pdfminer.high_level import extract_text
    except ImportError:
        raise ValueError('pdf 읽기 모듈 없음')
    return extract_text(io.BytesIO(data), maxpages=PAGES)


def read(data):
    """확장자가 아니라 실제 내용으로 형식을 판단한다."""
    if data[:4] == b'%PDF':
        return _pdf(data)
    if data[:8] == b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1':
        return _hwp(data)
    if data[:4] == b'PK\x03\x04':
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            names = set(z.namelist())
        if 'word/document.xml' in names:
            return _xml(data, r'word/document\.xml', 'w:p', 'w:t')
        return _xml(data, r'Contents/section\d+\.xml', 'hp:p', 'hp:t')
    raise ValueError('읽을 수 없는 형식')
