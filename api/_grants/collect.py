# -*- coding: utf-8 -*-
"""특허사무소용 지원사업 공고 수집기 (첨부 hwp·pdf 읽기만 olefile, PyMuPDF를 쓴다)"""
import concurrent.futures as cf
import datetime as dt
import html
import http.cookiejar
import json
import os
import re
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

import docs

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.environ.get('GRANT_DATA') or os.path.join(BASE, 'data')
DB = os.path.join(DATA, 'notices.json')        # 수집 결과 (다시 만들 수 있음)
SETTINGS = os.path.join(DATA, 'settings.json')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
LOCK = threading.RLock()
MAX_DOC = 30 * 1024 * 1024


# ── 공통 도구 ──────────────────────────────────────────────
def load(path, default):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def save(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


class Web:
    """기관별 접속 세션. 서버에 부담을 주지 않도록 요청 사이에 쉰다."""

    def __init__(self, pause=0.4):
        self.o = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.o.addheaders = [('User-Agent', UA)]
        self.pause = pause

    def get(self, url, data=None):
        body = urllib.parse.urlencode(data).encode() if data is not None else None
        for attempt in (1, 2):
            try:
                with self.o.open(url, data=body, timeout=30) as r:
                    b = r.read()
                break
            except urllib.error.HTTPError:
                raise
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(2)
        time.sleep(self.pause)
        m = re.search(rb'charset=["\']?([\w-]+)', b[:3000])
        return b.decode(m.group(1).decode() if m else 'utf-8', 'replace')


    def json(self, url, body):
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={
            'Content-Type': 'application/json; charset=utf-8', 'X-Requested-With': 'XMLHttpRequest'})
        with self.o.open(req, timeout=30) as r:
            b = r.read()
        time.sleep(self.pause)
        return json.loads(b)

    def raw(self, f, referer):
        """첨부파일을 저장하지 않고 메모리로만 받는다."""
        url, _, q = f['url'].partition('?') if f.get('post') else (f['url'], '', '')
        req = urllib.request.Request(url, data=q.encode() if f.get('post') else None, headers={'Referer': referer})
        with self.o.open(req, timeout=40) as r:
            b = r.read(MAX_DOC + 1)
        time.sleep(self.pause)
        if len(b) > MAX_DOC:
            raise ValueError('파일이 너무 큼')
        return b


def strip_noise(t):
    return re.sub(r'<script.*?</script>|<style.*?</style>|<!--.*?-->', '', t, flags=re.S | re.I)


def text(t):
    t = html.unescape(html.unescape(re.sub(r'<[^>]+>', ' ', t)))
    return re.sub(r'[\s\u200b\ufeff]+', ' ', t).strip()


def rows(t, tag='tr'):
    return re.findall(rf'<{tag}\b.*?</{tag}>', strip_noise(t), re.S)


DATE = re.compile(r"(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})")


def iso(y, m, d):
    try:
        return dt.date(int(y), int(m), int(d)).isoformat()
    except ValueError:
        return None


def dates(t):
    return [x for x in (iso(*m) for m in DATE.findall(t)) if x]


def item(key, title, url, posted=None, start=None, end=None, closed=False, org='', period=''):
    return dict(key=str(key), title=text(title), url=url, posted=posted, start=start, end=end,
                closed=closed, org=org, period=period)


# ── 기관별 읽기 ────────────────────────────────────────────
def kista(bbs):
    def run(w, pages):
        for p in range(1, pages + 1):
            t = w.get(f'https://www.kista.re.kr/user/board.do?bbsId=BBSMSTR_000000000{bbs}&pageIndex={p}')
            for r in rows(t):
                m = re.search(r"fn_detail\('(\d+)'\)\">(.*?)</a>", r, re.S)
                if not m:
                    continue
                d = re.search(r'class="date">\s*([\d-]+)', r)
                yield item(m[1], re.sub(r'<span class="new">.*?</span>', '', m[2]),
                           f'https://www.kista.re.kr/user/boardDetail.do?bbsId=BBSMSTR_000000000{bbs}&nttNo={m[1]}',
                           posted=d[1] if d else None, closed='>마감<' in r)
    return run


def ippro(w, pages):
    """KISTA IP통합지원포털의 협력기관 공고. 대표 홈페이지에 없는 후보군(풀)·연계 과제 모집도 올라온다."""
    base = 'https://biz.kista.re.kr/ippro/com/iprndMain/selectBusinessAnnounce'
    for p in range(1, pages + 1):
        for r in rows(w.get(f'{base}List.do?bbsType=ac&pageIndex={p}')):
            m = re.search(r"view\('(\d+)','(\d+)'\);?\"?>(.*?)</a>", r, re.S)
            if m:
                d = dates(text(r[m.end():]))
                yield item(f'{m[1]}-{m[2]}', m[3], f'{base}View.do?annYy={m[1]}&annId={m[2]}&bbsType=ac',
                           posted=d[0] if d else None, start=d[0] if d else None, end=d[-1] if d else None)


def nst(w, pages):
    """국가과학기술연구회 사업공고 (융합연구 권리·사업화 지원 수행기관 등)"""
    base = 'https://www.nst.re.kr/www/selectBbsNtt'
    for p in range(1, pages + 1):
        for r in rows(w.get(f'{base}List.do?bbsNo=14&key=55&pageIndex={p}')):
            m = re.search(r'nttNo=(\d+)[^>]*>(.*?)</a>', r, re.S)
            if m:
                d = dates(text(r[m.end():]))
                title = re.sub(r'^(종료|진행중?|접수중?|예정)\s+|\s*(여러개의 )?파일 첨부$', '', text(m[2]))
                yield item(m[1], title, f'{base}View.do?key=55&bbsNo=14&nttNo={m[1]}', posted=d[0] if d else None,
                           start=d[0] if len(d) > 1 else None, end=d[-1] if len(d) > 1 else None, closed='종료' in text(r)[:14])


def koipa(menu):
    def run(w, pages):
        t = w.get(f'https://www.koipa.re.kr/home/board/brdList.do?menu_cd={menu}')
        for r in rows(t):
            m = re.search(r"pageviewform\('(\d+)'\);\">(.*?)</a>", r, re.S)
            if m:
                d = dates(r)
                yield item(m[1], m[2], f'https://www.koipa.re.kr/home/board/brdDetail.do?menu_cd={menu}&num={m[1]}',
                           posted=d[0] if d else None, closed='col-status end' in r)
    return run


def kipa(page, board):
    def run(w, pages):
        for p in range(pages):
            t = w.get(f'https://www.kipa.org/kipa/notice/{page}?mode=list&board_no={board}&pager.offset={p * 10}')
            for r in rows(t):
                m = re.search(r'article_no=(\d+)[^>]*>(.*?)</a>', r, re.S)
                if not m:
                    continue
                d = dates(r[m.end():])
                three = len(d) >= 3 and d[0] != d[1]      # 시작일·마감일·작성일이 있는 게시판 (같은 날이면 미입력)
                yield item(m[1], m[2], f'https://www.kipa.org/kipa/notice/{page}?mode=view&article_no={m[1]}',
                           posted=d[-1] if d else None,
                           start=d[0] if three else None, end=d[1] if three else None)
    return run


def moip(menu):
    def run(w, pages):
        t = w.get(f'https://www.moip.go.kr/ko/kpoBultnMgmt.do?menuCd={menu}&parntMenuCd2=SCD0200049')
        for r in rows(t):
            m = re.search(r'href="(/ko/kpoBultnDetail\.do\?[^"]*ntatcSeq=(\d+)[^"]*)"[^>]*>(.*?)</a>', r, re.S)
            if m:
                d = dates(text(r[m.end():]))
                yield item(m[2], m[3], 'https://www.moip.go.kr' + html.unescape(m[1]), posted=d[-1] if d else None)
    return run


