# -*- coding: utf-8 -*-
"""지원사업 모니터 - 이 컴퓨터 안에서만 열리는 화면 (127.0.0.1)"""
import datetime as dt
import http.server
import json
import os
import re
import secrets
import shutil
import sys
import threading
import unicodedata
import urllib.parse
import urllib.request
import webbrowser

import collect as c

HERE = os.path.dirname(os.path.abspath(__file__))
MINE = os.path.join(c.DATA, 'my_status.json')       # 내 지원 기록 (지우지 말 것)
PREP = os.path.join(c.BASE, '지원준비')
COMMON = os.path.join(c.BASE, '공통서류')
PORT = 8791
TOKEN = secrets.token_hex(16)
MAX_FILE = 100 * 1024 * 1024

CHECK = {
    'firm': ['공고문에서 자격·평가기준·제출방법 확인', '제안서(신청서) 작성 – 공고 서식 사용', '사무소 소개 및 변리사·담당 인력 현황',
             '전공 분야별 출원·등록 실적', '대학·연구소 수행 실적과 증빙', '수임료(단가) 제안', '사업자등록증', '국세·지방세 완납증명서',
             '이해충돌 여부 확인(상대 기관·경쟁 의뢰인)', '제출 및 접수 확인'],
    'partner': ['공고문에서 신청 자격 확인(풀 등록·지정 여부)', '과제 목록에서 수행 가능한 과제 고르기', '과제수행계획서(제안서) 작성',
                '투입 인력 구성과 참여율 계산', '참여인력 이력사항·개인정보 동의서', '유사 과제 수행실적 증빙', '사업자등록증',
                '4대보험 사업장 가입자명부', '국세·지방세·4대보험 완납증명서', '온라인 시스템 신청 또는 서류 제출', '접수 확인'],
    'bid': ['공고문·제안요청서 확인', '입찰 참가자격과 업종코드 확인', '나라장터 이용자 등록·인증서 확인', '정성 제안서 작성', '정량 제안서(실적·인력) 작성',
            '가격제안서(산출내역서) 작성', '사용인감계·인감증명서', '4대보험 가입자명부·완납증명서', '실적증명서', '입찰보증금 또는 지급각서 확인', '투찰·제출 및 접수 확인'],
    'expert': ['공고문에서 자격 요건 확인', '신청서·이력서 작성', '변리사 등록증 등 자격 증빙', '경력·재직 증빙', '개인정보 동의서', '제출 및 접수 확인'],
    'org': ['공고문에서 신청 자격 확인(기관 유형·신용평가등급·전담인력)', '단독 신청과 협력기관(컨소시엄) 참여 중 고르기', '사업계획서 작성', '전담조직·인력 증빙',
            '멘토·전문가 풀 구성', '창업기업 지원 실적 증빙', '기업신용평가등급 확인서', '사업자등록증', '국세·지방세 완납증명서', '제출 및 접수 확인'],
    'client': ['지원 대상·한도 확인', '해당되는 고객사 고르기', '고객사에 안내', '신청 일정 공유'],
    'other': ['공고문에서 자격 확인', '제출서류 확인', '제출 및 접수 확인'],
}
# 제출할 때마다 새로 발급받는 서류: 공통서류에서 복사하지 않고 발급처를 안내한다
INSURE = ('4대사회보험 정보연계센터', 'https://www.4insure.or.kr/')
HOMETAX = ('홈택스', 'https://www.hometax.go.kr/')
GOV = ('정부24', 'https://www.gov.kr/')
IROS = ('인터넷등기소(법인)', 'https://www.iros.go.kr/')
FRESH = [(r'4대\s*(사회)?보험|가입자\s*명부|(건강|고용|산재)보험.*(완납|납부)|국민연금.*(완납|납부)', [INSURE]),
         (r'국세|지방세|완납\s*증명|납세\s*증명', [HOMETAX, GOV]),
         (r'인감\s*증명', [IROS, GOV])]
