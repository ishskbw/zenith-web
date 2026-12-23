# -*- coding: utf-8 -*-
"""지원사업 모니터: 로그인한 직원만 보는 /grants.html 의 서버 함수 (주소는 /api/grants)

GET   Authorization: Bearer <Firebase ID 토큰>  → 공고 목록
GET   Authorization: Bearer <CRON_SECRET>       → 매일 아침 6시(한국 시각) 자동 수집 (vercel.json의 crons)
POST  {"action": "mine", "id": …}               → 진행 상태·메모·체크 저장
POST  {"action": "collect"}                     → 지금 수집

저장소가 공개되어 있으므로 키는 코드에 적지 않고 Vercel 환경 변수에서 읽는다.
  FIREBASE_SERVICE_ACCOUNT  Firebase 서비스 계정 키(JSON 전체)
  G2B_KEY                   공공데이터포털 나라장터 인증키
  CRON_SECRET               자동 수집용 임의의 긴 문자열
수집 코드(api/_grants)는 사무소 컴퓨터의 '사업 관련 모니터링/app'과 같은 파일이다.
"""
import base64
import datetime as dt
import gzip
import hashlib
import hmac
import http.server
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

os.environ['TZ'] = 'Asia/Seoul'                     # 마감일은 한국 날짜로 계산한다
if hasattr(time, 'tzset'):
    time.tzset()
os.environ.setdefault('GRANT_DATA', '/tmp/grants')
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '_grants'))
import collect as c      # noqa: E402
import server as s       # noqa: E402

# 홈페이지 화면에도 들어 있는 공개 값 (비밀번호가 아님)
WEB_KEY = 'AIzaSyDRP0yiJKsIvGCZdt_-EopgaesGJ7aIKAI'
SITE = 'https://www.ipzenith.com/'
MAX_DOC = 1_000_000                                 # Firestore 문서 하나의 한도(1MiB)보다 조금 작게
TIME_LIMIT = 170                                    # 이 시간이 지나면 새 묶음을 시작하지 않는다 (함수 한도 300초)
RUN_LOCK = 300
_token = {'value': None, 'until': 0}
_busy = threading.Lock()


class Problem(Exception):
    def __init__(self, code, msg):
        super().__init__(msg)
        self.code = code


def call(url, body=None, headers=None, method=None):
    data = json.dumps(body).encode() if isinstance(body, dict) else body
    h = {'Content-Type': 'application/json'} if isinstance(body, dict) else {}
    req = urllib.request.Request(url, data=data, headers={**h, **(headers or {})}, method=method)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read() or b'{}')