def ipnavi(code):
    def run(w, pages):
        w.get(f'https://www.ip-navi.or.kr/ipnavi/board/boardList.navi?boardCode={code}')
        for p in range(1, pages + 1):
            j = json.loads(w.get('https://www.ip-navi.or.kr/ipnavi/board/getBoardList.navi', {
                'boardCode': code, 'boardSeq': '0', 'searchType': 'text', 'searchWord': '',
                'currentPageNo': p, 'recordCountPerPage': 10}), strict=False)
            for x in j['result']['noticeBoardList']:
                yield item(x['boardSeq'], x['title'],
                           f"https://www.ip-navi.or.kr/ipnavi/board/boardDetail.navi?boardCode={code}&boardSeq={x['boardSeq']}",
                           posted=(x.get('noticeTime') or '')[:10] or None)
    return run


RIPC = 'https://pms.ripc.org/pms/biz/applicant/'


def ripc_notice(w, pages):
    w.get(RIPC + 'notice/list.do')
    y = dt.date.today().year
    for year in (y, y + 1):
        for p in range(1, pages + 1):
            j = json.loads(w.get(RIPC + 'notice/getNoticeList.do', {
                'noticeTitle': '', 'bizYear': year, 'centerCode': '', 'bizCategory1': '',
                'recordCountPerPage': 50, 'currentPageNo': p, 'noticeGroupCode': 'NGR001', 'noticeCode': 'NST000'}),
                strict=False)['result']
            for x in j['noticeList']:
                if x['noticeCode'] == 'NST002':      # 작성 중
                    continue
                yield item(x['noticeSeq'], x['noticeTitle'],
                           f"{RIPC}notice/info.do?noticeSeq={x['noticeSeq']}&bizYear={x['bizYear']}",
                           posted=x.get('writeTimeStr'), start=(x.get('startDateStr') or '')[:10] or None,
                           end=(x.get('endDateStr') or '')[:10] or None, closed=x['noticeCode'] == 'NST003',
                           org=(x.get('centerName') or '') + ' 지식재산센터')
            if p >= j['totalPageCount']:
                break


def ripc_board(cat):
    def run(w, pages):
        url = f'{RIPC}board/viewBoardList.do?boardCategoryCode={cat}'
        t = w.get(url)
        m = re.search(r'id="cBoardInfos"[^>]*value=\'([^\']+)', t)
        if not m:
            raise ValueError('목록 토큰을 찾지 못함')
        for p in range(1, pages + 1):
            j = json.loads(w.get(RIPC + 'board/getPostList.do', {
                'sparamCenterCode': '', 'sparamBizYear': '', 'sparamPeriodFormat': '', 'sparamSearchItem': '',
                'sparamSearchKeyword': '', 'currentPageNo': p, 'recordCountPerPage': 10, 'cBoardInfos': m[1]}),
                strict=False)['result']
            for x in j['postList']:
                yield item(x['boardSeq'], x['title'], url, posted=x.get('writeTimeStr'),
                           org=(x.get('centerName') or '') + ' 지식재산센터')
    return run


def kautm(table):
    def run(w, pages):
        for p in range(1, pages + 1):
            t = w.get(f'http://www.kautm.net/bbs/?so_table={table}&page={p}')
            if p == 1 and 'mode=VIEW' not in t:
                raise ValueError(f'목록 대신 다른 응답({len(t)}자): ' + text(re.sub(r'(?is)<(style|script)\b.*?</\1>', ' ', t))[:90])
            for r in rows(t):
                m = re.search(r'href="[^"]*mode=VIEW&(?:amp;)?num=(\d+)[^"]*">(.*?)</a>', r, re.S)
                if m:
                    d = dates(r[m.end():])
                    who = re.search(r'</a></td>\s*<td[^>]*>(.*?)</t', r, re.S)
                    yield item(m[1], m[2], f'http://www.kautm.net/bbs/index.php?so_table={table}&mode=VIEW&num={m[1]}',
                               posted=d[-1] if d else None, org=text(who[1]) if who else '')
    return run


def linkid(base, menu):
    """보건산업진흥원·연구개발특구 공통 게시판"""
    def run(w, pages):
        for p in range(1, pages + 1):
            t = w.get(f'{base}/board?menuId={menu}&pageNum={p}')
            for r in rows(t):
                m = re.search(r'linkId=(\d+)[^>]*>(.*?)</a>', r, re.S)
                if not m:
                    continue
                d = dates(re.sub('<[^>]+>', ' ', r[m.end():]))
                two = len(d) >= 2            # 입찰 게시판: 마감일, 등록일
                yield item(m[1], m[2], f'{base}/board/view?linkId={m[1]}&menuId={menu}',
                           posted=d[1] if two else (d[0] if d else None), end=d[0] if two else None)
    return run


def exportvoucher(w, pages):
    t = w.get('https://www.exportvoucher.com/portal/board/boardList?bbs_id=1')
    for r in rows(t):
        m = re.search(r"goDetail\((\d+)\)'?>(.*?)</a>", r, re.S)
        if m:
            d = dates(r)
            yield item(m[1], m[2], f'https://www.exportvoucher.com/portal/board/boardView?bbs_id=1&ntt_id={m[1]}',
                       posted=d[-1] if d else None)


def mss(w, pages):
    for p in range(1, pages + 1):
        t = w.get(f'https://www.mss.go.kr/site/smba/ex/bbs/List.do?cbIdx=310&pageIndex={p}')
        for r in rows(t):
            m = re.search(r"doBbsFView\('310','(\d+)'.*?title=\"(.*?)\"", r, re.S)
            if not m:
                continue
            per = re.search(r'신청기간</dt>\s*<dd>(.*?)</dd>', r, re.S)
            d = dates(per[1]) if per else []
            alld = dates(text(re.sub(r'<dl>.*?</dl>', '', r, flags=re.S)))
            yield item(m[1], m[2], f'https://www.mss.go.kr/site/smba/ex/bbs/View.do?cbIdx=310&bcIdx={m[1]}',
                       posted=alld[-1] if alld else None, start=d[0] if d else None, end=d[-1] if d else None)


def kiat(board):
    def run(w, pages):
        for p in range(1, pages + 1):
            t = w.get('https://www.kiat.or.kr/front/board/boardContentsListAjax.do', {
                'miv_pageNo': p, 'miv_pageSize': 15, 'board_id': board, 'state_filter': '', 'LISTOP': '', 'mode': 'W'})
            for r in rows(t):
                m = re.search(r"contentsView\('(\w+)'\)[^>]*>(.*?)</a>", r, re.S)
                if m:
                    d = dates(r[m.end():])
                    yield item(m[1], m[2],
                               f'https://www.kiat.or.kr/front/board/boardContentsView.do?board_id={board}&contents_id={m[1]}',
                               posted=d[0] if d else None, start=d[1] if len(d) > 2 else None,
                               end=d[2] if len(d) > 2 else None)
    return run


def ibs(w, pages):
    t = w.get('https://www.ibs.re.kr/cop/bbs/BBSMSTR_000000000601/selectBoardList.do')
    for r in rows(t):
        m = re.search(r'<a href="([^"]+)"[^>]*>(.*?)</a>', r, re.S)
        if m:
            u = urllib.parse.urljoin('https://www.ibs.re.kr', html.unescape(m[1]))
            d = dates(r)
            yield item(u.split('bidPbancNo=')[-1], m[2], u, end=d[0] if d else None, closed='마감' in text(r)[:12])


def kbsi(w, pages):
    seen = set()
    for m in re.finditer(r'<a[^>]*href="(/board/view\?menuId=MENU0020502\d*&(?:amp;)?titleId=(\w+)[^"]*)"[^>]*>(.*?)</a>',
                         strip_noise(w.get('https://www.kbsi.re.kr/mps')), re.S):
        if m[2] in seen:
            continue
        seen.add(m[2])
        s = text(m[3])
        d = dates(s)
        yield item(m[2], re.sub(r'^입찰\s+|\s*20\d\d\.\d\d\.\d\d.*$', '', s),
                   'https://www.kbsi.re.kr' + html.unescape(m[1]), posted=d[-1] if d else None)