README = ('한 번 준비하면 계속 쓰는 서류만 이 폴더에 넣어 두세요.\n'
          '예: 사업자등록증, 변리사 등록증·자격증, 사무소 소개서, 참여인력 이력서, 수행실적 자료, 통장 사본\n'
          "'지원 준비'를 누르면 공고별 폴더에 자동으로 복사됩니다.\n\n"
          '4대보험 가입자명부, 완납(납세)증명서, 인감증명서는 넣지 마세요. 제출할 때마다 새로 발급받아야 하므로 넣어 두어도 복사하지 않습니다.\n'
          "발급처는 공고별 '준비 체크리스트'에 나옵니다.\n")


def fresh_links(text):
    """새로 발급받아야 하는 서류면 발급처 목록, 아니면 빈 목록"""
    text = unicodedata.normalize('NFC', text)
    out = []
    for p, links in FRESH:
        if re.search(p, text):
            out += [x for x in links if x not in out]
    return out


STATES = ['', '관심', '준비중', '제출', '선정', '탈락', '제외']
DOCS = {
    '사업자등록증': r'사업자\s*등록', '4대보험 가입자명부': r'4대\s*(사회)?보험.*(가입자|명부)|가입자\s*명부',
    '4대보험 완납증명': r'4대\s*(사회)?보험.*완납|건강보험.*완납|국민연금.*완납', '국세·지방세 완납증명': r'(국세|지방세).*(완납|납세)|납세\s*증명',
    '인감증명·사용인감계': r'인감', '참여인력 이력사항': r'이력\s*(사항|서)', '실적 증빙': r'실적\s*(증명|요약|증빙)',
}
DOCS_CACHE = {'at': None, 'data': None}


def norm(t):
    return re.sub(r'[\W_]+|재공고|연장|긴급|수정(?=\s*(공고|$))|(?<=20\d\d년)도', '', re.sub(r'\(~[^)]*\)|\[[^\]]*\]|\(수정\)|(용역)?\s*입찰\s*공고\s*$|용역\s*$|공고\s*$', '', t)).lower()[:60]


def view(db=None, mine=None):
    """화면에 보낼 목록: 같은 공고가 여러 곳에 있으면 하나로 합친다."""
    db = c.load(c.DB, {'items': {}, 'sources': {}}) if db is None else db
    mine = c.load(MINE, {}) if mine is None else mine
    today = dt.date.today()
    fresh = (today - dt.timedelta(days=45)).isoformat()
    groups = {}
    for x in db['items'].values():
        if x['type'] == 'other' and x['id'] not in mine:
            continue
        month = (x['posted'] or '')[:7]
        groups.setdefault((norm(x['title']) or x['id'], month), []).append(x)
    out = []
    for g in groups.values():
        # 내 기록이 있는 것 > 마감일이 확실한 것 > 첨부가 있는 것
        g.sort(key=lambda x: x['posted'] or '', reverse=True)      # 나머지가 같으면 나중에 올라온 수정공고
        g.sort(key=lambda x: (x['id'] not in mine, not x['end'], bool(x.get('end_guess')), not x.get('files')))
        x = dict(g[0])
        x['also'] = [{'agency': y['agency'], 'url': y['url']} for y in g[1:]]
        x['law'] = any(y.get('law') for y in g)
        x['price'] = next((y['price'] for y in g if y.get('price')), '')
        x['closed'] = any(y['closed'] for y in g)
        if x['closed'] or (x['end'] and x['end'] < today.isoformat()):
            x['state'] = 'closed'
        elif x['end']:
            x['state'] = 'open'
        elif x['id'] in c.FORCE or '상시' in x['title'] or '수시' in x['title']:
            x['state'] = 'always'
        elif not x['posted'] or x['posted'] >= fresh:
            x['state'] = 'check'                     # 마감일을 못 찾은 최근 공고
        else:
            x['state'] = 'closed'
        x['mine'] = mine.get(x['id'], {})
        x['checklist'] = CHECK.get(x['type'], CHECK['other'])
        x['fresh'] = {i: fresh_links(t) for i, t in enumerate(x['checklist']) if fresh_links(t)}
        x.pop('detailed', None)
        out.append(x)
    srcs = [dict(id=s[0], agency=s[1], board=s[2], **db['sources'].get(s[0], {})) for s in c.SOURCES]
    return dict(push=dict(c.load(os.path.join(c.DATA, 'push_status.json'), {}), key=bool(c.load(c.SETTINGS, {}).get('push_key'))), items=out, sources=srcs, collected_at=db.get('collected_at'), today=today.isoformat(), states=STATES,
                has_key=bool(c.g2b_key()), programs=c.load(os.path.join(HERE, 'programs.json'), []))