# ── 로그인 확인 ────────────────────────────────────────────
def staff(token):
    """Firebase에 토큰을 확인하고, 직원 명단에 있는 사람만 통과시킨다."""
    try:
        r = call('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + WEB_KEY, {'idToken': token}, {'Referer': SITE})
        email = r['users'][0]['email']
    except urllib.error.HTTPError as e:
        if e.code == 400:
            raise Problem(401, '로그인이 필요합니다') from None
        raise Problem(502, '로그인 확인 서버에 연결하지 못했습니다') from None
    except (KeyError, IndexError):
        raise Problem(401, '로그인이 필요합니다') from None
    with open(os.path.join(os.path.dirname(HERE), 'src', 'userProfiles.json'), encoding='utf-8') as f:
        people = {k.lower(): v for k, v in json.load(f).items()}
    who = people.get(email.lower())
    if not who:
        raise Problem(403, '직원 명단에 없는 계정입니다')
    return who['name']


# ── Firestore (서비스 계정으로 접근) ──────────────────────────
def account():
    try:
        return json.loads(os.environ['FIREBASE_SERVICE_ACCOUNT'])
    except (KeyError, ValueError):
        raise Problem(503, '서버 설정(FIREBASE_SERVICE_ACCOUNT)이 아직 없습니다') from None


def access_token():
    if _token['until'] > time.time():
        return _token['value']
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding
    a, now = account(), int(time.time())

    def b64(b):
        return base64.urlsafe_b64encode(b).rstrip(b'=')
    head = b64(b'{"alg":"RS256","typ":"JWT"}') + b'.' + b64(json.dumps({
        'iss': a['client_email'], 'scope': 'https://www.googleapis.com/auth/datastore',
        'aud': 'https://oauth2.googleapis.com/token', 'iat': now, 'exp': now + 3600}).encode())
    key = serialization.load_pem_private_key(a['private_key'].encode(), None)
    jwt = head + b'.' + b64(key.sign(head, padding.PKCS1v15(), hashes.SHA256()))
    r = call('https://oauth2.googleapis.com/token', urllib.parse.urlencode({
        'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion': jwt.decode()}).encode())
    _token.update(value=r['access_token'], until=now + r.get('expires_in', 3600) - 300)
    return _token['value']


def fire(method, path, body=None, query=''):
    url = f"https://firestore.googleapis.com/v1/projects/{account()['project_id']}/databases/(default)/documents/{path}{query}"
    try:
        return call(url, body, {'Authorization': 'Bearer ' + access_token()}, method)
    except urllib.error.HTTPError as e:
        if e.code == 404 and method == 'GET':
            return None
        raise Problem(502, f'저장소 오류 ({e.code})') from None


def read_db():
    d = fire('GET', 'grantMonitor/notices')
    if not d:
        return {'items': {}, 'sources': {}}
    return json.loads(gzip.decompress(base64.b64decode(d['fields']['gz']['bytesValue'])))


def write_db(db):
    b = gzip.compress(json.dumps(db, ensure_ascii=False).encode(), 9)
    if len(b) > MAX_DOC:                            # 넘치면 화면에 안 나오는 공고의 본문부터 뺀다
        for x in db['items'].values():
            if x['type'] == 'other':
                x['summary'], x['files'] = '', []
        b = gzip.compress(json.dumps(db, ensure_ascii=False).encode(), 9)
    if len(b) > MAX_DOC:
        raise Problem(507, '공고가 저장 한도를 넘었습니다')
    fire('PATCH', 'grantMonitor/notices', {'fields': {
        'gz': {'bytesValue': base64.b64encode(b).decode()}, 'at': {'stringValue': db.get('collected_at') or ''}}})


def status_doc(iid):
    return 'grantStatus/' + hashlib.sha256(iid.encode()).hexdigest()[:32]


def read_mine():
    out, page = {}, ''
    while True:
        r = fire('GET', 'grantStatus', query='?pageSize=300' + (f'&pageToken={urllib.parse.quote(page)}' if page else '')) or {}
        for d in r.get('documents', []):
            f = {k: v.get('stringValue', '') for k, v in d.get('fields', {}).items()}
            f['checks'] = json.loads(f.get('checks') or '[]')
            out[f.pop('id')] = f
        page = r.get('nextPageToken')
        if not page:
            return out


def save_mine(q, name):
    iid = str(q['id'])[:300]
    rec = {}
    if 'state' in q:
        if q['state'] not in s.STATES:
            raise Problem(400, '알 수 없는 상태')
        rec['state'] = q['state']
    if 'memo' in q:
        rec['memo'] = str(q['memo'])[:5000]
    if 'checks' in q:
        rec['checks'] = json.dumps(sorted({int(i) for i in q['checks']})[:50])
    if 'end' in q:
        rec['end'] = dt.date.fromisoformat(q['end']).isoformat() if q['end'] else ''
    if not rec:
        raise Problem(400, '저장할 내용이 없습니다')
    rec.update(id=iid, by=name, updated=dt.date.today().isoformat())
    mask = '?' + '&'.join('updateMask.fieldPaths=' + k for k in rec)      # 보낸 항목만 바꿔 다른 사람의 기록을 덮지 않는다
    fire('PATCH', status_doc(iid), {'fields': {k: {'stringValue': v} for k, v in rec.items()}}, mask)
    if 'checks' in rec:
        rec['checks'] = json.loads(rec['checks'])
    return rec


# ── 화면에 보낼 목록 ─────────────────────────────────────────
def listing():
    v = s.view(read_db(), read_mine())
    for x in v['items']:
        if x['state'] == 'closed' and not x['mine']:      # 지난 공고는 제목과 날짜만 (연간 일정용)
            x['summary'], x['files'], x['checklist'], x['fresh'] = '', [], [], {}
    return v


# ── 수집 ───────────────────────────────────────────────────
def run():
    """오래된 기관부터 묶음으로 수집하고, 묶음마다 저장한다. 남은 게시판 수를 돌려준다."""
    if not _busy.acquire(blocking=False):
        raise Problem(409, '이미 수집하고 있습니다')
    try:
        lock = fire('GET', 'grantMonitor/run')
        now = time.time()
        if lock and now - float(lock['fields']['at']['stringValue'] or 0) < RUN_LOCK:
            raise Problem(409, '이미 수집하고 있습니다. 몇 분 뒤 새로고침해 주세요')
        fire('PATCH', 'grantMonitor/run', {'fields': {'at': {'stringValue': str(now)}}})
        try:
            db = read_db()
            agencies = {}
            for x in c.SOURCES:
                agencies.setdefault(x[1], []).append(x[0])
            fresh = (dt.datetime.now() - dt.timedelta(minutes=30)).isoformat()
            src = {i: db['sources'].get(i, {}) for ids in agencies.values() for i in ids}
            # 못 읽은 곳은 방금 시도했더라도 다시 읽는다
            at = {a: min((src[i].get('at') or '') if src[i].get('ok') else '' for i in ids) for a, ids in agencies.items()}
            todo = sorted((a for a in agencies if at[a] < fresh), key=at.get)
            while todo and time.time() - now < TIME_LIMIT:
                part, todo = todo[:10], todo[10:]
                c.save(c.DB, db)
                c.collect(only=[i for a in part for i in agencies[a]])
                db = c.load(c.DB, None)
                write_db(db)
            return {'ok': True, 'left': sum(len(agencies[a]) for a in todo)}
        finally:
            fire('PATCH', 'grantMonitor/run', {'fields': {'at': {'stringValue': '0'}}})
    finally:
        _busy.release()


class handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def out(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        zipped = 'gzip' in (self.headers.get('Accept-Encoding') or '') and len(b) > 2000
        if zipped:
            b = gzip.compress(b, 6)
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        if zipped:
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Cache-Control', 'private, no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(b)

    def answer(self, work):
        try:
            t = self.headers.get('Authorization') or ''
            if not t.startswith('Bearer ') or len(t) < 20:
                raise Problem(401, '로그인이 필요합니다')
            self.out(200, work(t[7:]))
        except Problem as e:
            self.out(e.code, {'error': str(e)})
        except (KeyError, ValueError, TypeError):
            self.out(400, {'error': '잘못된 요청입니다'})
        except Exception as e:
            print('grants failed', type(e).__name__, flush=True)      # 키나 주소가 섞일 수 있어 종류만 남긴다
            self.out(500, {'error': '서버 오류가 났습니다'})

    def do_GET(self):
        def work(t):
            secret = os.environ.get('CRON_SECRET') or ''
            if len(secret) >= 16 and hmac.compare_digest(t.encode(), secret.encode()):
                return run()
            staff(t)
            return listing()
        self.answer(work)

    def do_POST(self):
        def work(t):
            name = staff(t)
            q = json.loads(self.rfile.read(min(int(self.headers.get('Content-Length') or 0), 100_000)) or b'{}')
            if q.get('action') == 'mine':
                return save_mine(q, name)
            if q.get('action') == 'collect':
                return run()
            raise Problem(400, '없는 기능')
        self.answer(work)