def compa(w, pages):
    t = w.get('https://www.compa.re.kr/board/BB00000002/list.do')
    for r in rows(t):
        m = re.search(r'href="(/board/BB00000002/detail\.do\?nttId=(\w+))">(.*?)</a>', r, re.S)
        if m:
            d = dates(r[m.end():])
            yield item(m[2], m[3], 'https://www.compa.re.kr' + m[1], posted=d[0] if d else None,
                       start=d[0] if d else None, end=d[-1] if d else None, closed='badge closed' in r)


BIZ_WORDS = ['특허', '지식재산', '상표', 'IP', '기술보호', '수행기관', '공급기업', '전문가', '컨설팅', '기술이전', '기술거래']


def bizinfo(w, pages):
    for word in BIZ_WORDS:
        q = urllib.parse.urlencode({'rows': 50, 'cpage': 1, 'schEndAt': 'N', 'condition': 'searchPblancNm',
                                    'condition1': 'AND', 'keyword': word})
        for r in rows(w.get('https://www.bizinfo.go.kr/sii/siia/selectSIIA200View.do?' + q)):
            m = re.search(r'pblancId=(PBLN_\d+)"[^>]*>(.*?)</a>', r, re.S)
            if not m:
                continue
            cells = [text(c) for c in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)]
            d = dates(cells[3]) if len(cells) > 6 else []
            yield item(m[1], m[2], f'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId={m[1]}',
                       posted=cells[6] if len(cells) > 6 and DATE.match(cells[6]) else None,
                       start=d[0] if len(d) > 1 else None, end=d[-1] if d else None,
                       org=' / '.join(cells[4:6]) if len(cells) > 6 else '', period='' if d else (cells[3] if len(cells) > 6 else ''))


def kstartup(w, pages):
    seen = set()
    for p in range(1, 21):                              # 모집 중인 공고만 있는 목록이라 끝까지 읽는다
        t = w.get(f'https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?page={p}')
        ids = set(re.findall(r'go_view\((\d+)\)', t))
        if ids <= seen:
            break
        seen |= ids
        for r in rows(t, 'li'):
            m = re.search(r"go_view\((\d+)\).*?class=\"tit\">(.*?)</p>", r, re.S)
            if not m:
                continue
            s = text(r)

            def pick(label):
                x = re.search(label + r'\s*(20\d\d-\d\d-\d\d)', s)
                return x[1] if x else None
            info = [text(x) for x in re.findall(r'<span class="list">(.*?)</span>', r, re.S)]
            yield item(m[1], m[2], f'https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?schM=view&pbancSn={m[1]}',
                       posted=pick('등록일자'), start=pick('시작일자'), end=pick('마감일자'),
                       org=info[1] if len(info) > 1 else '')


MONTHS = {m: i for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(), 1)}


def at_board(path, idname):
    """aT 공지사항·입찰공고. 날짜가 'Fri Dec 18 16:00:17 KST 2026' 형식이다."""
    def run(w, pages):
        base = 'https://www.at.or.kr' + path
        for p in range(1, pages + 1):
            for r in rows(w.get(f'{base}/list.action?at.condition.currentPage={p}')):
                m = re.search(rf'{idname}=(\d+)[^>]*>(.*?)</a>', r, re.S)
                if not m:
                    continue
                d = re.search(r'\w{3} (\w{3}) (\d{1,2}) [\d:]+ KST (20\d\d)', r)
                # 목록의 '마감' 표시는 당일 올라온 공고에도 붙어 있어 쓰지 않는다
                title = re.sub(r'<span class="(?:sticker-box|hideTxt)[^"]*">.*?</span>(?:\s*</span>)?', '', m[2], flags=re.S)
                yield item(m[1], title, f'{base}/view.action?{idname}={m[1]}',
                           posted=iso(d[3], MONTHS[d[1]], d[2]) if d else None)
    return run


def at_export(w, pages):
    """aT 수출지원사업 모집공고 (해외 지식재산권 보호 지원 등)"""
    base = 'https://global.at.or.kr/front/bizReq/'
    urls = [f'{base}brList.do?_mtype=B&_dept1=3&_type=A']
    urls += [f'{base}brList.do?_mtype=B&_dept1=3&page={p}' for p in range(1, pages + 1)]
    for u in urls:
        for r in rows(w.get(u)):
            m = re.search(r"goViewPage\('(\d+)','(\d+)'\);\"[^>]*>(.*?)</a>", r, re.S)
            if m:
                d = dates(r)
                yield item(m[1], m[3], f'{base}brView.do?proj_id={m[1]}&proj_detail_id={m[2]}&_mtype=B&_dept1=3',
                           posted=d[0] if d else None, start=d[0] if d else None, end=d[-1] if d else None)


ALIO = 'https://www.alio.go.kr/occasional/'
ALIO_WORDS = ['특허', '지식재산', '산업재산', '지재권', '상표', 'IP', '변리사', '발명', '선행기술', '영업비밀', '기술보호',
              '기술이전', '기술가치', '기술평가', '기술사업화', '해외출원']