def safe(name, n=80):
    name = re.sub(r'[\\/:*?"<>|\x00-\x1f]', ' ', name)
    return re.sub(r'\s+', ' ', name).strip(' .')[:n].strip(' .') or '이름없음'


def fetch_file(url, folder, name, referer, post=False):
    url, _, query = url.partition('?') if post else (url, '', '')
    req = urllib.request.Request(url, data=query.encode() if post else None, headers={'User-Agent': c.UA, 'Referer': referer})
    ext = os.path.splitext(name)[1].lower()
    if not re.fullmatch(r'\.' + c.FILE_EXT, ext):
        raise ValueError('문서 파일이 아님')
    path = os.path.join(folder, safe(os.path.splitext(name)[0], 90) + ext)
    if os.path.exists(path):
        return
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read(MAX_FILE + 1)
    if len(data) > MAX_FILE:
        raise ValueError('파일이 너무 큼')
    if not data or data[:300].lstrip().lower().startswith((b'<!doctype', b'<html', b'<script')):
        raise ValueError('파일 대신 웹페이지가 내려옴')
    with open(path, 'xb') as f:
        f.write(data)


def prepare(iid):
    """공고별 지원 준비 폴더: 공고요약 + 첨부 양식 + 공통서류 사본"""
    x = c.load(c.DB, {'items': {}})['items'][iid]
    mine = c.load(MINE, {})
    rec = mine.get(iid, {})
    folder = rec.get('folder')
    if not folder or not os.path.isdir(folder):
        tag = (x['end'] or '').replace('-', '')[2:] or '마감확인'
        folder = os.path.join(PREP, safe(f"{tag}_{x['agency']}_{x['title']}", 70))
        os.makedirs(folder, exist_ok=True)
    if not x.get('files') and x['source'] not in ('kpaa', 'ibs') and not x['source'].startswith('ripcBD'):
        try:
            c.detail(c.Web(0), x)
        except Exception:
            pass
    ok, fail = [], []
    for f in x.get('files') or []:
        try:
            fetch_file(f['url'], folder, f['name'], x['url'], f.get('post', False))
            ok.append(f['name'])
        except Exception as e:
            fail.append(f"{f['name']} ({e})")
    copied, skipped = [], []
    if os.path.isdir(COMMON):
        dest = os.path.join(folder, '공통서류')
        for n in sorted(os.listdir(COMMON)):
            src = os.path.join(COMMON, n)
            if os.path.isfile(src) and fresh_links(n):
                skipped.append(n)
            elif os.path.isfile(src) and n != '읽어주세요.txt':
                os.makedirs(dest, exist_ok=True)
                if not os.path.exists(os.path.join(dest, n)):
                    shutil.copy2(src, dest)
                copied.append(n)
    memo = os.path.join(folder, '공고요약_체크리스트.txt')
    if not os.path.exists(memo):
        lines = [x['title'], '', f"기관: {x['org']}", f"등록일: {x['posted'] or '-'}",
                 f"마감일: {x['end'] or '확인 필요'}" + (' (본문에서 자동으로 읽은 날짜 – 공고문에서 다시 확인)' if x.get('end_guess') else ''),
                 f"원문: {x['url']}", '', '[준비 체크리스트] 일반적인 항목이므로 공고문의 제출서류를 우선하세요.']
        for t in CHECK.get(x['type'], CHECK['other']):
            links = fresh_links(t)
            lines.append(f'□ {t}' + (' → 새로 발급: ' + ', '.join(f'{a} {b}' for a, b in links) if links else ''))
        lines += ['', '[공고 본문]', x.get('summary') or '(본문은 원문 링크에서 확인)']
        with open(memo, 'w', encoding='utf-8-sig') as f:
            f.write('\n'.join(lines))
    rec['folder'] = folder
    if rec.get('state', '') in ('', '관심'):
        rec['state'] = '준비중'
    rec['updated'] = dt.date.today().isoformat()
    with c.LOCK:
        mine = c.load(MINE, {})
        mine[iid] = rec
        c.save(MINE, mine)
    return dict(folder=folder, ok=ok, fail=fail, copied=copied, skipped=skipped)


def find_docs():
    """상위 폴더에서 자주 내는 서류의 최근 파일을 찾아 보여주기만 한다 (복사·이동하지 않음)."""
    if DOCS_CACHE['data'] is not None and (dt.datetime.now() - DOCS_CACHE['at']).seconds < 1800:
        return DOCS_CACHE['data']
    root = os.path.dirname(c.BASE)
    hits = {k: [] for k in DOCS}
    n = 0
    for d, subs, files in os.walk(root):
        if os.path.abspath(d) == c.BASE:
            subs[:] = []
            continue
        if d.count(os.sep) - root.count(os.sep) >= 4:
            subs[:] = []
        for f in files:
            n += 1
            if not re.search(r'\.(pdf|hwpx?|docx?|jpg|png)$', f, re.I):
                continue
            for k, p in DOCS.items():
                if re.search(p, f):
                    full = os.path.join(d, f)
                    try:
                        hits[k].append((os.path.getmtime(full), full))
                    except OSError:
                        pass
        if n > 200000:
            break
    out = []
    for k, v in hits.items():
        v.sort(reverse=True)
        out.append(dict(kind=k + (' (참고용, 새로 발급)' if fresh_links(k) else ''), files=[dict(name=os.path.basename(p), dir=os.path.relpath(os.path.dirname(p), root), path=p,
                                            date=dt.date.fromtimestamp(m).isoformat()) for m, p in v[:4]]))
    DOCS_CACHE.update(at=dt.datetime.now(), data=out)
    return out


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def out(self, obj, code=200, ctype='application/json; charset=utf-8'):
        b = obj if isinstance(obj, bytes) else json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        self.wfile.write(b)

    def local(self):
        port = self.server.server_address[1]
        return self.headers.get('Host') in (f'127.0.0.1:{port}', f'localhost:{port}')

    def do_GET(self):
        if not self.local():
            return self.out({'error': '접근 불가'}, 403)
        p = urllib.parse.urlparse(self.path).path
        if p == '/':
            with open(os.path.join(HERE, 'ui.html'), encoding='utf-8') as f:
                return self.out(f.read().replace('__TOKEN__', TOKEN).encode(), ctype='text/html; charset=utf-8')
        if p == '/ping':
            return self.out({'app': 'grant-monitor'})
        if self.headers.get('X-Token') != TOKEN:      # 다른 웹사이트가 내 기록을 읽지 못하게 한다
            return self.out({'error': '새로고침 해주세요'}, 403)
        if p == '/api/data':
            return self.out(view())
        if p == '/api/progress':
            with c.LOCK:
                return self.out(dict(c.STATUS, log=c.STATUS['log'][-3:]))
        if p == '/api/docs':
            return self.out(find_docs())
        self.out({'error': '없는 주소'}, 404)

    def do_POST(self):
        if not self.local() or self.headers.get('X-Token') != TOKEN:
            return self.out({'error': '새로고침 해주세요'}, 403)
        try:
            q = json.loads(self.rfile.read(min(int(self.headers.get('Content-Length', 0)), 200000)) or b'{}')
            self.out(self.act(self.path, q))
        except KeyError:
            self.out({'error': '공고를 찾을 수 없습니다'}, 404)
        except Exception as e:
            self.out({'error': str(e) or type(e).__name__}, 500)

    def act(self, p, q):
        if p == '/api/collect':
            deep = bool(q.get('deep'))
            if not c.STATUS['running']:
                threading.Thread(target=c.collect, args=(deep,), daemon=True).start()
            return {'ok': True}
        if p == '/api/mine':
            iid = q['id']
            if iid not in c.load(c.DB, {'items': {}})['items']:
                raise KeyError(iid)
            with c.LOCK:
                mine = c.load(MINE, {})
                rec = mine.setdefault(iid, {})
                if 'state' in q:
                    if q['state'] not in STATES:
                        raise ValueError('알 수 없는 상태')
                    rec['state'] = q['state']
                if 'memo' in q:
                    rec['memo'] = str(q['memo'])[:5000]
                if 'checks' in q:
                    rec['checks'] = [int(i) for i in q['checks']][:50]
                if 'end' in q:
                    rec['end'] = dt.date.fromisoformat(q['end']).isoformat() if q['end'] else ''
                rec['updated'] = dt.date.today().isoformat()
                c.save(MINE, mine)
            return rec
        if p == '/api/prepare':
            return prepare(q['id'])
        if p == '/api/open':
            what = q.get('what')
            if what == 'common':
                path = COMMON
            elif what == 'doc':          # 화면에 보여준 서류의 폴더만 연다
                path = next(os.path.dirname(f['path']) for g in find_docs() for f in g['files'] if f['path'] == q['path'])
            else:
                path = c.load(MINE, {})[q['id']]['folder']
            if not os.path.isdir(path):
                raise ValueError('폴더가 없습니다')
            os.startfile(path)
            return {'ok': True}
        if p == '/api/key':
            s = c.load(c.SETTINGS, {})
            s['g2b_key'] = str(q.get('key', '')).strip()[:300]
            c.save(c.SETTINGS, s)
            return {'ok': True}
        if p == '/api/pushkey':         # 홈페이지로 KAUTM 공고를 보낼 때 쓰는 암호를 새로 만든다
            s = c.load(c.SETTINGS, {})
            s['push_key'] = secrets.token_hex(32)
            c.save(c.SETTINGS, s)
            return {'key': s['push_key']}
        raise ValueError('없는 기능')


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False
    daemon_threads = True


def main():
    port = int(os.environ.get('GRANT_PORT', PORT))
    url = f'http://127.0.0.1:{port}/'
    quiet = '--no-browser' in sys.argv
    os.makedirs(COMMON, exist_ok=True)
    note = os.path.join(COMMON, '읽어주세요.txt')
    if not os.path.exists(note):
        with open(note, 'w', encoding='utf-8-sig') as f:
            f.write(README)
    try:
        srv = Server(('127.0.0.1', port), H)
    except OSError:
        print('이미 실행 중입니다. 브라우저를 엽니다.')
        if not quiet:
            webbrowser.open(url)
        return
    db = c.load(c.DB, {})
    at = db.get('collected_at')
    if '--no-collect' not in sys.argv and (
            not at or dt.datetime.now() - dt.datetime.fromisoformat(at) > dt.timedelta(hours=6)):
        threading.Thread(target=c.collect, args=(not at,), daemon=True).start()
    print('지원사업 모니터가 열렸습니다:', url, '\n이 창을 닫으면 종료됩니다.', flush=True)
    if not quiet:
        webbrowser.open(url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