def alio(w, pages):
    """알리오: 모든 공공기관의 입찰공고를 검색어로 모은다. 나라장터 첨부파일 주소도 준다."""
    old = (dt.date.today() - dt.timedelta(days=500)).isoformat()

    def one(word):
        w1, out = Web(0.2), []
        # 자주 나오는 말만 여러 쪽을 읽는다 (알리오는 검색 한 번에 6초쯤 걸린다)
        for p in range(1, (pages if word in ('특허', '지식재산', 'IP', '상표') else max(1, pages // 2)) + 1):
            q = urllib.parse.urlencode({'type': 'title', 'word': word, 'pageNo': p})
            got = json.loads(w1.get(f'{ALIO}findBidList.json?{q}'))['data']['result'] or []
            out += got
            if len(got) < 10 or (got[-1]['bdate'] or '').replace('.', '-') < old:
                break
        return out
    with cf.ThreadPoolExecutor(4) as p:
        found = {x['seq']: x for got in p.map(one, ALIO_WORDS) for x in got}
    for x in found.values():
        posted = (x['bdate'] or '').replace('.', '-')
        if posted >= old:
            yield item(x['seq'], x['rtitle'], f"{ALIO}bidDtl.do?seq={x['seq']}", posted=posted,
                       end=(x['bidInfoEndDt'] or '').strip().replace('.', '-') or None, org=x['pname'])


def alio_detail(w, it):
    d = json.loads(w.get(f"{ALIO}findBidDtl.json?seq={it['url'].split('seq=')[1]}"))['data']
    it['files'] = [{'name': f['fileNm'], 'url': f['fileNo']} for f in d.get('fileList') or []
                   if str(f.get('fileNo')).startswith('https://')][:20]
    it['summary'] = text(d['bidDtl'].get('content') or '')[:2500]
    link = (d['bidDtl'].get('refrUrl') or '').strip()
    if re.match(r'https?://', link):
        it['url2'] = link
    it['detailed'] = True


def ntis(w, pages):
    """국가R&D통합공고 가운데 접수 중인 것 전부"""
    base = 'https://www.ntis.go.kr/rndgate/eg/un/ra/'
    for p in range(1, 21):
        got = [r for r in rows(w.get(base + 'mng.do', {'searchStatusList': 'B', 'pageIndex': p, 'searchFormList': '',
                                                       'searchKeyword': '', 'flag': ''})) if 'fn_view' in r]
        for r in got:
            m = re.search(r"fn_view\('(\d+)'\)[^>]*>(.*?)</a>", r, re.S)
            org = re.search(r'data-title="부처명"[^>]*>(.*?)</td>', r, re.S)
            d = [re.search(rf'data-title="{k}"[^>]*>\s*(20\d\d)\.(\d\d)\.(\d\d)', r) for k in ('접수일', '마감일')]
            if m:
                a, b = [iso(*x.groups()) if x else None for x in d]
                yield item(m[1], m[2], f'{base}view.do?roRndUid={m[1]}&flag=rndList', posted=a, start=a, end=b,
                           org=text(org[1]) if org else '')
        if len(got) < 10:
            break


def sba(page, method):
    """서울경제진흥원 입찰공고·공지사항"""
    def run(w, pages):
        base = 'https://www.sba.seoul.kr/Pages/CustomerCenter/'
        w.get(base + page)
        for p in range(1, pages + 1):
            d = w.json(f'{base}{page}/{method}', {'Params': {'search_option': '', 'search_text': '', 'P_PAGE_NUM': str(p)}})
            for x in d['d']['list'] or []:
                url = urllib.parse.urljoin(base, html.unescape(x['page_url']))
                k = re.search(r'[0-9a-f]{8}-[0-9a-f-]{27}|\d{3,}', url, re.I)
                a = dates(x.get('write_date') or '')
                yield item(k[0] if k else url, x['title'], url, posted=a[0] if a else None)
    return run


def koat(w, pages):
    """한국농업기술진흥원 사업공고"""
    base = 'https://www.koat.or.kr/board/business/'
    for p in range(1, pages + 1):
        for r in rows(w.get(f'{base}list.do?page={p}')):
            m = re.search(r'postLink\((\d+)\)"?[^>]*>([^<]+)</a>', r)
            if m:
                d = dates(r)
                yield item(m[1], m[2], f'{base}{m[1]}/view.do', posted=d[-1] if d else None)


def winwin(w, pages):
    """대·중소기업·농어업협력재단 사업공고 (기술보호 등)"""
    base = 'https://www.win-win.or.kr/kr/board/notice_enter/'
    for p in range(1, pages + 1):
        for r in rows(w.get(f'{base}boardList.do?pageIndex={p}'), 'li'):
            m = re.search(r'bbsIdx=(\d+).*?<a\b[^>]*>(.*?)</a>', r, re.S)
            d = re.search(r'(\d\d)\.(\d\d)\.(\d\d)\s*~\s*(\d\d)\.(\d\d)\.(\d\d)', r)
            if m and d:
                a, b = iso('20' + d[1], d[2], d[3]), iso('20' + d[4], d[5], d[6])
                yield item(m[1], m[2], f'{base}boardView.do?bbsIdx={m[1]}', posted=a, start=a, end=b)


def kribb(w, pages):
    """한국생명공학연구원 안내사항 (특허 협력사 선정 등)"""
    base = 'https://www.kribb.re.kr/kor/sub03/'
    for p in range(1, pages + 1):
        for r in rows(w.get(f'{base}sub03_01_03.jsp?page={p}&nowBlock={(p - 1) // 10}')):
            m = re.search(r'b_idx=(\d+)[^>]*>(.*?)</a>', r, re.S)
            if m:
                d = dates(r[m.end():])
                yield item(m[1], m[2], f'{base}sub03_01_03_view.jsp?b_idx={m[1]}', posted=d[0] if d else None)


def kddf(w, pages):
    """국가신약개발재단 사업공고 (IP 컨설팅 용역 등)"""
    base = 'https://www.kddf.org/ko/board/business_notice/'
    for p in range(1, pages + 1):
        for r in rows(w.get(f'{base}?page={p}')):
            m = re.search(r'bc_no=(\d+)[^>]*>(.*?)</a>', r, re.S)
            if m:
                d = dates(r[m.end():])
                yield item(m[1], re.sub(r'<span>\[국가신약개발사업\]</span>', '', m[2]), f'{base}view?bc_no={m[1]}',
                           posted=d[0] if d else None, start=d[1] if len(d) > 2 else None,
                           end=d[-1] if len(d) > 1 else None, closed='완료' in r[m.end():])


def kpaa(w, pages):
    t = w.get('https://www.kpaa.or.kr/guest/bbs/viewForm.do?th0006MngNo=1')
    for r in rows(t):
        m = re.search(r"fn_detail\('(\d+)','(\d+)'\).*?class=\"text-truncate\">(.*?)</a>", r, re.S)
        if m:
            d = dates(r)
            yield item(m[1], m[3], 'https://www.kpaa.or.kr/guest/bbs/viewForm.do?th0006MngNo=1', posted=d[-1] if d else None)


def kpaa_office(w, pages):
    """대한변리사회 구인정보 > 전담 사무소. 대학·기업이 전담 특허사무소를 모집하는 게시판"""
    base = 'https://www.kpaa.or.kr/kpaa/info/'
    for p in range(1, pages + 1):
        for r in rows(w.get(f'{base}dpoList.do?pageIndex={p}')):
            m = re.search(r"fnGoView\('(\d+)'\).*?class=\"text-truncate\">(.*?)</a>", r, re.S)
            if m:
                d = dates(r)
                who = re.match(r'\s*\[([^\]]+)\]', text(m[2]))
                dept = re.search(r'icon-bbs-dept"></i>(.*?)</span>', r, re.S)
                dept = text(dept[1]) if dept else ''
                yield item(m[1], m[2], f'{base}dpoView.do?th0902MngNo={m[1]}', posted=d[-1] if d else None,
                           org=who[1].strip() if who else '' if dept == '회원지원실' else dept)


G2B_WORDS = ['특허', '지식재산', '산업재산', '지재권', '선행기술', '상표', '기술가치평가', '기술이전', '기술사업화', 'IP-R&D', 'IP 컨설팅', 'FTO']
G2B_LAW = ['4501', '4502']       # 참가 자격 업종이 '변리사업'인 입찰. 제목에 특허가 없어도 찾는다


def g2b_key():
    return (os.environ.get('G2B_KEY') or load(SETTINGS, {}).get('g2b_key') or '').strip()


def won(v):
    try:
        n = round(float(v) / 10000)
    except (TypeError, ValueError):
        return ''
    if n <= 0:
        return ''
    a, b = divmod(n, 10000)
    return ' '.join(x for x in (f'{a}억' if a else '', f'{b:,}만' if b else '') if x) + ' 원'


def g2b(w, pages):
    """나라장터 용역 입찰. 공공데이터포털 '조달청_나라장터 입찰공고정보서비스' 인증키가 필요하다.
    한 번에 7일까지만 조회되므로 pages는 '몇 주 치를 읽을지'를 뜻한다."""
    key = g2b_key()
    if not key:
        raise LookupError('인증키가 없어 건너뜀 (설정에서 입력)')
    key = urllib.parse.unquote(key)          # Encoding/Decoding 키 어느 쪽을 넣어도 동작
    today = dt.date.today()

    def one(job):
        cond, week = job
        w1, out = Web(0.3), []
        for page in range(1, 6):
            q = urllib.parse.urlencode({
                'serviceKey': key, 'pageNo': page, 'numOfRows': 100, 'inqryDiv': 1, 'type': 'json', **cond,
                'inqryBgnDt': (today - dt.timedelta(days=week * 7 + 6)).strftime('%Y%m%d0000'),
                'inqryEndDt': (today - dt.timedelta(days=week * 7)).strftime('%Y%m%d2359')})
            try:
                raw = w1.get('https://apis.data.go.kr/1230000/ad/BidPublicInfoService02/getBidPblancListInfoServcPPSSrch02?' + q)
            except urllib.error.HTTPError as e:
                raise RuntimeError(f'인증키 확인 필요 (응답 {e.code})') from None      # 주소에 든 키를 남기지 않는다
            except OSError:
                raise RuntimeError('나라장터 접속 실패') from None
            try:
                body = json.loads(raw)['response']['body']
            except (ValueError, KeyError):
                m = re.search(r'"resultMsg"\s*:\s*"([^"]+)', raw)
                raise RuntimeError('나라장터 응답 오류: ' + (m[1] if m else '알 수 없는 응답')) from None
            xs = body.get('items') or []
            if isinstance(xs, dict):
                xs = xs.get('item') or []
            xs = [xs] if isinstance(xs, dict) else xs
            out += xs
            if len(xs) < 100:
                break
        return 'indstrytyCd' in cond, out
    jobs = [(c, k) for k in range(pages) for c in
            [{'indstrytyCd': s} for s in G2B_LAW] + [{'bidNtceNm': s} for s in G2B_WORDS]]
    found = {}
    with cf.ThreadPoolExecutor(4) as p:
        for law, xs in p.map(one, jobs):
            for x in xs:
                k = x['bidNtceNo']
                old = found.get(k)
                if not old or str(x.get('bidNtceOrd')) >= str(old[0].get('bidNtceOrd')):      # 정정공고는 마지막 차수만
                    found[k] = (x, law or bool(old and old[1]))
                elif law:
                    found[k] = (old[0], True)
    for k, (x, law) in found.items():
        it = item(k, x['bidNtceNm'], x.get('bidNtceDtlUrl') or x.get('bidNtceUrl') or 'https://www.g2b.go.kr/',
                  posted=(x.get('bidNtceDt') or '')[:10] or None, end=(x.get('bidClseDt') or '')[:10] or None,
                  closed='취소' in (x.get('ntceKindNm') or ''), org=x.get('dminsttNm') or x.get('ntceInsttNm') or '')
        it['law'] = law
        it['price'] = won(x.get('presmptPrce'))
        it['files'] = [{'name': x[f'ntceSpecFileNm{i}'], 'url': x[f'ntceSpecDocUrl{i}']} for i in range(1, 11)
                       if x.get(f'ntceSpecFileNm{i}') and str(x.get(f'ntceSpecDocUrl{i}')).startswith('https://')]
        it['summary'] = ' · '.join(s for s in (
            f"추정가격 {it['price']}(부가세 별도)" if it['price'] else '',
            '계약방법 ' + x['cntrctCnclsMthdNm'] if x.get('cntrctCnclsMthdNm') else '',
            x.get('sucsfbidMthdNm') or '',
            '입찰 마감 ' + x['bidClseDt'][:16] if x.get('bidClseDt') else '',
            '참가자격 등록 마감 ' + x['bidQlfctRgstDt'][:16] if x.get('bidQlfctRgstDt') else '',
            '참가 업종에 변리사업이 들어 있음' if law else '',
            '문의 ' + ' '.join(filter(None, (x.get('ntceInsttOfclNm'), x.get('ntceInsttOfclTelNo')))) if x.get('ntceInsttOfclTelNo') else '') if s)
        yield it


# (아이디, 기관, 게시판, 함수, 첫 수집 때 읽을 쪽수, 지식재산 전문기관 여부)
SOURCES = [
    ('kista382', '한국특허전략개발원', '사업공고', kista(382), 10, True),
    ('kista442', '한국특허전략개발원', '입찰공고', kista(442), 5, True),
    ('kista532', '한국특허전략개발원', '공지사항', kista(532), 3, True),
    ('ippro', '한국특허전략개발원', '포털 협력기관 공고', ippro, 6, True),
    ('koipa41', '한국지식재산보호원', '사업공고', koipa('000041'), 1, True),
    ('koipa42', '한국지식재산보호원', '입찰공고', koipa('000042'), 1, True),
    ('koipa45', '한국지식재산보호원', '공지사항', koipa('000045'), 1, True),
    ('nav1', 'IP-NAVI', '사업공고', ipnavi('B00001'), 5, True),
    ('nav13', 'IP-NAVI', '입찰공고', ipnavi('B00013'), 5, True),
    ('kipa28', '한국발명진흥회', '공지·사업공고', kipa('kw_0403_01.jsp', 28), 10, True),
    ('kipa15', '한국발명진흥회', '입찰공고', kipa('kw_0402.jsp', 15), 10, True),
    ('kipa85', '한국발명진흥회', '유관기관 공지', kipa('kw_0404.jsp', 85), 3, True),
    ('ripc', '지역지식재산센터(RIPC)', '지원사업 공고', ripc_notice, 20, True),
    ('ripcBD40000', '지역지식재산센터(RIPC)', '통합 공지', ripc_board('BD40000'), 5, True),
    ('ripcBD40002', '지역지식재산센터(RIPC)', '센터 사업공지', ripc_board('BD40002'), 5, True),
    ('ripcBD40005', '지역지식재산센터(RIPC)', '유관기관 공지', ripc_board('BD40005'), 3, True),
    ('moip610', '지식재산처', '고시·공고', moip('SCD0200610'), 1, True),
    ('moip609', '지식재산처', '알림사항', moip('SCD0200609'), 1, True),
    ('kautm', '한국대학기술이전협회(KAUTM)', '대학·연구소 소식', kautm('tlo_news'), 25, True),
    ('kautm2', '한국대학기술이전협회(KAUTM)', '협회 소식', kautm('kautm'), 3, True),
    ('kpaa', '대한변리사회', '공지사항', kpaa, 1, True),
    ('kpaa_dpo', '대한변리사회', '전담 사무소', kpaa_office, 4, True),
    ('g2b', '나라장터', '용역 입찰', g2b, 8, False),
    ('khidi1108', '한국보건산업진흥원', '사업공고', linkid('https://www.khidi.or.kr', 'MENU01108'), 5, False),
    ('khidi101', '한국보건산업진흥원', '입찰정보', linkid('https://www.khidi.or.kr', 'MENU00101'), 5, False),
    ('khidi99', '한국보건산업진흥원', '공지사항', linkid('https://www.khidi.or.kr', 'MENU00099'), 3, False),
    ('inno318', '연구개발특구진흥재단', '공지·사업공고', linkid('https://www.innopolis.or.kr', 'MENU00318'), 10, False),
    ('compa', '과학기술사업화진흥원', '공고', compa, 1, False),
    ('kiat90', '한국산업기술진흥원(KIAT)', '사업공고', kiat(90), 8, False),
    ('kiat77', '한국산업기술진흥원(KIAT)', '입찰공고', kiat(77), 4, False),
    ('nst', '국가과학기술연구회(NST)', '사업공고', nst, 30, False),
    ('ibs', '기초과학연구원(IBS)', '입찰공고', ibs, 1, False),
    ('kbsi', '한국기초과학지원연구원(KBSI)', '입찰공고', kbsi, 1, False),
    ('ev', '수출바우처', '공지사항', exportvoucher, 1, False),
    ('kddf', '국가신약개발재단(KDDF)', '사업공고', kddf, 6, False),
    ('alio', '알리오(모든 공공기관)', '입찰공고', alio, 4, False),
    ('ntis', 'NTIS 국가R&D통합공고', '접수 중 공고', ntis, 1, False),
    ('sba_bid', '서울경제진흥원(SBA)', '입찰공고', sba('BidNotice.aspx', 'GetBidNotice'), 10, False),
    ('sba_ntc', '서울경제진흥원(SBA)', '공지사항', sba('Notice.aspx', 'GetData_notice'), 8, False),
    ('kribb', '한국생명공학연구원', '안내사항', kribb, 8, False),
    ('koat', '한국농업기술진흥원', '사업공고', koat, 8, False),
    ('winwin', '대중소기업농어업협력재단', '사업공고', winwin, 8, False),
    ('at_exp', '한국농수산식품유통공사(aT)', '수출지원 모집공고', at_export, 10, False),
    ('at_ntc', '한국농수산식품유통공사(aT)', '공지사항', at_board('/article/apko364000', 'articleId'), 8, False),
    ('at_bid', '한국농수산식품유통공사(aT)', '입찰공고', at_board('/ap/bid/apko363100', 'bidId'), 25, False),
    ('mss', '중소벤처기업부', '사업공고', mss, 10, False),
    ('bizinfo', '기업마당', '검색어 모음', bizinfo, 1, False),
    ('kstartup', 'K-Startup', '모집 중 공고', kstartup, 5, False),
]

# ── 분류 ──────────────────────────────────────────────────
IP = re.compile(r'권리[·ㆍ․‧•/\s]*사업화|특허|지식재산|지재권|산업재산|상표|선행기술|변리|발명|영업비밀|기술유출|기술보호|기술이전|기술거래|기술사업화|'
                r'가치평가|기술평가|브랜드|디자인권|(?<![A-Za-z])IP(?![A-Za-z])|FTO|R&BD', re.I)
IP_WORK = re.compile(r'권리[·ㆍ․‧•/\s]*사업화|특허|지식재산|지재권|산업재산|상표|선행기술|변리|영업비밀|가치평가|기술평가|기술이전|기술거래|'
                     r'(?<![A-Za-z])IP(?![A-Za-z])|FTO|R&BD', re.I)
FIRM = re.compile(r'특허\s*협력\s*(제안|업체|사|사무소)|(특허|상표)\s*(업무|출원)\s*대행|특허\s*(법률)?\s*사무소|특허\s*법인|전담\s*대리인|전담대리|협약\s*사무소|전담\s*사무소|변리사\s*(모집|선정|공모)|대리인.{0,20}(모집|선정|공고)')
PARTNER = re.compile(r'(협력|수행|공급|제공|교육|주관|운영|전문|참여|평가|진단|거래|조사|위탁)\s*기관.{0,14}(모집|선정|공모|지정|등록|신청)|'
                     r'(수행사|공급기업|용역사|사업화\s*전문회사).{0,14}(모집|선정|공모|지정)|풀\s*\(?pool|pool\)?.{0,10}(모집|등록)|지원\s*기관\s*\(컨소시엄\).{0,6}모집|'
                     r'(특허|상표|디자인|선행기술).{0,6}(조사\s*분석|심사\s*지원|선행기술조사).{0,8}사업\s*계획', re.I)
STRONG = re.compile(r'(협력|수행|공급|교육|진단|평가|거래|조사|위탁)\s*기관|수행사|사업화\s*전문회사|풀\s*\(?pool', re.I)
EXPERT = re.compile(r'(위원|전문가|멘토(?!링)|자문단|컨설턴트|강사|상담관|인재풀|심의위원단|국선대리인).{0,16}(모집|공모|위촉|등록|선발|참여|추천|신청)')
BID = re.compile(r'입찰|용역|위탁|제안요청|제안서|연구\s*과제\s*공모')
IT_BID = re.compile(r'전자\s*지불|공보\s*발간|데이터\s*구매|시스템|플랫폼|유지\s*관리|유지\s*보수|홈페이지|서버|네트워크|인쇄|행사|전시|홍보|청소|시설|임차|구매|장비|여행|차량|'
                    r'콜센터|영상|체험|공사|보안\s*관제|콘텐츠|물품|채용|급식|식당|기념품|시상식|박람회|캠프')
NO = re.compile(r'채용|기간제|계약직|직원\s*모집|인턴|입주|합격|선정\s*결과|결과\s*(공고|안내|발표)|개인정보|점검|시스템\s*중단|서비스\s*(일시|중단)|'
                r'부고|경조|경진대회|공모전|수상|시상|낙찰|개찰|유찰|신입생|대학원|특별전형|우수\s*기관\s*선정|징계|장학|취소\s*공고|지정\s*취소|등록\s*취소|경력\s*변리사|위탁운용사|공동상표|심의\s*예정|접수\s*마감|마감\s*안내|한류|토지\s*매각|수의\s*시담|사전\s*규격|협상\s*우선\s*순위|특허\s*(공법|포함|제품)|IP\s*(전화|카메라|폰|기반\s*신호)|(스토리|콘텐츠|캐릭터|웹툰|방송)\s*IP|(최종)?보고서\s*발간|무료\s*(및\s*소액\s*)?나눔')
EVENT = re.compile(r'세미나|포럼|설명회|컨퍼런스|콘퍼런스|교육생|수강|교육\s*(안내|신청)|교육과정\s*참여|참가자|워크숍|간담회|강연|심포지엄|박람회|전시회|페스티벌|관람|서포터즈')
CLIENT = re.compile(r'지원|모집|공고|바우처|신청|접수')
# 특허 사업은 아니지만 사무소도 신청해 볼 수 있는 창업·기업지원 사업의 운영기관 모집
ORG = re.compile(r'(주관|운영|멘토|수행|전문|협력|보육|컨설팅|진단)\s*기관.{0,14}(모집|선정|공모|지정|등록)')
ORG_FIELD = re.compile(r'창업|스타트업|벤처|액셀러레이|사업화|멘토|컨설팅|바우처|중소기업|소상공인|기술\s*보호')
DIRECT = ('firm', 'partner', 'bid', 'expert', 'org')


def classify(title, src_ip, board):
    """firm 전담사무소 / partner 협력·수행기관 / bid 용역 / expert 위원·전문가 / org 창업 지원기관 / client 고객사용 / other"""
    if NO.search(title):
        return 'other'
    if FIRM.search(title):
        return 'firm'
    ip = bool(IP.search(title))
    if EXPERT.search(title) and (src_ip or ip) and not re.search(r'세미나|포럼|교육생|교육\s*(모집|안내|과정)', title):
        return 'expert'
    if PARTNER.search(title) and not EVENT.search(title):
        if (src_ip and (STRONG.search(title) or IP_WORK.search(title))) or IP_WORK.search(title):
            if not re.search(r'참여\s*기관', title) or STRONG.search(title):
                return 'partner'
    if (BID.search(title) or '입찰' in board) and IP_WORK.search(title):
        if not IT_BID.search(title):
            return 'bid'
        return 'other'
    if '입찰' in board or EVENT.search(title):
        return 'other'
    if ORG.search(title) and ORG_FIELD.search(title):
        return 'org'
    if ip and CLIENT.search(title):
        return 'client'
    return 'other'


# 여러 분야를 함께 모집하지만 특허 분야가 포함되는 것으로 확인된 상시 공고
FORCE = {'ev:8410': 'partner'}


# ── 상세 페이지 ─────────────────────────────────────────────
PERIOD = re.compile(r'(접수|신청|공고|모집|제출|입찰|등록)\s*(서\s*)?(기간|기한|마감|일정|일시)|까지|마감')
SHORT = re.compile(r"(?:~|∼|～|〜|–|-)\s*(?:['’‘`´ʹʹ΄′]?(\d{2}|20\d\d)\s*[.년]\s*)?(\d{1,2})\s*[./월]\s*(\d{1,2})")


def find_end(s, posted):
    """'~ 12. 04.(수)' 처럼 연도가 빠진 표기까지 읽어 마감일을 찾는다."""
    ref = dt.date.fromisoformat(posted) if posted else dt.date.today()
    m = re.search(r'\(\s*[~∼～]\s*(?:[^)]|\([^)]*\))*\)', s[:200])      # 제목 끝의 '(~`27.1.6(수) 12:00)'
    if m and not PERIOD.search(m[0]):
        s = '접수기간 ' + m[0] + ' ' + s
    good = []
    for m in PERIOD.finditer(s):
        kind, seg = m[0], (s[max(0, m.start() - 60):m.start()] if m[0] in ('까지', '마감') else s[m.end():m.end() + 90])
        found = []
        for a in SHORT.finditer(seg):
            y = a[1]
            y = int(y) + (2000 if len(y) == 2 else 0) if y else None
            for yy in ([y] if y else [ref.year, ref.year + 1]):
                d = iso(yy, a[2], a[3])
                if d and dt.date.fromisoformat(d) >= ref - dt.timedelta(days=1):
                    found.append((a.start(), d))
                    break
        for a in DATE.finditer(seg):
            d = iso(*a.groups())
            if d and dt.date.fromisoformat(d) >= ref and (kind in ('까지',) or '~' in seg[:a.start() + 1] or '마감' in kind or '기한' in kind):
                found.append((a.start(), d))
        if found:
            rank = 0 if re.match(r'접수|신청|제출|입찰', kind) else 1 if kind not in ('까지', '마감') else 2
            good.append((rank, m.start(), (found[-1] if kind in ('까지', '마감') else min(found))[1]))
    limit = (ref + dt.timedelta(days=400)).isoformat()
    good = [g for g in good if g[2] <= limit]
    return min(good)[2] if good else None


# ── 첨부 공고문에서 마감일 찾기 ───────────────────────────────
_D = r"(?:['’‘`´ʹʹ΄′]?\s*(20\d\d|\d\d)\s*[.년/-]\s*)?(\d{1,2})\s*[.월/-]\s*(\d{1,2})(?!\d)\s*[.일]?"
_GAP = r"\s*(?:\(\s*\S\s*\))?[\s,]*(?:\d{1,2}\s*(?::\s*\d\d|시(?:\s*\d\d분)?))?[\s,]*"
RANGE = re.compile(_D + _GAP + r'(?:부터\s*[~∼～〜–]?|[~∼～〜–])\s*' + _D)
ONE = re.compile(_D)
LABEL = re.compile(r'(접수|신청|제출|응모|참가\s*등록|입찰\s*등록|공모|모집)\s*(서\s*(류)?\s*)?(및\s*\S{1,6}\s*)?(제출\s*|접수\s*|등록\s*)?(기간|기한|마감\s*(일시|일)?|일시)?'
                   r'\s*(?:\([^)]{0,12}\))?\s*(?:[:：]|(?<=[일기][한간시])|(?<=마감)|(?<=마감일)|(?<=\)))\s*')
NOT_NOTICE = re.compile(r'신청서|제안서|양식|서식|동의서|서약|계획서|매뉴얼|manual|요령|안내서|별첨|FAQ', re.I)


def doc_ends(s, posted):
    """공고문 글에서 접수 마감일 후보를 찾는다. 후보가 여럿이면 모두 돌려준다."""
    s = unicodedata.normalize('NFC', re.sub(r'\s+', ' ', s))     # 모양이 같은 따옴표·분리된 한글을 통일
    ref = dt.date.fromisoformat(posted) if posted else dt.date.today()

    def day(y, m, d, after):
        years = [int(y) + (2000 if len(y) == 2 else 0)] if y else [after.year, after.year + 1]
        for yy in years:
            x = iso(yy, m, d)
            if x and after <= dt.date.fromisoformat(x) <= ref + dt.timedelta(days=200):
                return dt.date.fromisoformat(x)

    spans, single = [], []
    for m in LABEL.finditer(s):
        # 일정표에서 '12.18까지 … 접수 마감' 다음 칸의 날짜(결과 통보 등)를 마감일로 읽지 않는다
        if not re.search('[:：]', m[0]) and ONE.search(s[max(0, m.start() - 50):m.start()]):
            continue
        seg = s[m.end():m.end() + 70]
        r = RANGE.match(seg)
        if r:       # '접수 기간: 시작 ~ 끝'. 시작일이 공고일 무렵이어야 접수 기간으로 본다
            a = day(r[1], r[2], r[3], ref - dt.timedelta(days=20))
            b = day(r[4] or None, r[5], r[6], a) if a else None
            if b and a <= ref + dt.timedelta(days=45):
                spans.append(b.isoformat())
            continue
        r = re.match(r'(?:(?:공고일?|공고\s*게시일|현재)\s*(?:로?부터)?\s*)?[~∼～〜–]?\s*' + _D, seg)
        if r and (m[6] or '까지' in seg[r.end():r.end() + 25] or re.search('[~∼～〜–]', r[0])):
            b = day(r[1], r[2], r[3], ref)
            if b:
                single.append(b.isoformat())
    return sorted(set(spans or single))


def read_docs(w, it):
    """본문에 마감일이 없을 때 첨부 공고문을 읽는다. 날짜가 엇갈리면 정하지 않고 알려만 준다."""
    order = {'hwpx': 0, 'hwp': 1, 'docx': 2, 'pdf': 3}
    fs = [f for f in it.get('files') or [] if f['name'].lower().rsplit('.', 1)[-1] in order]
    fs.sort(key=lambda f: (bool(NOT_NOTICE.search(f['name'])), '공고' not in f['name'], order[f['name'].lower().rsplit('.', 1)[-1]]))
    read, net = 0, False
    for f in fs[:3]:
        try:
            b = w.raw(f, it['url'])
        except (OSError, ValueError):
            net = True
            continue
        try:
            s = docs.read(b)
        except Exception:
            continue
        if len(s.strip()) < 100:
            continue
        read += 1
        ends = doc_ends(s, it['posted'])
        if len(ends) == 1:
            it.update(end=ends[0], end_guess=True, end_from=f['name'])
            break
        if ends:
            it['end_note'] = '공고문에 날짜가 여러 개: ' + ', '.join(e[5:].replace('-', '/') for e in ends[:4])
            break
    if not it['end'] and not it.get('end_note'):
        it['end_note'] = ('첨부가 없음' if not fs else '공고문에서도 못 찾음' if read else
                          '첨부를 받지 못함' if net else '첨부를 읽지 못함')
    if it['end']:
        it.pop('end_note', None)
    it['docs_read'] = bool(read) or not net      # 접속 문제였으면 다음 수집 때 다시 시도한다


FILE_EXT = r'(?:hwpx?|pdf|docx?|xlsx?|pptx?|zip|7z|jpg|png)'


def attachments(t, url):
    out = []
    t = strip_noise(t)
    found = []
    for m in re.finditer(r'<(a|button)\b([^>]*)>(.*?)</\1>', t, re.S | re.I):
        attr = m[2].replace('&amp;', '&')      # unescape는 '&para…'를 기호로 바꿔 주소를 깨뜨린다
        link = None
        if x := re.search(r"fn_egov_downFile\('([^']+)'\s*,\s*'?(\d+)", attr):
            link = f'/cmm/fms/FileDown.do?atchFileId={x[1]}&fileSn={x[2]}'
        elif x := re.search(r"fileDown\('?(\d+)", attr):
            link = f'/home/board/fileDownload/{x[1]}.do' if 'koipa' in url else None
        elif 'global.at.or.kr' in url and (x := re.search(r"downloadFile\('([^']+)'\s*,\s*'([^']+)'", attr)):
            link = '/attach/fileDownloadN.do?' + urllib.parse.urlencode({'addfile_id': x[1], 'addfile_nm': x[2]})
        elif x := re.search(r'href=["\']([^"\']*(?:download|filedown|FileDown|down\.)[^"\']*)["\']', attr, re.I):
            link = x[1] if not x[1].lower().startswith('javascript') else None
        if not link:
            continue
        near = text(m[3]) + ' ' + ' '.join(re.findall(r'title="([^"]*)"', attr))
        n = re.search(rf'([^<>|]{{1,150}}?\.{FILE_EXT})', near, re.I)
        if not n:                       # 파일명이 버튼 앞에 따로 적힌 경우
            before = re.findall(rf'([^\n<>|"]{{1,150}}?\.{FILE_EXT})', text(t[max(0, m.start() - 400):m.start()]), re.I)
            if not before:
                continue
            name = before[-1]
        else:
            name = n[1]
        full = re.sub(r'[&?]PHPSESSID=\w+|;jsessionid=[\w.]+', '', urllib.parse.urljoin(url, link))
        name = re.sub(r'^((첨부\s*파일|미리보기|다운로드|내려받기|닫기|\d+\s*KB\)?)\s*)+', '', text(name)).strip()
        found.append((full, name[-120:], bool(n)))
    # 링크 안에 파일명이 직접 적힌 것을 우선한다 (아이콘 링크는 앞 파일명을 잘못 집을 수 있음)
    best = {}
    for full, name, sure in found:
        if full.startswith(('http://', 'https://')) and (full not in best or sure and not best[full][1]):
            best[full] = (name, sure)
    for full, (name, _) in best.items():
        f = {'name': name, 'url': full}
        if '/attach/fileDownloadN.do' in full:      # aT는 POST로만 파일을 준다
            f['post'] = True
        out.append(f)
    return out[:20]


TAIL = re.compile(r'다음글|이전글|이전 글|상담센터\(|콘텐츠 만족도|담당자 정보|개인정보\s*처리방침|목록보기|Comment 작성자|현재 페이지의 내용|COPYRIGHT', re.I)


def summarize(t, title):
    s = text(strip_noise(t))
    keys = [title[:n] for n in (40, 20, 10) if len(title) >= min(n, 6)]
    for k in keys:
        hits = [m.start() for m in re.finditer(re.escape(k), s)]
        if hits:
            i = hits[-1] if len(hits) < 3 else hits[1]
            best = max(hits, key=lambda h: len(TAIL.split(s[h:], maxsplit=1)[0]))
            s = s[best if len(TAIL.split(s[i:], maxsplit=1)[0]) < 200 else i:]
            break
    else:
        return ''
    return TAIL.split(s, maxsplit=1)[0][:2500].strip()


def detail(w, it):
    if it['url'].startswith(ALIO):
        return alio_detail(w, it)
    t = w.get(it['url'])
    if it['title'].endswith('..'):
        full = re.search(re.escape(it['title'].rstrip('. ')) + r'[^<>"]{0,150}', html.unescape(strip_noise(t)).split('</title>')[-1])
        if full and not full[0].endswith('..'):
            it['title'] = text(full[0])
    s = summarize(t, it['title'])
    it['summary'] = s
    it['files'] = attachments(t, it['url'])
    if not it['posted']:
        m = re.search(r'(?:등록일|작성일)\s*:?\s*(20\d\d-\d\d-\d\d)', s)
        it['posted'] = m[1] if m else (dates(s) or [None])[0]
    if not it['end']:
        m = (re.search(r'(?:마감일|접수마감일?)\s*:?\s*(20\d\d-\d\d-\d\d)', s) or
             re.search(r'일정\s*20\d\d-\d\d-\d\d\s*~\s*(20\d\d-\d\d-\d\d)', s))
        it['end'] = m[1] if m else find_end(it['title'], it['posted']) or find_end(s, it['posted'])
        it['end_guess'] = bool(it['end'])       # 본문에서 자동으로 읽은 날짜라는 표시
    it['pool'] = bool(re.search(r'풀\s*\(?\s*pool\s*\)?.{0,15}(등록|기관)|협력기관\s*풀', s, re.I))
    it['detailed'] = True


# ── 실행 ──────────────────────────────────────────────────
STATUS = {'running': False, 'done': 0, 'total': len(SOURCES), 'log': []}


def kind_of(it, src_ip):
    k = FORCE.get(it['id']) or classify(it['title'], src_ip, it['board'])
    if it.get('law') and k not in DIRECT and not re.search(r'수의\s*시담|사전\s*규격', it['title']):
        return 'bid'                                    # 변리사업 업종을 요구하는 입찰은 제목과 상관없이 보여준다
    if it['source'] == 'kpaa_dpo' and k != 'firm' and not NO.search(it['title']):
        return 'firm'                                   # 전담 사무소만 모집하는 게시판
    return k


def run_source(src, db, deep):
    sid, org, board, fn, pages, src_ip = src
    first = deep or sid not in db.get('sources', {}) or not db['sources'][sid].get('ok')
    last = db.get('sources', {}).get(sid, {}).get('at')
    if last and dt.datetime.now() - dt.datetime.fromisoformat(last) > dt.timedelta(days=10):
        first = True                                    # 오래 안 켰으면 그사이 공고까지 깊게 읽는다
    w, got = Web(), {}
    for it in fn(w, pages if first else min(pages, 2)):
        if it['title']:
            got[f"{sid}:{it['key']}"] = it
    now = dt.date.today()
    n_new = 0
    for iid, it in got.items():
        it.update(id=iid, source=sid, org=it['org'] or org, agency=it['org'] or org if sid in ('alio', 'ntis', 'g2b') else org, board=board)
        with LOCK:
            old = db['items'].get(iid)
        if old:
            for k in ('pool', 'detailed', 'first_seen', 'url2') + (() if sid == 'g2b' else ('summary', 'files')) + (() if deep else ('docs_read', 'end_note', 'end_from')):
                if k in old:
                    it[k] = old[k]
            it['posted'] = it['posted'] or old.get('posted')
            if not it['end'] and old.get('end') and not deep:
                it['end'], it['end_guess'] = old['end'], old.get('end_guess', False)
            if it['title'].endswith('..'):
                it['title'] = old['title']
        else:
            it['first_seen'] = now.isoformat()
            n_new += 1
        it['type'] = kind_of(it, src_ip)
        recent = not it['posted'] or it['posted'] >= (now - dt.timedelta(days=60)).isoformat()
        live = not it['closed'] and (not it['end'] or it['end'] >= now.isoformat())
        # 나라장터는 API가 필요한 값을 다 주고, RIPC 게시판·변리사회는 상세 주소가 따로 없다
        no_detail = sid in ('g2b', 'ippro', 'kpaa', 'ibs', 'ripc') or sid.startswith('ripcBD')
        want = it['type'] in DIRECT and (recent or iid in FORCE) or it['type'] == 'client' and recent and live
        if want and not no_detail and (deep or not it.get('detailed')):
            try:
                detail(w, it)
                it['type'] = kind_of(it, src_ip)
            except Exception as e:                      # 상세를 못 읽어도 목록 정보는 남긴다
                it['detail_error'] = type(e).__name__
        elif not it['end']:
            e = find_end(it['title'], it['posted'])
            if e:
                it['end'], it['end_guess'] = e, True
        always = iid in FORCE or re.search('상시|수시', it['title'])
        if want and it['type'] in DIRECT and not (no_detail and sid != 'g2b' or it['end'] or it['closed'] or it.get('docs_read') or always):
            read_docs(w, it)
        with LOCK:
            db['items'][iid] = it
    if not got:
        raise ValueError('읽은 공고가 0건 (사이트 구조가 바뀌었을 수 있음)')
    return len(got), n_new


def catch_up(db):
    """게시판 첫 쪽에서 밀려난 공고 중 아직 마감일을 모르는 것도 첨부 공고문을 읽는다."""
    since = (dt.date.today() - dt.timedelta(days=45)).isoformat()
    todo = [x for x in db['items'].values() if x['type'] in DIRECT and not x['end'] and not x['closed'] and not x.get('docs_read')
            and x.get('files') and (x['posted'] or '') >= since and x['id'] not in FORCE and not re.search('상시|수시', x['title'])]

    def one(x):
        try:
            read_docs(Web(), x)
        except Exception as e:
            x['detail_error'] = type(e).__name__
    with cf.ThreadPoolExecutor(4) as p:
        list(p.map(one, todo[:20]))


def collect(deep=False, only=None):
    with LOCK:
        if STATUS['running']:
            return False
        STATUS.update(running=True, done=0, log=[], total=len(SOURCES if not only else only))
    try:
        db = load(DB, {'items': {}, 'sources': {}})
        todo = [s for s in SOURCES if not only or s[0] in only]
        # 같은 기관은 차례로, 다른 기관끼리는 동시에
        groups = {}
        for s in todo:
            groups.setdefault(s[1], []).append(s)

        def work(group):
            for s in group:
                stamp = dt.datetime.now().isoformat(timespec='seconds')
                try:
                    n, new = run_source(s, db, deep)
                    r = dict(ok=True, count=n, new=new, at=stamp, msg='')
                except Exception as e:
                    r = dict(ok=False, count=0, new=0, at=stamp, msg=(str(e) or type(e).__name__)[:120])
                    if isinstance(e, LookupError) and s[0] == 'g2b':
                        r['skipped'] = True
                with LOCK:
                    db['sources'][s[0]] = r
                    STATUS['done'] += 1
                    STATUS['log'].append(f"{s[1]} {s[2]}: " + (f"{r['count']}건" if r['ok'] else r['msg']))
                    print(STATUS['log'][-1], flush=True)
        with cf.ThreadPoolExecutor(8) as p:
            list(p.map(work, groups.values()))
        for x in db['items'].values():                  # 분류 기준이 바뀌기 전에 모은 공고
            if x['type'] == 'other' and classify(x['title'], False, x['board']) == 'org':
                x['type'] = 'org'
        catch_up(db)
        db['collected_at'] = dt.datetime.now().isoformat(timespec='seconds')
        old = (dt.date.today() - dt.timedelta(days=800)).isoformat()
        db['items'] = {k: v for k, v in db['items'].items() if not v['posted'] or v['posted'] >= old or k in FORCE}
        save(DB, db)
        return True
    finally:
        STATUS['running'] = False


if __name__ == '__main__':
    a = sys.argv[1:]
    collect(deep='--deep' in a, only=[x for x in a if not x.startswith('--')] or None)
