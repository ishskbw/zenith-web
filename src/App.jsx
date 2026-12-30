import { useState, useRef, useEffect } from "react";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./site.css";
import INSIGHTS_EN from "./insights-en";
import textTables from "./textTables";
import INSIGHT_SUMMARIES from "./data/insight-summaries.json";
import libraryLarge from "./photos/library.jpg";
import librarySmall from "./photos/library-sm.jpg";
import readingLarge from "./photos/reading.jpg";
import readingSmall from "./photos/reading-sm.jpg";
import shelvesPhoto from "./photos/shelves.jpg";
import booksPhoto from "./photos/books.jpg";
import booksWide from "./photos/books-wide.jpg";
import photo1 from "./photos/kong-byungwook.jpg";
import photo1s from "./photos/kong-byungwook-sm.jpg";
import photo2 from "./photos/ahn-hyoyoung.jpg";
import photo2s from "./photos/ahn-hyoyoung-sm.jpg";
import photo3 from "./photos/shin-jungdong.jpg";
import photo3s from "./photos/shin-jungdong-sm.jpg";
import photo4 from "./photos/kim-dokyung.jpg";
import photo4s from "./photos/kim-dokyung-sm.jpg";
import photo5 from "./photos/seong-gayoung.jpg";
import photo5s from "./photos/seong-gayoung-sm.jpg";
import photo6 from "./photos/kim-hyeri.jpg";
import photo6s from "./photos/kim-hyeri-sm.jpg";
import photo7 from "./photos/lee-wonhui.jpg";
import photo7s from "./photos/lee-wonhui-sm.jpg";
import photo8 from "./photos/jeong-yeeun.jpg";
import photo8s from "./photos/jeong-yeeun-sm.jpg";
import photo9 from "./photos/lee-munseop.jpg";
import photo9s from "./photos/lee-munseop-sm.jpg";
import photo10 from "./photos/lee-jiyeon.jpg";
import photo10s from "./photos/lee-jiyeon-sm.jpg";
import photo11 from "./photos/kim-sungwon.jpg";
import photo11s from "./photos/kim-sungwon-sm.jpg";
import photo12 from "./photos/jeon-kwangchul.jpg";
import photo12s from "./photos/jeon-kwangchul-sm.jpg";
import teamData from "./data/team.json"; // api/insights.js 도 이 내용을 검색엔진에 보낸다
import SERVICES from "./data/services.json"; // 업무 분야 페이지의 내용 (위와 같음)
import USER_PROFILES from "./userProfiles.json"; // api/grants.py 도 이 명단으로 접근을 허용한다

// 구성원 사진: 원본(상세 창)과 작은 크기(목록)
const PHOTOS = {
  "공병욱": photo1,
  "안효영": photo2,
  "신정동": photo3,
  "김도경": photo4,
  "성가영": photo5,
  "김혜리": photo6,
  "이원휘": photo7,
  "정예은": photo8,
  "이문섭": photo9,
  "이지연": photo10,
  "김성원": photo11,
  "전광출": photo12,
};
const PHOTOS_SM = {
  "공병욱": photo1s,
  "안효영": photo2s,
  "신정동": photo3s,
  "김도경": photo4s,
  "성가영": photo5s,
  "김혜리": photo6s,
  "이원휘": photo7s,
  "정예은": photo8s,
  "이문섭": photo9s,
  "이지연": photo10s,
  "김성원": photo11s,
  "전광출": photo12s,
};
// 실제 서비스에서는 서버 API를 통해 인증해야 합니다
// User profile metadata (no passwords). Passwords are managed by Firebase Auth.
// Key is the email used to sign in. After successful Firebase Auth, we look up
// the user's display name and role here. To add a new user:
//   1. Firebase Console → Authentication → Users → Add user (email/password)
//   2. Add a matching entry to src/userProfiles.json with { name, role }
const SERVICES_LEAD = {
  ko: "특허, 상표, 디자인의 출원부터 분쟁과 기술이전까지 맡습니다.",
  en: "From filing patents, trademarks and designs to disputes and technology transfer.",
  ja: "特許、商標、デザインの出願から紛争、技術移転まで対応します。",
  zh: "从专利、商标、设计申请到纠纷处理与技术转让。",
};
// 지도 검색에 쓰는 주소 (건물 이름과 호수는 뺀다)
// 기술거래 플랫폼 Zenith Value (별도 사이트)
const VALUE_URL = "https://www.z-ipvalue.com";
const VALUE_TEXT = {
  ko: { nav: "기술거래", title: "사업화할 특허를 찾고 계신가요?", lead: "제니스가 선별한 기술사업화 유망 특허를 Zenith\u00a0Value에서 소개합니다.", desc: "특허 매입이나 라이선스를 검토하는 기업이라면 확인해 보세요. 관심 있는 기술이 있으면 조건 협의부터 이전 계약까지 제니스 변리사가 돕습니다.", go: "Zenith\u00a0Value 바로가기", newTab: "새 창에서 열림" },
  en: { nav: "IP Marketplace", title: "Looking for patents to bring to market?", lead: "Zenith\u00a0Value presents patents our attorneys have selected for their commercial potential.", desc: "If your company is considering buying or licensing a patent, start here. When a technology interests you, our attorneys can help from negotiating terms to the transfer agreement.", go: "Visit Zenith\u00a0Value", newTab: "opens in a new tab" },
  ja: { nav: "技術取引", title: "事業化できる特許をお探しですか", lead: "当事務所が選んだ事業化の有望な特許を、Zenith\u00a0Valueでご紹介しています。", desc: "特許の買い取りやライセンスを検討中の企業の方は、ぜひご覧ください。関心のある技術があれば、条件の協議から移転契約まで弁理士がお手伝いします。", go: "Zenith\u00a0Valueを見る", newTab: "新しいタブで開きます" },
  zh: { nav: "技术交易", title: "正在寻找可产业化的专利？", lead: "Zenith\u00a0Value 介绍由本所筛选的、具有产业化前景的专利。", desc: "如果贵公司正在考虑购买专利或获得许可，欢迎查看。遇到感兴趣的技术时，从条件协商到转让合同，本所专利代理人均可提供协助。", go: "访问 Zenith\u00a0Value", newTab: "在新标签页中打开" },
};

const MAP_ADDRESS = "서울특별시 관악구 남부순환로 1922";

const i18n = {
  ko: {
    siteTitle: "제니스특허법률사무소",
    seoTitle: "제니스특허법률사무소 | Zenith Patent & Law Firm",
    seoDesc: "바이오·전자·기계 전 분야의 지식재산 전문가 그룹. 특허·상표·디자인 출원·심판·소송·기술거래까지 원스톱 IP 서비스. 코스닥 기술특례상장·NET 인증 심사위원 보유. Since 2003.",
    since: "Since 2003",
    tabs: { about: "회사 소개", services: "업무 분야", team: "구성원", newsletter: "인사이트", location: "오시는 길", board: "사내게시판" },
    login: "로그인",
    logout: "로그아웃",
    loginTitle: "로그인",
    loginDesc: "이메일과 비밀번호를 입력하세요",
    idLabel: "이메일", pwLabel: "비밀번호",
    idPh: "you@ipzenith.com", pwPh: "비밀번호 입력",
    loginBtn: "로그인", testAccount: "",
    loginError: "이메일 또는 비밀번호가 올바르지 않습니다.",
    forgotPw: "비밀번호 찾기",
    resetPwTitle: "비밀번호 재설정",
    resetPwDesc: "가입하신 이메일로 비밀번호 재설정 링크를 보내드립니다.",
    resetPwBtn: "재설정 링크 보내기",
    resetPwSent: "재설정 링크를 이메일로 전송했습니다. 메일함을 확인해 주세요.",
    resetPwError: "해당 이메일로 등록된 계정이 없습니다.",
    changePw: "비밀번호 변경",
    changePwDesc: "보안을 위해 현재 비밀번호를 한 번 더 입력해 주세요.",
    currentPw: "현재 비밀번호",
    newPw: "새 비밀번호",
    newPwConfirm: "새 비밀번호 확인",
    changePwBtn: "변경하기",
    changePwSuccess: "비밀번호가 변경되었습니다.",
    changePwWrong: "현재 비밀번호가 일치하지 않습니다.",
    changePwMismatch: "새 비밀번호가 일치하지 않습니다.",
    changePwWeak: "비밀번호는 6자 이상이어야 합니다.",
    uploadText: "파일을 드래그하거나 클릭하여 업로드",
    uploadSub: "PDF, DOCX, PPTX, XLSX, 이미지 지원",
    uploadAs: "님으로 업로드",
    locked: "인사이트 업로드는 운영진만 가능합니다",
    uploaded: "개 파일이 업로드되었습니다",
    recentNl: "최근 인사이트",
    backBtn: "← 목록으로",
    heroTitle: "Zenith",
    heroSub: "Zenith represents the highest point in the sky — the peak of light, vision, and aspiration.",
    introTitle: "제니스특허법률사무소",
    introP1: "는 제약, 바이오, 전자, 기계, 건설, 상표, 디자인 분야의 변리사들로 구성된 국내 최상위 수준의 전문성을 갖춘 IP 법률 그룹입니다.",
    introP2: "2003년 설립 이래, 국내 지식재산 업무는 물론 국외 다양한 IP 업무를 수행하며 고객과 함께 꾸준히 성장해 왔습니다.",
    strengthsTitle: "Our Strengths",
    areasTitle: "Areas of Practice",
    contactTitle: "Contact",
    contactAddr: "서울특별시 관악구 남부순환로 1922, 청동빌딩 301호",
    teamDesc: "제니스의 전문 인력을 소개합니다.",
    strengths: [
      "20년 이상 경력의 신뢰받는 IP 전문성",
      "특허·상표·디자인 심사, 심판, 소송 분야의 검증된 실적",
      "창업 초기부터 코스닥 상장까지 다수의 지원 경험 보유",
      "40개국 이상 해외 파트너와의 글로벌 네트워크",
      "기술특례상장, 보건신기술(NET) 인증, 창업사업 등 각종 평가위원 변리사 보유",
      "변리사 전원 영어를 통한 글로벌 의사소통 가능",
    ],
    areas: [
      { num: "01", title: "IP Filing & Management", titleLocal: "지식재산권 국내외 출원, 등록 및 연차관리", items: ["특허, 실용신안, 상표, 디자인 국내외 출원", "등록 및 연차 관리"] },
      { num: "02", title: "IP Research & Consulting", titleLocal: "선행기술조사, IP 분석, 정부 사업 및 과제 진행", items: ["출원 전 선행기술 조사 및 정보 검색", "FTO 분석 / 권리 유효성 분석", "특허맵(Patent Map) 작성", "IP-R&D 컨설팅 / 다양한 IP 전략 컨설팅"] },
      { num: "03", title: "IP Disputes & Litigation", titleLocal: "지식재산권 분쟁, 소송 및 계약 업무", items: ["무효 및 권리범위 확인 심판", "특허법원 소제기 및 대법원 상고", "경고장, 각종 답변서, 계약서 검토 및 작성"] },
      { num: "04", title: "Technology Commercialization", titleLocal: "기술사업화 관련 업무", items: ["보유 기술에 대한 기술수요자 발굴", "고객 기업이 필요로 하는 수요 기술 발굴", "기술이전 중개 / 기술이전 계약서 검토 및 작성"] },
    ],
  },
  en: {
    siteTitle: "Zenith Patent & Law Firm",
    seoTitle: "Zenith Patent & Law Firm | Korean IP Experts",
    seoDesc: "Korea's leading IP firm specializing in patents, trademarks, and designs across pharma, biotech, electronics, and engineering. End-to-end IP services from prosecution to litigation and technology transactions. Since 2003.",
    since: "Since 2003",
    tabs: { about: "About", services: "Services", team: "Our Team", newsletter: "Insights", location: "Location", board: "Board" },
    login: "Login",
    logout: "Logout",
    loginTitle: "Login",
    loginDesc: "Enter your email and password",
    idLabel: "Email", pwLabel: "Password",
    idPh: "you@ipzenith.com", pwPh: "Enter password",
    loginBtn: "Sign In", testAccount: "",
    loginError: "Invalid ID or password.",
    forgotPw: "Forgot password?",
    resetPwTitle: "Reset Password",
    resetPwDesc: "We'll send a password reset link to your registered email.",
    resetPwBtn: "Send Reset Link",
    resetPwSent: "Reset link sent. Please check your inbox.",
    resetPwError: "No account found with this email.",
    changePw: "Change Password",
    changePwDesc: "For security, please re-enter your current password.",
    currentPw: "Current password",
    newPw: "New password",
    newPwConfirm: "Confirm new password",
    changePwBtn: "Change",
    changePwSuccess: "Password changed successfully.",
    changePwWrong: "Current password is incorrect.",
    changePwMismatch: "New passwords do not match.",
    changePwWeak: "Password must be at least 6 characters.",
    uploadText: "Drag & drop or click to upload",
    uploadSub: "PDF, DOCX, PPTX, XLSX, Images supported",
    uploadAs: " uploading",
    locked: "Only admins can publish insights",
    uploaded: " file(s) uploaded",
    recentNl: "Recent Insights",
    backBtn: "← Back",
    heroTitle: "Zenith",
    heroSub: "Zenith represents the highest point in the sky — the peak of light, vision, and aspiration.",
    introTitle: "Zenith Patent & Law Firm",
    introP1: " is an elite IP legal group composed of patent attorneys specializing in pharmaceuticals & biotechnology, electronics, mechanical & civil engineering, and trademarks & design, delivering the highest level of expertise in Korea.",
    introP2: "Since our founding in 2003, we have steadily grown together with our clients, handling not only domestic IP matters but also a wide range of international IP work.",
    strengthsTitle: "Our Strengths",
    areasTitle: "Areas of Practice",
    contactTitle: "Contact",
    contactAddr: "Suite 301, Cheongdong Building, 1922 Nambusunhwan-ro, Gwanak-gu, Seoul, South Korea",
    teamDesc: "Meet the professionals of Zenith.",
    strengths: [
      "Trusted IP expertise backed by over 20 years of experience",
      "Proven track record in patent, trademark, and design prosecution, trials, and litigation",
      "Extensive experience supporting companies from early-stage startups to KOSDAQ listing",
      "Global network with partner firms in over 40 countries",
      "Patent attorneys serving as evaluators for technology-based listings, NET certification, and startup programs",
      "All patent attorneys capable of global communication in English",
    ],
    areas: [
      { num: "01", title: "IP Filing & Management", titleLocal: "IP Filing, Registration & Annuity Management", items: ["Domestic and international filing of patents, utility models, trademarks, and designs", "Registration and annuity management"] },
      { num: "02", title: "IP Research & Consulting", titleLocal: "Prior Art Search, IP Analysis & Government Projects", items: ["Prior art search and information retrieval", "FTO analysis / validity analysis", "Patent Map preparation", "IP-R&D consulting / strategic IP consulting"] },
      { num: "03", title: "IP Disputes & Litigation", titleLocal: "IP Disputes, Litigation & Contracts", items: ["Invalidation and scope confirmation trials", "Patent court filings and Supreme Court appeals", "Warning letters, response briefs, and contract review"] },
      { num: "04", title: "Technology Commercialization", titleLocal: "Technology Commercialization", items: ["Identifying technology demanders for owned technologies", "Sourcing technologies needed by client companies", "Technology transfer brokerage and contract preparation"] },
    ],
  },
  ja: {
    siteTitle: "Zenith Patent & Law Firm",
    seoTitle: "Zenithパテント・ローファーム | 韓国の特許・知財専門事務所",
    seoDesc: "製薬・バイオ・電子・機械分野の知的財産専門家グループ。特許・商標・デザイン出願から審判・訴訟・技術取引までワンストップ対応。2003年設立。",
    since: "2003年設立",
    tabs: { about: "事務所紹介", services: "業務分野", team: "メンバー", newsletter: "インサイト", location: "アクセス", board: "掲示板" },
    login: "ログイン",
    logout: "ログアウト",
    loginTitle: "ログイン",
    loginDesc: "メールとパスワードを入力してください",
    idLabel: "メール", pwLabel: "パスワード",
    idPh: "you@ipzenith.com", pwPh: "パスワード入力",
    loginBtn: "ログイン", testAccount: "",
    loginError: "IDまたはパスワードが正しくありません。",
    forgotPw: "パスワードをお忘れですか？",
    resetPwTitle: "パスワードリセット",
    resetPwDesc: "登録されたメールアドレスにリセットリンクを送信します。",
    resetPwBtn: "リセットリンクを送信",
    resetPwSent: "リセットリンクを送信しました。メールをご確認ください。",
    resetPwError: "該当メールのアカウントが見つかりません。",
    changePw: "パスワード変更",
    changePwDesc: "セキュリティのため現在のパスワードを再入力してください。",
    currentPw: "現在のパスワード",
    newPw: "新しいパスワード",
    newPwConfirm: "新しいパスワード（確認）",
    changePwBtn: "変更",
    changePwSuccess: "パスワードを変更しました。",
    changePwWrong: "現在のパスワードが一致しません。",
    changePwMismatch: "新しいパスワードが一致しません。",
    changePwWeak: "パスワードは6文字以上必要です。",
    uploadText: "ファイルをドラッグまたはクリックしてアップロード",
    uploadSub: "PDF, DOCX, PPTX, XLSX, 画像対応",
    uploadAs: "としてアップロード",
    locked: "インサイトの公開は管理者のみ可能です",
    uploaded: "件のファイルがアップロードされました",
    recentNl: "最新インサイト",
    backBtn: "← 一覧へ",
    heroTitle: "Zenith",
    heroSub: "Zenithは空の最も高い点 — 光とビジョン、志の頂点を意味します。",
    introTitle: "Zenith特許法律事務所",
    introP1: "は、製薬・バイオ、電子、機械・建設、商標・デザイン分野の弁理士で構成された、韓国最高水準の専門性を持つIP法律グループです。",
    introP2: "2003年の設立以来、国内の知的財産業務はもちろん、海外の多様なIP業務を遂行し、お客様とともに着実に成長してまいりました。",
    strengthsTitle: "強み",
    areasTitle: "業務分野",
    contactTitle: "お問い合わせ",
    contactAddr: "ソウル特別市冠岳区南部循環路1922、青銅ビル301号",
    teamDesc: "Zenithの専門チームをご紹介します。",
    strengths: [
      "20年以上の経験に裏打ちされた信頼のIP専門性",
      "特許・商標・デザインの審査、審判、訴訟における実証済みの実績",
      "創業初期からKOSDAQ上場まで多数の支援経験を保有",
      "40カ国以上の海外パートナーとのグローバルネットワーク",
      "技術特例上場、保健新技術(NET)認証、創業事業等の評価委員弁理士を保有",
      "弁理士全員が英語によるグローバルコミュニケーションが可能",
    ],
    areas: [
      { num: "01", title: "IP Filing & Management", titleLocal: "知的財産権の国内外出願・登録・年次管理", items: ["特許、実用新案、商標、デザインの国内外出願", "登録および年次管理"] },
      { num: "02", title: "IP Research & Consulting", titleLocal: "先行技術調査、IP分析、政府事業の推進", items: ["出願前の先行技術調査・情報検索", "FTO分析 / 権利有効性分析", "特許マップ(Patent Map)作成", "IP-R&Dコンサルティング / IP戦略コンサルティング"] },
      { num: "03", title: "IP Disputes & Litigation", titleLocal: "知的財産権紛争、訴訟および契約業務", items: ["無効および権利範囲確認審判", "特許法院への提訴・大法院上告", "警告状、各種答弁書、契約書の検討・作成"] },
      { num: "04", title: "Technology Commercialization", titleLocal: "技術事業化関連業務", items: ["保有技術の技術需要者の発掘", "顧客企業が必要とする需要技術の発掘", "技術移転仲介 / 技術移転契約書の検討・作成"] },
    ],
  },
  zh: {
    siteTitle: "Zenith Patent & Law Firm",
    seoTitle: "Zenith专利法律事务所 | 韩国知识产权专业机构",
    seoDesc: "制药·生物·电子·机械领域知识产权专家团队。从专利·商标·设计申请到审判·诉讼·技术交易提供一站式服务。创立于2003年。",
    since: "创立于2003年",
    tabs: { about: "公司介绍", services: "业务领域", team: "团队成员", newsletter: "洞察", location: "交通指南", board: "内部公告" },
    login: "登录",
    logout: "退出",
    loginTitle: "登录",
    loginDesc: "请输入邮箱和密码",
    idLabel: "邮箱", pwLabel: "密码",
    idPh: "you@ipzenith.com", pwPh: "输入密码",
    loginBtn: "登录", testAccount: "",
    loginError: "账号或密码不正确。",
    forgotPw: "忘记密码？",
    resetPwTitle: "重置密码",
    resetPwDesc: "我们将向您注册的邮箱发送密码重置链接。",
    resetPwBtn: "发送重置链接",
    resetPwSent: "重置链接已发送，请查收邮件。",
    resetPwError: "未找到此邮箱对应的账号。",
    changePw: "修改密码",
    changePwDesc: "为了安全起见，请再次输入当前密码。",
    currentPw: "当前密码",
    newPw: "新密码",
    newPwConfirm: "确认新密码",
    changePwBtn: "修改",
    changePwSuccess: "密码已成功修改。",
    changePwWrong: "当前密码不正确。",
    changePwMismatch: "两次输入的新密码不一致。",
    changePwWeak: "密码至少需要6位字符。",
    uploadText: "拖拽或点击上传文件",
    uploadSub: "支持PDF、DOCX、PPTX、XLSX、图片",
    uploadAs: " 上传中",
    locked: "仅管理员可发布洞察",
    uploaded: " 个文件已上传",
    recentNl: "最新洞察",
    backBtn: "← 返回",
    heroTitle: "Zenith",
    heroSub: "Zenith代表天空的最高点——光明、远见与志向的巅峰。",
    introTitle: "Zenith专利法律事务所",
    introP1: "是由制药·生物、电子、机械·建设、商标·设计领域的专利代理人组成的，具备韩国最高水准专业能力的IP法律集团。",
    introP2: "自2003年创立以来，我们不仅从事国内知识产权业务，还开展多样化的海外IP业务，与客户共同稳步成长。",
    strengthsTitle: "Our Strengths",
    areasTitle: "Areas of Practice",
    contactTitle: "联系我们",
    contactAddr: "首尔特别市冠岳区南部循环路1922号，青铜大厦301室",
    teamDesc: "介绍Zenith的专业团队。",
    strengths: [
      "20年以上经验的值得信赖的IP专业能力",
      "在专利·商标·设计审查、审判、诉讼领域的验证实绩",
      "从创业初期到KOSDAQ上市，拥有丰富的支持经验",
      "与40多个国家海外合作伙伴建立的全球网络",
      "拥有担任技术特例上市、保健新技术(NET)认证、创业项目等评委的专利代理人",
      "全体专利代理人均可通过英语进行全球沟通",
    ],
    areas: [
      { num: "01", title: "IP Filing & Management", titleLocal: "知识产权国内外申请、注册及年度管理", items: ["专利、实用新型、商标、设计国内外申请", "注册及年度管理"] },
      { num: "02", title: "IP Research & Consulting", titleLocal: "现有技术检索、IP分析、政府项目推进", items: ["申请前现有技术调查及信息检索", "FTO分析 / 权利有效性分析", "专利地图(Patent Map)编制", "IP-R&D咨询 / 多样化IP战略咨询"] },
      { num: "03", title: "IP Disputes & Litigation", titleLocal: "知识产权纠纷、诉讼及合同业务", items: ["无效及权利范围确认审判", "专利法院起诉及大法院上诉", "警告函、各类答辩书、合同审查及起草"] },
      { num: "04", title: "Technology Commercialization", titleLocal: "技术商业化相关业务", items: ["为持有技术寻找技术需求方", "发掘客户企业所需的需求技术", "技术转让中介 / 技术转让合同审查及起草"] },
    ],
  },
};


const NAMETAGS = {
  "공병욱": { email: "bwkong@ipzenith.com", phone: "02-888-3066(301)" },
  "안효영": { email: "hyahn@ipzenith.com", phone: "02-888-3066(302)" },
  "김도경": { email: "dkkim@ipzenith.com", phone: "02-888-3066(321)" },
  "성가영": { email: "gyseong@ipzenith.com", phone: "02-888-3066(304)" },
};

const MEMBER_EMAILS = {
  "공병욱": "bwkong@ipzenith.com",
  "안효영": "hyahn@ipzenith.com",
  "김도경": "dkkim@ipzenith.com",
  "성가영": "gyseong@ipzenith.com",
  "신정동": "zenith@ipzenith.com",
  "김혜리": "hrkim@ipzenith.com",
  "이원휘": "whlee@ipzenith.com",
  "정예은": "yejeong@ipzenith.com",
  "이문섭": "mslee@ipnlaw.com",
  "이지연": "jylee@ipnlaw.com",
  "김성원": "swkim@ipnlaw.com",
  "전광출": "kcj@ipnlaw.com",
};
// Post numbers for insights written before numbering was introduced (ordered by creation date)
const LEGACY_INSIGHT_NO = {
  "NBDOPuFQ5WTaVvDUhVU2": 1,
  "1A2YmjOeFmWYp8EV00FJ": 2,
  "XVmVUPaIyuo8YTEAabmC": 3,
  "UHlfUiXjbeXMj2Rk7s4c": 4,
  "BkOBnPthafHOlhhqsRzE": 5,
  "ml7HThFRvdnT78ZGnPVq": 6,
};
// Posts already counted on this device (see incrementViews). Falls back to memory when storage is blocked.
let seenInMemory = [];
const seenInsights = () => { try { return JSON.parse(localStorage.getItem("zenith_seen_insights")) || seenInMemory; } catch(e) { return seenInMemory; } };
const rememberInsight = (id, seen) => {
  seenInMemory = seenInsights().filter((x) => x !== id).concat(seen ? id : []);
  try { localStorage.setItem("zenith_seen_insights", JSON.stringify(seenInMemory)); } catch(e){}
};
const insightNo = (x) => (x && (x.no || LEGACY_INSIGHT_NO[x.id])) || null;
// 구성원 소개 주소: /team/byung-wook-kong (api/insights.js의 memberPath와 같아야 한다)
const memberPath = (m) => `/team/${m.nameEn.toLowerCase().replace(/[^a-z]+/g, "-")}`;
const memberFromPath = (p) => {
  const clean = (p || "").replace(/\/$/, "");
  return teamData.flatMap(g => g.members.map(m => ({ ...m, team: g.groupKo }))).find(m => memberPath(m) === clean) || null;
};
// api/insights.js가 이 주소에 맞춰 써 보낸 제목과 설명. 검색 결과에 쓰이므로 한국어 화면에서는 그대로 둔다.
const SERVED = (() => {
  const canonical = document.querySelector('link[rel="canonical"]');
  const desc = document.querySelector('meta[name="description"]');
  return canonical && desc ? { path: window.location.pathname, title: document.title, desc: desc.content } : null;
})();
const insightSlug = (x) => String(insightNo(x) || x.id);
const matchInsight = (list, pid) => list.find(x => insightSlug(x) === pid || x.id === pid);

// Sources and licences of every background photo are listed in src/photos/CREDITS.md
const Scenery = ({ large, small }) => (
  <picture className="z-scenery">
    <source media="(max-width: 900px)" srcSet={small} />
    <img src={large} alt="" />
  </picture>
);

// 첫 화면 문구: 네 문구를 차례로 보여 준다. 영문은 모든 언어에서 같고 아래 한 줄만 언어별로 바뀐다.
const HERO_LINES = [
  {
    head: ["Beyond Protection,", "Toward Greater Value."],
    ko: "권리의 보호를 넘어, 더 큰 가치를 향합니다.",
    en: "We secure your rights, then help you make more of them.",
    ja: "権利の保護を超えて、より大きな価値へ。",
    zh: "超越权利保护，迈向更大价值。",
  },
  {
    head: ["Deep in Technology.", "Strategic in IP."],
    ko: "기술을 깊이 이해하고, 지식재산을 전략적으로 설계합니다.",
    en: "We understand the technology before we plan its protection.",
    ja: "技術を深く理解し、知的財産を戦略的に設計します。",
    zh: "深入理解技术，战略布局知识产权。",
  },
  {
    head: ["Your Innovation.", "Our Expertise."],
    ko: "당신의 혁신에 제니스의 전문성을 더합니다.",
    en: "You bring the idea. We bring the experience to protect it.",
    ja: "お客様の革新に、ゼニスの専門性を。",
    zh: "以我们的专业，成就您的创新。",
  },
  {
    head: ["Elevating Innovation.", "Maximizing Value."],
    ko: "혁신의 가치를 한 단계 더 높입니다.",
    en: "We help your innovation reach its full value.",
    ja: "イノベーションの価値を、さらに高みへ。",
    zh: "让创新的价值更上一层楼。",
  },
];
const HERO_INTERVAL = 7000;

function HeroLines({ lang }) {
  const [shown, setShown] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => { setStill(mq.matches); if (mq.matches) setShown(0); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  useEffect(() => {
    if (paused || still) return;
    const id = setInterval(() => { if (!document.hidden) setShown((n) => (n + 1) % HERO_LINES.length); }, HERO_INTERVAL);
    return () => clearInterval(id);
  }, [paused, still]);
  const label = paused
    ? { ko: "문구 전환 다시 시작", en: "Resume changing text", ja: "文言の切り替えを再開", zh: "继续切换文案" }[lang]
    : { ko: "문구 전환 멈추기", en: "Pause changing text", ja: "文言の切り替えを停止", zh: "暂停切换文案" }[lang];
  return (
    <>
      <p className="z-hero-eyebrow" lang="en"><span>ZENITH PATENT &amp; LAW FIRM</span><i /><span>EST. 2003</span></p>
      <div className="z-hero-lines">
        {HERO_LINES.map((line, n) => {
          const Head = n === 0 ? "h1" : "p";
          return (
            <div key={n} className={n === shown ? "on" : ""} aria-hidden={n !== shown}>
              <Head className="z-hero-head" lang="en">{line.head[0]}<br />{line.head[1]}</Head>
              {/* 좁은 화면에서는 쉼표 자리에서 줄이 바뀐다 */}
              <p className="z-hero-sub">{line[lang].replace(/([,、，]) ?/g, "$1\n").split("\n").map((part) => <span key={part}>{part}{lang === "ko" || lang === "en" ? " " : ""}</span>)}</p>
            </div>
          );
        })}
      </div>
      {!still && (
        <button type="button" className="z-hero-pause" onClick={() => setPaused(!paused)} aria-label={label} title={label}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">{paused ? <path d="M2 0l10 6-10 6z" /> : <path d="M1 0h3v12H1zM8 0h3v12H8z" />}</svg>
        </button>
      )}
    </>
  );
}

// 구성원 소개의 "인사이트": 5개씩 보여 주고 아래 번호로 목록만 넘긴다.
// 모든 장을 같은 자리에 겹쳐 두므로 넘겨도 높이가 그대로이고, 검색엔진은 전체 링크를 읽을 수 있다.
const MEMBER_POSTS_PER_PAGE = 5;
function MemberPosts({ posts, lang }) {
  const [page, setPage] = useState(0);
  const pages = [];
  for (let i = 0; i < posts.length; i += MEMBER_POSTS_PER_PAGE) pages.push(posts.slice(i, i + MEMBER_POSTS_PER_PAGE));
  const label = { ko: (n) => `인사이트 목록 ${n}쪽`, en: (n) => `Insights, page ${n}`, ja: (n) => `インサイト ${n}ページ`, zh: (n) => `洞察 第${n}页` }[lang];
  return (
    <>
      <div className="z-profile-posts">
        {pages.map((list, n) => (
          <ul key={n} className={n === page ? "on" : ""}>
            {list.map((f) => <li key={f.id}><a href={`/insights/${encodeURIComponent(f.slug)}`}>{f.title}</a></li>)}
          </ul>
        ))}
      </div>
      {pages.length > 1 && (
        <div className="z-profile-pager">
          {pages.map((_, n) => <button key={n} type="button" aria-label={label(n + 1)} aria-current={n === page ? "page" : undefined} onClick={() => setPage(n)}>{n + 1}</button>)}
        </div>
      )}
    </>
  );
}

export default function ZenithHub() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Ensure mobile viewport meta tag is set
  useEffect(() => {
    let m = document.querySelector('meta[name="viewport"]');
    if (!m) { m = document.createElement("meta"); m.name = "viewport"; document.head.appendChild(m); }
    m.content = "width=device-width, initial-scale=1, viewport-fit=cover";
  }, []);
  // SEO: update document title and meta tags based on language
  // Firebase dynamic loader (preview-safe)
  const [fbReady, setFbReady] = useState(false);
  const fbRef = useRef({ db: null, auth: null });
  useEffect(() => {
    let unsubscribeAuth = null;
    (async () => {
      try {
        const fbApp = await import("firebase/app");
        const fs = await import("firebase/firestore");
        const fa = await import("firebase/auth");
        const cfg = { apiKey:"AIzaSyDRP0yiJKsIvGCZdt_-EopgaesGJ7aIKAI", authDomain:"zenith-web-e048f.firebaseapp.com", projectId:"zenith-web-e048f", storageBucket:"zenith-web-e048f.firebasestorage.app", messagingSenderId:"602810714152", appId:"1:602810714152:web:5f11b6a4248c21086ecd1d" };
        const app = fbApp.initializeApp(cfg);
        const auth = fa.getAuth(app);
        fbRef.current = { db: fs.getFirestore(app), auth, ...fs, ...fa };
        setFbReady(true);
        // Restore session from Firebase Auth (persists across reloads)
        unsubscribeAuth = fa.onAuthStateChanged(auth, (user) => {
          if (user) {
            const profile = USER_PROFILES[user.email] || { name: user.email, role: "user" };
            setAccount({ uid: user.uid, email: user.email, ...profile });
          } else {
            setAccount(null);
          }
        });
      } catch(e) { console.warn("FB preview mode", e); }
    })();
    return () => { if (unsubscribeAuth) unsubscribeAuth(); };
  }, []);

  const [lang, setLang] = useState(() => {
    try {
      // A shared link can carry the language: /insights/12?lang=en
      const fromUrl = new URLSearchParams(window.location.search).get("lang");
      if (["ko", "en", "ja", "zh"].includes(fromUrl)) { sessionStorage.setItem("zenith_lang", fromUrl); return fromUrl; }
      return sessionStorage.getItem("zenith_lang") || "ko";
    } catch(e) { return "ko"; }
  });
  const changeLang = (l) => { setLang(l); try { sessionStorage.setItem("zenith_lang", l); } catch(e){} };
  // Map tabs to URL paths for SEO (each tab gets its own URL)
  // Note: internal tab key stays "newsletter" for Firebase/state compatibility; only URL changes to /insights
  const tabToPath = (t) => {
    if (t === "about") return "/";
    if (t === "newsletter") return "/insights";
    return `/${t}`;
  };
  const pathToTab = (p) => {
    const clean = (p || "/").replace(/\/$/, "") || "/";
    if (clean === "/team" || clean.startsWith("/team/")) return "team";
    if (clean === "/services") return "services";
    if (clean === "/location") return "location";
    if (clean === "/insights" || clean === "/newsletter" || clean.startsWith("/insights/")) return "newsletter";
    if (clean === "/board") return "board";
    return "about";
  };
  // Individual insight post URL: /insights/<postId>
  const insightIdFromPath = (p) => { const m = (p || "").match(/^\/insights\/([^/?#]+)/); return m ? decodeURIComponent(m[1]) : null; };
  const insightUrl = (x) => `https://www.ipzenith.com/insights/${encodeURIComponent(insightSlug(x))}`;
  const pendingInsightRef = useRef((() => { try { return insightIdFromPath(window.location.pathname); } catch(e) { return null; } })());
  const [tab, setTab] = useState(() => {
    try {
      const fromUrl = pathToTab(window.location.pathname);
      // Legacy redirect: if user came via /newsletter, quietly rewrite URL to /insights
      if (window.location.pathname === "/newsletter" || window.location.pathname === "/newsletter/") {
        window.history.replaceState({ zenithTab: "newsletter" }, "", "/insights");
      }
      if (fromUrl !== "about") return fromUrl;
      return sessionStorage.getItem("zenith_tab") || "about";
    } catch(e) { return "about"; }
  });
  const setTabAndSave = (t) => {
    setTab(prev => {
      if (prev === t) return prev;
      try { sessionStorage.setItem("zenith_tab", t); } catch(e){}
      try { window.history.pushState({ zenithTab: t }, "", tabToPath(t)); } catch(e){}
      return t;
    });
  };
  // Browser back/forward support: traverse tab history (about > team > newsletter > ...)
  useEffect(() => {
    try {
      const cur = window.history.state;
      if (pendingInsightRef.current) {
        // Opened via a direct post link: put the insights list behind it so "back" returns to the list
        window.history.replaceState({ zenithTab: "newsletter" }, "", "/insights");
        window.history.pushState({ zenithTab: "newsletter", modal: "rv" }, "", `/insights/${encodeURIComponent(pendingInsightRef.current)}`);
      } else if (selMemberRef.current) {
        // Same for a direct link to a member: closing it returns to the team list
        const path = memberPath(selMemberRef.current);
        window.history.replaceState({ zenithTab: "team" }, "", "/team");
        window.history.pushState({ zenithTab: "team", modal: "member" }, "", path);
      } else if (!cur || !cur.zenithTab) {
        window.history.replaceState({ zenithTab: tab }, "", tabToPath(tab));
      }
    } catch(e){}
    const onPop = (e) => {
      const state = e.state || {};
      // Close any open overlay that isn't represented in the new state
      if (selMemberRef.current && state.modal !== "member") _setSelMember(null);
      if (state.modal === "member" && !selMemberRef.current) _setSelMember(memberFromPath(window.location.pathname));
      if (rvRef.current && state.modal !== "rv") _setRv(null);
      if (state.modal === "rv" && !rvRef.current) {
        const pid = insightIdFromPath(window.location.pathname);
        const found = pid && matchInsight(itemsRef.current, pid);
        if (found) _setRv(found);
      }
      if (boardViewRef.current && state.modal !== "boardView") _setBoardView(null);
      // Restore tab from state, or fall back to URL path
      const t = state.zenithTab || pathToTab(window.location.pathname);
      setTab(t);
      try { sessionStorage.setItem("zenith_tab", t); } catch(err){}
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const [items, setItems] = useState([]);
  const itemsRef = useRef([]);
  useEffect(() => { itemsRef.current = items; }, [items]);
  const [nlLoaded, setNlLoaded] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  // api/insights.js puts the requested post in the page, so it shows (and search engines see it) without waiting for Firestore
  const [rv, _setRv] = useState(() => {
    try {
      const post = JSON.parse(document.getElementById("zenith-post").textContent);
      return matchInsight([post], pendingInsightRef.current) || null;
    } catch(e) { return null; }
  });
  // English article bodies are fetched only when one is opened: { [postId]: html, or false if it could not be loaded }
  const [enBodies, setEnBodies] = useState({});
  const rvEn = rv && lang !== "ko" ? INSIGHTS_EN[rv.id] : null;
  useEffect(() => {
    if (!rvEn || enBodies[rv.id]) return;
    const id = rv.id;
    rvEn.load()
      .then((m) => setEnBodies((b) => ({ ...b, [id]: m.default })))
      .catch(() => setEnBodies((b) => ({ ...b, [id]: false })));
  }, [rvEn]);
  const [boardView, _setBoardView] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState(null);
  const [account, setAccount] = useState(null);
  // account is {uid, email, name, role} after Firebase Auth success, or null
  const [showLogin, setShowLogin] = useState(false);
  const [loginId, setLoginId] = useState("");
  const [loginPw, setLoginPw] = useState("");
  const [loginErr, setLoginErr] = useState("");
  // Password reset (forgot password) state
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMsg, setResetMsg] = useState({ type: "", text: "" });
  // Password change (logged-in) state
  const [showChangePw, setShowChangePw] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [pwMsg, setPwMsg] = useState({ type: "", text: "" });
  const [showEmail, setShowEmail] = useState(false);
  const [selMember, _setSelMember] = useState(() => memberFromPath(window.location.pathname));
  const selMemberRef = useRef(selMember);
  useEffect(() => { selMemberRef.current = selMember; }, [selMember]);
  const setSelMember = (m) => {
    const wasOpen = !!selMemberRef.current;
    const willOpen = !!m;
    _setSelMember(m);
    if (!wasOpen && willOpen) {
      try { window.history.pushState({ ...(window.history.state || {}), modal: "member" }, "", memberPath(m)); } catch(e){}
    } else if (wasOpen && !willOpen) {
      try { if (window.history.state && window.history.state.modal === "member") window.history.back(); } catch(e){}
    }
  };
  const rvRef = useRef(null);
  const boardViewRef = useRef(null);
  useEffect(() => { rvRef.current = rv; }, [rv]);
  useEffect(() => { boardViewRef.current = boardView; }, [boardView]);
  const setRv = (v) => {
    const wasOpen = !!rvRef.current;
    const willOpen = !!v;
    _setRv(v);
    if (!wasOpen && willOpen) {
      try { window.history.pushState({ ...(window.history.state || {}), modal: "rv" }, "", v.id ? `/insights/${encodeURIComponent(insightSlug(v))}` : window.location.href); } catch(e){}
    } else if (wasOpen && !willOpen) {
      try { if (window.history.state && window.history.state.modal === "rv") window.history.back(); } catch(e){}
    }
  };
  const setBoardView = (v) => {
    const wasOpen = !!boardViewRef.current;
    const willOpen = !!v;
    _setBoardView(v);
    if (!wasOpen && willOpen) {
      try { window.history.pushState({ ...(window.history.state || {}), modal: "boardView" }, "", window.location.href); } catch(e){}
    } else if (wasOpen && !willOpen) {
      try { if (window.history.state && window.history.state.modal === "boardView") window.history.back(); } catch(e){}
    }
  };
  const [boardPosts, setBoardPosts] = useState([]);
  const [showNewPost, setShowNewPost] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostBody, setNewPostBody] = useState("");
  const [newComment, setNewComment] = useState("");
  const [showNlWrite, setShowNlWrite] = useState(false);
  const [nlTitle, setNlTitle] = useState("");
  const [nlSummary, setNlSummary] = useState("");
  const [nlBody, setNlBody] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [confirmBoardDel, setConfirmBoardDel] = useState(false);
  const [editingNl, setEditingNl] = useState(false);
  const [editNlTitle, setEditNlTitle] = useState("");
  const [editNlBody, setEditNlBody] = useState("");
  const [editingBoard, setEditingBoard] = useState(false);
  const [editBoardTitle, setEditBoardTitle] = useState("");
  const [editBoardBody, setEditBoardBody] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailFiles, setEmailFiles] = useState([]);
  const [emailSent, setEmailSent] = useState(false);
  const [emailFrom, setEmailFrom] = useState("");
  const [emailCopied, setEmailCopied] = useState(false);
  const [emailTrap, setEmailTrap] = useState("");
  const [emailState, setEmailState] = useState(""); // "", sending, invalid, busy, failed
  const inputRef = useRef();
  const t = i18n[lang];
  // Outside the Korean site, a post is shown in English where an English version exists
  const hasSummary = (f) => f.summary && f.summary !== "Uploaded" && f.summary.trim() !== (f.title || "").trim();
  const inLang = (f) => {
    const en = lang !== "ko" && INSIGHTS_EN[f.id];
    if (en) return { ...f, title: en.title, summary: en.summary };
    // 요약 칸을 비우고 올린 글은 제목이 요약으로 저장된다. 그런 글의 요약은 저장소에 따로 둔다.
    return !hasSummary(f) && INSIGHT_SUMMARIES[f.id] ? { ...f, summary: INSIGHT_SUMMARIES[f.id] } : f;
  };
  const isAdmin = account && account.role === "admin";
  // SEO: update document title, meta description, and Open Graph tags based on language and active tab
  useEffect(() => {
    // A post address is still loading: keep the title and canonical the server sent for it
    if (pendingInsightRef.current && !rv) return;
    // Tab-specific title suffix
    const tabLabels = {
      about:      { ko: "회사 소개", en: "About",     ja: "事務所紹介",     zh: "公司介绍" },
      team:       { ko: "구성원",    en: "Our Team",  ja: "メンバー",       zh: "团队成员" },
      newsletter: { ko: "인사이트",  en: "Insights",ja: "インサイト",  zh: "洞察" },
      services:   { ko: "업무 분야", en: "Services",  ja: "業務分野",       zh: "业务领域" },
      location:   { ko: "오시는 길", en: "Location",  ja: "アクセス",       zh: "交通指南" },
      board:      { ko: "게시판",    en: "Board",     ja: "掲示板",         zh: "内部公告" },
    };
    const tabLabel = (tabLabels[tab] && tabLabels[tab][lang]) || "";
    const baseTitle = tab === "about" ? (t.seoTitle || t.siteTitle) : `${tabLabel} | ${t.seoTitle || t.siteTitle}`;
    const post = rv && inLang(rv);
    const currentUrl = rv && rv.id ? insightUrl(rv) : `https://www.ipzenith.com${selMember ? memberPath(selMember) : tabToPath(tab)}`;
    const served = lang === "ko" && SERVED && currentUrl === `https://www.ipzenith.com${SERVED.path}` ? SERVED : null;
    const fullTitle = served ? served.title
      : selMember ? `${lang === "ko" ? selMember.name : selMember.nameEn} | ${t.siteTitle}`
      : rv && rv.id ? `${post.title} | ${t.siteTitle}` : baseTitle;
    document.title = fullTitle;
    const postDesc = rv && (hasSummary(post) ? post.summary : articleHtml(rv).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 150));
    const pageDesc = served ? served.desc : postDesc ? postDesc : ({
      services: SERVICES_LEAD[lang],
      location: `${t.siteTitle}, ${t.contactAddr}, +82-2-888-3066`,
    }[tab] || t.seoDesc);
    const setMeta = (selector, attr, value) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement("meta");
        const [k, v] = selector.replace(/^meta\[|\]$/g, "").split("=");
        el.setAttribute(k, v.replace(/["']/g, ""));
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', "content", pageDesc);
    setMeta('meta[property="og:title"]', "content", fullTitle);
    setMeta('meta[property="og:description"]', "content", pageDesc);
    setMeta('meta[property="og:type"]', "content", rv && rv.id ? "article" : "website");
    setMeta('meta[property="og:url"]', "content", currentUrl);
    setMeta('meta[property="og:site_name"]', "content", "Zenith Patent & Law Firm");
    setMeta('meta[property="og:locale"]', "content", lang === "ja" ? "ja_JP" : lang === "zh" ? "zh_CN" : lang === "en" ? "en_US" : "ko_KR");
    setMeta('meta[name="twitter:card"]', "content", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "content", fullTitle);
    setMeta('meta[name="twitter:description"]', "content", pageDesc);
    // Canonical URL (per tab)
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = currentUrl;
    // html lang attribute
    document.documentElement.lang = lang === "ja" ? "ja" : lang === "zh" ? "zh-CN" : lang === "en" ? "en" : "ko";
    // JSON-LD structured data for Organization and attorneys (helps Google understand the firm's members)
    const orgLd = {
      "@context": "https://schema.org",
      "@type": "LegalService",
      "name": "제니스특허법률사무소",
      "alternateName": ["제니스특허", "Zenith Patent & Law Firm"],
      "url": "https://www.ipzenith.com/",
      "foundingDate": "2003",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "서울특별시 관악구 남부순환로 1922, 청동빌딩 301호",
        "addressLocality": "Seoul",
        "addressCountry": "KR"
      },
      "telephone": "+82-2-888-3066",
      "email": "zenith@ipzenith.com",
      "employee": [
        { "@type": "Person", "name": "공병욱", "alternateName": "Byung-wook Kong", "jobTitle": "Managing Partner / Patent Attorney / Licensed Technology Transaction Specialist" },
        { "@type": "Person", "name": "안효영", "alternateName": "Hyo-young Ahn", "jobTitle": "Deputy Managing Partner / Patent Attorney / Licensed Technology Transaction Specialist / Veterinarian" },
        { "@type": "Person", "name": "김도경", "alternateName": "Do-kyung Kim", "jobTitle": "Patent Attorney" },
        { "@type": "Person", "name": "성가영", "alternateName": "Ga-young Seong", "jobTitle": "Patent Attorney" },
        { "@type": "Person", "name": "신정동", "alternateName": "Jung-dong Shin", "jobTitle": "Partner / Patent Attorney" },
        { "@type": "Person", "name": "이문섭", "alternateName": "Mun-seop Lee", "jobTitle": "Managing Partner / Patent Attorney" },
        { "@type": "Person", "name": "이지연", "alternateName": "Ji-yeon Lee", "jobTitle": "Managing Partner / Patent Attorney" },
        { "@type": "Person", "name": "김성원", "alternateName": "Sung-won Kim", "jobTitle": "Managing Partner / Patent Attorney" },
        { "@type": "Person", "name": "전광출", "alternateName": "Kwang-chul Jeon", "jobTitle": "Managing Partner / Patent Attorney" }
      ]
    };
    let ldScript = document.getElementById("zenith-ld-org");
    if (!ldScript) { ldScript = document.createElement("script"); ldScript.type = "application/ld+json"; ldScript.id = "zenith-ld-org"; document.head.appendChild(ldScript); }
    ldScript.textContent = JSON.stringify(orgLd);
  }, [lang, tab, rv, selMember, t.seoTitle, t.seoDesc, t.siteTitle]);
  const isLoggedIn = !!account;

  // Firebase CRUD
  const loadNewsletters = async () => {
    const { db, collection, query, orderBy, getDocs } = fbRef.current; if (!db) return;
    try { const q = query(collection(db, "newsletters"), orderBy("createdAt", "desc")); const snap = await getDocs(q); setItems(snap.docs.map(d => ({ ...d.data(), id: d.id }))); } catch(e) { console.error(e); }
    setNlLoaded(true);
  };
  const loadBoardPosts = async () => {
    const { db, collection, query, orderBy, getDocs } = fbRef.current; if (!db) return;
    try {
      const q = query(collection(db, "boardPosts"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const posts = [];
      for (const d of snap.docs) {
        const post = { ...d.data(), id: d.id };
        const cq = query(collection(db, "boardPosts", d.id, "comments"), orderBy("createdAt", "asc"));
        const csnap = await getDocs(cq);
        post.comments = csnap.docs.map(c => ({ ...c.data(), id: c.id }));
        posts.push(post);
      }
      setBoardPosts(posts);
    } catch(e) { console.error(e); }
  };
  useEffect(() => { if (fbReady) loadNewsletters(); }, [fbReady]);
  // The board is readable only when signed in, so load it once the account is known
  useEffect(() => { if (fbReady && account) loadBoardPosts(); }, [fbReady, account]);
  // Open the post requested by a direct link (/insights/<id>) once posts are loaded
  useEffect(() => {
    const pid = pendingInsightRef.current;
    if (!pid || !nlLoaded) return;
    pendingInsightRef.current = null;
    const found = matchInsight(items, pid);
    if (found) {
      _setRv(found); incrementViews(found.id);
      // Normalize old-style links (/insights/<docId>) to the numbered address
      try { if (insightSlug(found) !== pid) window.history.replaceState(window.history.state, "", `/insights/${encodeURIComponent(insightSlug(found))}`); } catch(e){}
    }
    // If the list could not be read, a post that came with the page stays open
    else if (!rvRef.current) { try { if (window.history.state && window.history.state.modal === "rv") window.history.back(); } catch(e){} }
  }, [nlLoaded, items]);
  const nextInsightNo = () => Math.max(6, ...itemsRef.current.map(x => insightNo(x) || 0)) + 1;
  const saveNewsletter = async (data) => { const {db,collection,addDoc,serverTimestamp}=fbRef.current; if(!db)return; try{ await addDoc(collection(db,"newsletters"),{...data,no:nextInsightNo(),views:0,createdAt:serverTimestamp()}); loadNewsletters(); } catch(e){console.error(e);} };
  const deleteNewsletter = async (id) => { const {db,deleteDoc,doc}=fbRef.current; if(!db)return; try{ await deleteDoc(doc(db,"newsletters",id)); loadNewsletters(); }catch(e){console.error(e);} };
  const saveBoardPost = async (data) => { const {db,collection,addDoc,serverTimestamp}=fbRef.current; if(!db)return; try{ await addDoc(collection(db,"boardPosts"),{...data,views:0,createdAt:serverTimestamp()}); loadBoardPosts(); }catch(e){console.error(e);} };
  const deleteBoardPost = async (id) => { const {db,deleteDoc,doc}=fbRef.current; if(!db)return; try{ await deleteDoc(doc(db,"boardPosts",id)); loadBoardPosts(); }catch(e){console.error(e);} };
  const saveComment = async (postId, comment) => { const {db,collection,addDoc,serverTimestamp}=fbRef.current; if(!db)return; try{ await addDoc(collection(db,"boardPosts",postId,"comments"),{...comment,createdAt:serverTimestamp()}); loadBoardPosts(); }catch(e){console.error(e);} };
  const updateNewsletter = async (id, data) => { const {db,updateDoc,doc}=fbRef.current; if(!db)return; try{ await updateDoc(doc(db,"newsletters",id),data); loadNewsletters(); }catch(e){console.error(e);} };
  // Each post counts once per device and once per signed-in person.
  // Device: a list of post ids kept only in this browser. Person: newsletters/<id>/viewers/<uid>, which the
  // Firestore rules let that person create once, so a repeat view fails together with its +1.
  const incrementViews = async (id) => {
    const { db, auth, doc, increment, writeBatch, serverTimestamp } = fbRef.current; if (!db) return;
    if (seenInsights().includes(id)) return;
    rememberInsight(id, true);
    try {
      await auth.authStateReady();
      const batch = writeBatch(db);
      if (auth.currentUser) batch.set(doc(db, "newsletters", id, "viewers", auth.currentUser.uid), { at: serverTimestamp() });
      batch.update(doc(db, "newsletters", id), { views: increment(1) });
      await batch.commit();
    } catch(e) { if (e.code !== "permission-denied") rememberInsight(id, false); }
  };
  const updateBoardPost = async (id, data) => { const {db,updateDoc,doc}=fbRef.current; if(!db)return; try{ await updateDoc(doc(db,"boardPosts",id),data); loadBoardPosts(); }catch(e){console.error(e);} };
  const incrementBoardViews = async (id) => { const {db,updateDoc,doc,increment}=fbRef.current; if(!db)return; try{ await updateDoc(doc(db,"boardPosts",id),{views:increment(1)}); }catch(e){} };

  const doLogin = async () => {
    const { auth, signInWithEmailAndPassword } = fbRef.current;
    if (!auth) { setLoginErr("인증 서비스 연결 중..."); return; }
    try {
      await signInWithEmailAndPassword(auth, loginId.trim(), loginPw);
      // onAuthStateChanged listener will update `account`
      setShowLogin(false); setLoginId(""); setLoginPw(""); setLoginErr("");
    } catch(e) {
      setLoginErr(t.loginError);
    }
  };
  const logoutAccount = async () => {
    const { auth, signOut } = fbRef.current;
    if (auth && signOut) {
      try { await signOut(auth); } catch(e) {}
    }
    setAccount(null);
  };
  // Send password reset email
  const doPasswordReset = async () => {
    const { auth, sendPasswordResetEmail } = fbRef.current;
    if (!auth || !sendPasswordResetEmail) return;
    const email = resetEmail.trim();
    if (!email) return;
    try {
      await sendPasswordResetEmail(auth, email);
      setResetMsg({ type: "ok", text: t.resetPwSent });
      setResetEmail("");
    } catch(e) {
      setResetMsg({ type: "err", text: t.resetPwError });
    }
  };
  // Change password (while logged in) with re-authentication
  const doChangePassword = async () => {
    const { auth, EmailAuthProvider, reauthenticateWithCredential, updatePassword } = fbRef.current;
    if (!auth || !auth.currentUser) return;
    setPwMsg({ type: "", text: "" });
    // Validate
    if (newPw.length < 6) { setPwMsg({ type: "err", text: t.changePwWeak }); return; }
    if (newPw !== newPw2) { setPwMsg({ type: "err", text: t.changePwMismatch }); return; }
    try {
      // Re-auth with current password
      const cred = EmailAuthProvider.credential(auth.currentUser.email, curPw);
      await reauthenticateWithCredential(auth.currentUser, cred);
      // Update password
      await updatePassword(auth.currentUser, newPw);
      setPwMsg({ type: "ok", text: t.changePwSuccess });
      setCurPw(""); setNewPw(""); setNewPw2("");
      setTimeout(() => { setShowChangePw(false); setPwMsg({ type: "", text: "" }); }, 1500);
    } catch(e) {
      if (e && (e.code === "auth/wrong-password" || e.code === "auth/invalid-credential")) {
        setPwMsg({ type: "err", text: t.changePwWrong });
      } else if (e && e.code === "auth/weak-password") {
        setPwMsg({ type: "err", text: t.changePwWeak });
      } else {
        setPwMsg({ type: "err", text: t.changePwWrong });
      }
    }
  };
  const handleFiles = async (fl) => {
    const {db,collection,addDoc}=fbRef.current;
    if (!isAdmin || !db) return;
    let no = nextInsightNo();
    for (const f of Array.from(fl)) {
      await addDoc(collection(db, "newsletters"), {
        no: no++,
        title: f.name.replace(/\.[^/.]+$/, ""), summary: "Uploaded",
        content: `<h2>${f.name.replace(/\.[^/.]+$/, "")}</h2><p>Uploaded by ${account.name}.</p>`,
        author: account.name, authorEmail: account.email, cover: "📄", type: f.name.split(".").pop().toUpperCase(),
        size: (f.size / 1048576).toFixed(1) + " MB", views: 0, createdAt: new Date(),
      });
    }
    setToast(fl.length); setTimeout(() => setToast(null), 2000);
  };
  const onDrop = (e) => { e.preventDefault(); setDragging(false); if (isAdmin && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); };

  const langBtns = ["ko", "en", "ja", "zh"];
  const langLabels = { ko: "KO", en: "EN", ja: "JP", zh: "CN" };
  const getGroupName = (g) => lang==="en"?g.groupEn:lang==="ja"?g.groupJa:lang==="zh"?g.groupZh:g.groupKo;
  const getRole = (m) => lang==="en"?m.roleEn:lang==="ja"?m.roleJa:lang==="zh"?m.roleZh:m.role;
  const getEdu = (m) => lang==="en"?m.eduEn:lang==="ja"?m.eduJa:lang==="zh"?(m.eduZh||m.eduEn):m.edu;
  const getCareer = (m) => lang==="en"?(m.careerEn||m.career):lang==="ja"?(m.careerJa||m.careerEn||m.career):lang==="zh"?(m.careerZh||m.careerEn||m.career):m.career;
  const getName = (m) => lang==="ko"?m.name:m.nameEn;
  const getNameSub = (m) => lang==="ko"?m.nameEn:m.name;
  const tabKeys = ["about", "services", "team", "newsletter", "location"];

  const openWith = (type) => {
    const to = "zenith@ipzenith.com,bwkong@ipzenith.com";
    const subj = encodeURIComponent(emailSubject);
    const body = encodeURIComponent(`${emailBody}\n\n---\nFrom: ${emailFrom}`);
    if (type === "gmail") window.open(`https://mail.google.com/mail/?view=cm&to=${to}&su=${subj}&body=${body}`, "_blank");
    else if (type === "outlook") window.open(`https://outlook.live.com/mail/0/deeplink/compose?to=${to.replace(",",";")}&subject=${subj}&body=${body}`, "_blank");
    else window.location.href = `mailto:${to}?subject=${subj}&body=${body}`;
    setEmailSent("opened");
  };
  const sendInquiry = async (e) => {
    e.preventDefault();
    if (emailState === "sending") return;
    setEmailState("sending");
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: emailFrom, subject: emailSubject, message: emailBody, website: emailTrap }),
      });
      // Anything that is not our own JSON answer counts as a failure
      const data = await res.json().catch(() => ({}));
      if (data.ok !== true) return setEmailState({ invalid: "invalid", too_many: "busy" }[data.error] || "failed");
      setEmailState("");
      setEmailFrom(""); setEmailSubject(""); setEmailBody("");
      setEmailSent("done");
    } catch {
      setEmailState("failed");
    }
  };
  const copyEmail = () => {
    const text = `To: zenith@ipzenith.com, bwkong@ipzenith.com\nFrom: ${emailFrom}\nSubject: ${emailSubject}\n\n${emailBody}`;
    navigator.clipboard.writeText(text).then(() => { setEmailCopied(true); setTimeout(() => setEmailCopied(false), 2000); });
  };
  const [addrCopied, setAddrCopied] = useState(false);
  const copyAddress = () => {
    navigator.clipboard.writeText(i18n.ko.contactAddr).then(() => { setAddrCopied(true); setTimeout(() => setAddrCopied(false), 2000); });
  };
  const canSend = emailSubject.trim() && emailFrom.trim() && emailBody.trim();
  // Pick the copy for the current language
  const L = (ko, en, ja, zh) => ({ ko, en, ja, zh }[lang]);
  const firmLabel = lang === "ko" ? "제니스특허법률사무소" : "Patent & Law Firm"; // 로고 아래 상호

  // ── Navigation helpers ──
  const [menuOpen, setMenuOpen] = useState(false);
  const listScrollRef = useRef(0);
  const prevRvRef = useRef(null);
  // Articles open at the top; closing one returns to where the reader was in the list
  useEffect(() => {
    if (!!prevRvRef.current !== !!rv) window.scrollTo(0, rv ? 0 : listScrollRef.current);
    prevRvRef.current = rv;
  }, [rv]);
  const goTab = (k) => {
    setMenuOpen(false);
    listScrollRef.current = 0;
    setConfirmDel(false); setEditingNl(false);
    if (rv) {
      if (k === tab) { setRv(null); return; }
      _setRv(null);
    }
    if (boardView) {
      if (k === tab) { setBoardView(null); return; }
      _setBoardView(null);
    }
    setTabAndSave(k);
    window.scrollTo(0, 0);
  };
  const openInsight = (f) => {
    listScrollRef.current = window.scrollY;
    setRv(f); incrementViews(f.id);
  };
  const linkTo = (k) => ({ href: tabToPath(k), onClick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); goTab(k); } });
  const linkToInsight = (f) => ({ href: `/insights/${encodeURIComponent(insightSlug(f))}`, onClick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openInsight(f); } });

  const closeLogin = () => { setShowLogin(false); setLoginErr(""); };
  const closeReset = () => { setShowReset(false); setResetMsg({ type: "", text: "" }); };
  const closeChangePw = () => { setShowChangePw(false); setCurPw(""); setNewPw(""); setNewPw2(""); setPwMsg({ type: "", text: "" }); };
  const closeEmail = () => { setShowEmail(false); setEmailSent(false); setEmailState((s) => (s === "sending" ? s : "")); };
  const anyOverlay = !!(showLogin || showReset || showChangePw || showEmail || selMember || menuOpen);
  useEffect(() => {
    if (!anyOverlay) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (menuOpen) setMenuOpen(false);
      else if (showEmail) closeEmail();
      else if (showLogin) closeLogin();
      else if (showReset) closeReset();
      else if (showChangePw) closeChangePw();
      else setSelMember(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  });

  // Insight titles often start with a "[분류]" tag; show it as a label instead of inside the headline
  const splitTitle = (title) => {
    const m = (title || "").match(/^\s*\[([^\]]+)\]\s*(.+)$/s);
    return m ? { tag: m[1], text: m[2] } : { tag: "", text: title || "" };
  };
  const authorName = (name) => {
    const m = lang !== "ko" && teamData.flatMap(g => g.members).find(x => x.name === name);
    return m ? m.nameEn : name;
  };
  // The stored body repeats the title (as <h2> and sometimes "# title"); the page already shows it as the headline
  const articleHtml = (f) => textTables(f.content || "")
    .replace(/^\s*<h2>[\s\S]*?<\/h2>/, "")
    .replace(/^(\s*<p>\s*<\/p>)*\s*<p>\s*# [^<]*<\/p>/, "");

  const views = L("조회", "Views", "閲覧", "浏览");
  const contactLabel = L("문의하기", "Contact us", "お問い合わせ", "联系我们");
  const members = teamData.flatMap(g => g.members.map(m => ({ ...m, team: getGroupName(g) })));
  // Lead each service with the question a client would ask
  const areaQuestions = [
    L("기술이나 브랜드를 권리로 만들고 싶으신가요?", "Want to turn a technology or brand into a right?", "技術やブランドを権利にしたい方へ", "希望将技术或品牌转化为权利？"),
    L("출원이나 출시 전에 확인할 것이 있으신가요?", "Need to check something before you file or launch?", "出願や発売の前に確認したい方へ", "申请或上市前需要确认？"),
    L("분쟁이 생겼거나 경고장을 받으셨나요?", "In a dispute, or received a warning letter?", "紛争や警告状にお困りの方へ", "遇到纠纷或收到警告函？"),
    L("보유한 기술을 사업으로 연결하고 싶으신가요?", "Want to bring your technology to market?", "保有技術を事業につなげたい方へ", "希望将自有技术商业化？"),
  ];

  const langSwitch = (
    <div className="z-lang" role="group" aria-label="Language">
      {langBtns.map((l) => (
        <button key={l} aria-pressed={lang === l} onClick={() => changeLang(l)}>{langLabels[l]}</button>
      ))}
    </div>
  );

  // ── Modals ──
  const modal = (label, onClose, className, children) => (
    <div className="z-modal-bg" onClick={onClose}>
      <div className={`z-modal ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <button className="z-modal-x" onClick={onClose} aria-label={L("닫기", "Close", "閉じる", "关闭")}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 4l12 12M16 4L4 16" /></svg>
        </button>
        {children}
      </div>
    </div>
  );

  const loginModal = showLogin && modal(t.loginTitle, closeLogin, "", (
    <>
      <h2>{t.loginTitle}</h2>
      <p className="z-modal-lead">{t.loginDesc}</p>
      <label className="z-field"><span>{t.idLabel}</span>
        <input className="z-input" type="email" autoComplete="email" value={loginId} onChange={(e) => setLoginId(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doLogin()} placeholder={t.idPh} />
      </label>
      <label className="z-field"><span>{t.pwLabel}</span>
        <input className="z-input" type="password" autoComplete="current-password" value={loginPw} onChange={(e) => setLoginPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doLogin()} placeholder={t.pwPh} />
      </label>
      {loginErr && <p className="z-msg err">{loginErr}</p>}
      <button className="z-btn wide" onClick={doLogin}>{t.loginBtn}</button>
      <button className="z-link" onClick={() => { closeLogin(); setResetEmail(loginId); setResetMsg({ type: "", text: "" }); setShowReset(true); }}>{t.forgotPw}</button>
    </>
  ));

  const resetPwModal = showReset && modal(t.resetPwTitle, closeReset, "", (
    <>
      <h2>{t.resetPwTitle}</h2>
      <p className="z-modal-lead">{t.resetPwDesc}</p>
      <label className="z-field"><span>{t.idLabel}</span>
        <input className="z-input" type="email" autoComplete="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doPasswordReset()} placeholder={t.idPh} />
      </label>
      {resetMsg.text && <p className={`z-msg ${resetMsg.type}`}>{resetMsg.text}</p>}
      <button className="z-btn wide" onClick={doPasswordReset} disabled={!resetEmail.trim()}>{t.resetPwBtn}</button>
    </>
  ));

  const changePwModal = showChangePw && modal(t.changePw, closeChangePw, "", (
    <>
      <h2>{t.changePw}</h2>
      <p className="z-modal-lead">{t.changePwDesc}</p>
      <label className="z-field"><span>{t.currentPw}</span>
        <input className="z-input" type="password" autoComplete="current-password" value={curPw} onChange={(e) => setCurPw(e.target.value)} />
      </label>
      <label className="z-field"><span>{t.newPw}</span>
        <input className="z-input" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
      </label>
      <label className="z-field"><span>{t.newPwConfirm}</span>
        <input className="z-input" type="password" autoComplete="new-password" value={newPw2} onChange={(e) => setNewPw2(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doChangePassword()} />
      </label>
      {pwMsg.text && <p className={`z-msg ${pwMsg.type}`}>{pwMsg.text}</p>}
      <button className="z-btn wide" onClick={doChangePassword} disabled={!curPw || !newPw || !newPw2}>{t.changePwBtn}</button>
    </>
  ));

  const emailModal = showEmail && modal(contactLabel, closeEmail, "mid", emailSent === "done" ? (
    <>
      <h2>{L("문의가 접수되었습니다", "Your inquiry has been sent", "お問い合わせを受け付けました", "您的咨询已发送")}</h2>
      <p className="z-mail-next" role="status">{L("입력하신 이메일로 답변드리겠습니다.", "We will reply to the email address you entered.", "ご入力いただいたメールアドレスにご返信いたします。", "我们将回复至您填写的邮箱。")}</p>
      <button className="z-btn wide" onClick={closeEmail}>{L("닫기", "Close", "閉じる", "关闭")}</button>
    </>
  ) : emailSent ? (
    <>
      <h2>{L("메일 작성 창을 열었습니다", "Your draft is open", "メール作成画面を開きました", "已打开邮件撰写窗口")}</h2>
      <p className="z-mail-next">{L("아직 접수된 것은 아닙니다. 열린 창에서 보내기를 눌러야 문의가 전달됩니다.", "Your inquiry has not been sent yet. Please press Send in the window that opened.", "まだ送信されていません。開いた画面で送信ボタンを押してください。", "邮件尚未发送。请在打开的窗口中点击发送。")}</p>
      <p className="z-field-note">{L("창이 열리지 않았다면 내용을 복사해 zenith@ipzenith.com으로 보내 주시거나 02-888-3066으로 전화해 주세요.", "If nothing opened, copy your message and email it to zenith@ipzenith.com, or call +82-2-888-3066.", "画面が開かない場合は、内容をコピーして zenith@ipzenith.com へお送りいただくか、+82-2-888-3066 までお電話ください。", "如果窗口没有打开，请复制内容发送至 zenith@ipzenith.com，或致电 +82-2-888-3066。")}</p>
      <button className="z-btn wide" onClick={copyEmail}>{emailCopied ? L("복사 완료", "Copied", "コピー完了", "已复制") : L("내용 복사하기", "Copy content", "内容をコピー", "复制内容")}</button>
      <button className="z-btn ghost wide" onClick={() => setEmailSent(false)}>{L("다시 작성하기", "Back to the form", "入力画面に戻る", "返回填写")}</button>
    </>
  ) : (
    <form onSubmit={sendInquiry}>
      <h2>{contactLabel}</h2>
      <p className="z-modal-lead">{L("받는 사람", "To", "宛先", "收件人")}: zenith@ipzenith.com, bwkong@ipzenith.com</p>
      <label className="z-field"><span>{L("보내는 분 이메일", "Your email", "お客様のメールアドレス", "您的邮箱")} *</span>
        <input className="z-input" type="email" autoComplete="email" required maxLength={200} value={emailFrom} onChange={(e) => setEmailFrom(e.target.value)} placeholder="your@email.com" />
      </label>
      <label className="z-field"><span>{L("제목", "Subject", "件名", "主题")} *</span>
        <input className="z-input" required maxLength={200} value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder={L("제목을 입력하세요", "Enter subject", "件名を入力", "请输入主题")} />
      </label>
      <label className="z-field"><span>{L("내용", "Message", "本文", "内容")} *</span>
        <textarea className="z-input" required maxLength={10000} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} rows={5} placeholder={L("내용을 입력하세요", "Write your message...", "メッセージを入力", "请输入内容")} />
      </label>
      <input className="z-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={emailTrap} onChange={(e) => setEmailTrap(e.target.value)} />
      {emailState === "invalid" && <p className="z-msg err" role="alert">{L("이메일 주소와 입력 내용을 확인해 주세요.", "Please check your email address and message.", "メールアドレスと入力内容をご確認ください。", "请检查邮箱地址和填写内容。")}</p>}
      {emailState === "busy" && <p className="z-msg err" role="alert">{L("짧은 시간에 여러 번 보내셨습니다. 잠시 후 다시 시도해 주세요.", "Too many inquiries in a short time. Please try again later.", "短時間に複数回送信されました。しばらくしてから再度お試しください。", "短时间内发送次数过多，请稍后再试。")}</p>}
      <button type="submit" className="z-btn wide" disabled={!canSend || emailState === "sending"}>{emailState === "sending" ? L("보내는 중", "Sending", "送信中", "发送中") : L("보내기", "Send", "送信する", "发送")}</button>
      {emailState === "failed" && (
        <div className="z-mail-fallback" role="alert">
          <p className="z-msg err">{L("문의를 보내지 못했습니다. 아래에서 메일 서비스를 고르면 작성한 내용이 그대로 열립니다. 02-888-3066으로 전화하셔도 됩니다.", "We could not send your inquiry. Choose a mail service below to open your message there, or call +82-2-888-3066.", "送信できませんでした。下のメールサービスを選ぶと入力内容がそのまま開きます。お電話（+82-2-888-3066）でも承ります。", "发送失败。请在下方选择邮件服务，已填写的内容将自动打开，也可致电 +82-2-888-3066。")}</p>
          <div className="z-mail-btns">
            <button type="button" className="z-btn" onClick={() => openWith("gmail")} disabled={!canSend}>Gmail</button>
            <button type="button" className="z-btn" onClick={() => openWith("outlook")} disabled={!canSend}>Outlook</button>
            <button type="button" className="z-btn" onClick={() => openWith("default")} disabled={!canSend}>{L("기타", "Other", "その他", "其他")}</button>
          </div>
          <button type="button" className="z-btn ghost wide" onClick={copyEmail} disabled={!canSend}>{emailCopied ? L("복사 완료", "Copied", "コピー完了", "已复制") : L("내용 복사하기", "Copy content", "内容をコピー", "复制内容")}</button>
        </div>
      )}
    </form>
  ));

  const memberModal = selMember && modal(getName(selMember), () => setSelMember(null), "profile", (
    <>
      <div className="z-profile-photo">
        {PHOTOS[selMember.name]
          ? <img src={PHOTOS[selMember.name]} alt={getName(selMember)} width="900" height="1200" />
          : <span>{selMember.name[0]}</span>}
      </div>
      <div className="z-profile-info">
        <h2>{getName(selMember)}<small>{getNameSub(selMember)}</small></h2>
        <p className="z-profile-role">{getRole(selMember)}</p>
        {MEMBER_EMAILS[selMember.name] && <a className="z-profile-mail" href={`mailto:${MEMBER_EMAILS[selMember.name]}`}>{MEMBER_EMAILS[selMember.name]}</a>}
        <h3>{L("학력", "Education", "学歴", "学历")}</h3>
        <ul>{getEdu(selMember).map((e, i) => <li key={i}>{e}</li>)}</ul>
        {selMember.career && selMember.career.length > 0 && (
          <>
            <h3>{L("경력", "Career", "経歴", "经历")}</h3>
            <ul>{getCareer(selMember).map((c, i) => <li key={i}>{c}</li>)}</ul>
          </>
        )}
        {items.some((f) => f.author === selMember.name) && (
          <>
            <h3>{L("인사이트", "Insights", "インサイト", "洞察")}</h3>
            <MemberPosts key={selMember.name} lang={lang} posts={items.filter((f) => f.author === selMember.name).map((f) => ({ id: f.id, slug: insightSlug(f), title: inLang(f).title }))} />
          </>
        )}
      </div>
    </>
  ));

  // ── Shared pieces ──
  const staffControls = account && (
    <div className="z-staff">
      <span>{account.name}</span>
      <a {...linkTo("board")}>{t.tabs.board}</a>
      <a href="/grants.html">지원사업</a>
      <button onClick={() => { setMenuOpen(false); setPwMsg({ type: "", text: "" }); setShowChangePw(true); }}>{t.changePw}</button>
      <button onClick={logoutAccount}>{t.logout}</button>
    </div>
  );

  const value = VALUE_TEXT[lang];
  const valueLink = { href: VALUE_URL, target: "_blank", rel: "noopener" };
  const valueNav = <a className="z-out" {...valueLink} title={`Zenith Value (${value.newTab})`}>{value.nav}</a>;

  const overHero = tab === "about" && !rv && !scrolled;
  const header = (
    <header className={`z-header${overHero ? " over" : ""}`}>
      {account && <div className="z-staffbar"><div className="z-wrap">{staffControls}</div></div>}
      <div className="z-wrap z-header-in">
        <a className="z-logo" {...linkTo("about")} aria-label={L("제니스특허법률사무소", "Zenith Patent & Law Firm", "Zenith Patent & Law Firm", "Zenith Patent & Law Firm")}>
          <b><i>Z</i>ENITH</b><span>{firmLabel}</span>
        </a>
        <nav className="z-nav">
          {tabKeys.map((k) => <a key={k} {...linkTo(k)} aria-current={tab === k ? "page" : undefined}>{t.tabs[k]}</a>)}
          {valueNav}
        </nav>
        {langSwitch}
        <button className="z-btn small" onClick={() => setShowEmail(true)}>{contactLabel}</button>
        <button className="z-burger" aria-label={L("메뉴 열기", "Open menu", "メニューを開く", "打开菜单")} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 8h20M3 18h20" /></svg>
        </button>
      </div>
    </header>
  );

  const mobileMenu = menuOpen && (
    <div className="z-menu" role="dialog" aria-modal="true" aria-label={L("메뉴", "Menu", "メニュー", "菜单")}>
      <button className="z-menu-x" onClick={() => setMenuOpen(false)} aria-label={L("닫기", "Close", "閉じる", "关闭")}>
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 5l16 16M21 5L5 21" /></svg>
      </button>
      <nav>
        {tabKeys.map((k) => <a key={k} {...linkTo(k)} aria-current={tab === k ? "page" : undefined}>{t.tabs[k]}</a>)}
        {valueNav}
        <button onClick={() => { setMenuOpen(false); setShowEmail(true); }}>{contactLabel}</button>
      </nav>
      <div className="z-menu-foot">
        {langSwitch}
        <a href="tel:+82-2-888-3066">+82-2-888-3066</a>
      </div>
    </div>
  );

  const insightRow = (post) => {
    const f = inLang(post);
    const koreanOnly = lang !== "ko" && !INSIGHTS_EN[f.id];
    const { tag, text } = splitTitle(f.title);
    return (
      <a key={f.id} className="z-post" {...linkToInsight(post)}>
        <time>{f.date}</time>
        <div>
          {tag && <span className="z-tag">{tag}</span>}
          <h3>{text}</h3>
          {hasSummary(f) && <p>{f.summary}</p>}
          {koreanOnly && <span className="z-post-lang">{L("", "In Korean only", "韓国語のみ", "仅提供韩文")}</span>}
        </div>
        <span className="z-post-by">{authorName(f.author)}</span>
      </a>
    );
  };

  const memberCard = (m) => (
    <button key={m.name} className="z-member" onClick={() => setSelMember(m)}>
      <span className="z-member-photo">
        {PHOTOS_SM[m.name] ? <img src={PHOTOS_SM[m.name]} alt="" loading="lazy" width="540" height="720" /> : m.name[0]}
      </span>
      <span className="z-member-name">{getName(m)} <small>{getNameSub(m)}</small></span>
      <span className="z-member-role">{getRole(m)}</span>
      <span className="z-member-team">{m.team}</span>
    </button>
  );

  const aboutPage = tab === "about" && (
    <>
      <section className="z-hero">
        <Scenery large={readingLarge} small={readingSmall} />
        <div className="z-wrap z-hero-in">
          <HeroLines lang={lang} />
          <div className="z-hero-cta">
            <button className="z-btn light" onClick={() => setShowEmail(true)}>{contactLabel}</button>
            <a className="z-arrow" href="#services">{L("업무 분야 보기", "See our services", "業務分野を見る", "查看业务领域")}</a>
          </div>
        </div>
      </section>

      <section className="z-sec paper">
        <div className="z-wrap z-intro">
          <p className="z-statement"><b>{t.introTitle}</b>{t.introP1} {t.introP2}</p>
          <dl className="z-facts">
            {[
              ["22+", L("년 업력", "years in practice", "年の実績", "年经验"), L("특허, 상표, 디자인의 심사, 심판, 소송 실적", "Patent, trademark and design prosecution, trials and litigation", "特許、商標、デザインの審査、審判、訴訟の実績", "专利、商标、设计的审查、审判与诉讼实绩")],
              ["40+", L("개국 해외 파트너", "countries with partner firms", "カ国の海外パートナー", "国海外合作伙伴"), L("변리사 전원 영어 커뮤니케이션 가능", "Every attorney works in English", "弁理士全員が英語で対応", "全体专利代理人可用英语沟通")],
              ["9", L("명의 변리사", "patent attorneys", "名の弁理士", "名专利代理人"), L("제약, 바이오, 전자, 기계, 건설, 상표 전문", "Pharma, biotech, electronics, mechanical, civil and trademarks", "製薬、バイオ、電子、機械、建設、商標の専門", "制药、生物、电子、机械、建设、商标专业")],
              ["15,000+", L("건 처리", "cases handled", "件の案件", "件案件"), L("창업 초기부터 코스닥 상장까지 지원", "From early-stage startups to KOSDAQ listing", "創業初期からKOSDAQ上場まで支援", "从创业初期到KOSDAQ上市")],
            ].map(([num, label, note]) => (
              <div key={num}><dt><b>{num}</b> {label}</dt><dd>{note}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="z-sec" id="services">
        <div className="z-wrap z-services">
          <div className="z-services-head">
            <h2>{L("무엇을 도와드릴까요?", "How can we help?", "どのようなご用件ですか", "我们能为您做什么？")}</h2>
            <picture>
              <source media="(max-width: 900px)" srcSet={booksWide} />
              <img src={booksPhoto} alt="" loading="lazy" />
            </picture>
            <a className="z-arrow" {...linkTo("services")}>{L("업무 분야 자세히 보기", "All services in detail", "業務分野を詳しく見る", "查看业务领域详情")}</a>
          </div>
          <div className="z-areas">
            {t.areas.map((a, i) => (
              <div key={a.num} className="z-area">
                <h3>{areaQuestions[i]}</h3>
                <div>
                  <h4>{lang === "en" ? a.title : a.titleLocal}</h4>
                  <ul>{a.items.map((it) => <li key={it}>{it}</li>)}</ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="z-sec follow">
        <div className="z-wrap">
          <div className="z-value">
            <div>
              <b className="z-value-name" lang="en">ZENITH <i>VALUE</i></b>
              <h2>{value.title}</h2>
            </div>
            <div>
              <p className="z-value-lead">{value.lead}</p>
              <p>{value.desc}</p>
              <a className="z-btn light z-out" {...valueLink} title={value.newTab}>{value.go}</a>
            </div>
          </div>
        </div>
      </section>

      <section className="z-split">
        <img src={shelvesPhoto} alt="" loading="lazy" />
        <div className="z-split-text">
          <div className="z-cred-head">
            <h2>{L("정부가 심사를 맡기는 전문성", "Credentials the government trusts", "政府が審査を任せる専門性", "政府所委托的专业资质")}</h2>
            <p>{L("당소 변리사들은 국내 주요 정부 프로그램의 공식 심사위원으로 활동하고 있습니다. 실제 심사 기준을 바탕으로 지원사업 선정을 위한 핵심을 짚어드립니다.", "Our attorneys serve as official evaluators for key Korean government programs. Because we sit on the panels that decide, we know exactly what it takes for our clients to pass.", "当事務所の弁理士は、韓国政府機関の公式審査委員として活動しています。審査基準を熟知しているため、クライアントの採択・認証・上場を的確にサポートできます。", "本所专利代理人担任韩国政府机构的官方评审委员。由于熟知评审标准,能够精准支持客户通过认证、评选与上市审查。")}</p>
          </div>
          <div className="z-creds">
            {[
              {
                org: L("보건산업진흥원", "KHIDI", "保健産業振興院", "保健产业振兴院"),
                title: L("코스닥 기술특례상장", "KOSDAQ Tech-Based Listing", "KOSDAQ技術特例上場", "KOSDAQ技术特例上市"),
                sub: L("기술성 평가위원", "Technology Evaluator", "技術性評価委員", "技术性评审委员"),
                desc: L("바이오와 딥테크 기업의 상장 심사에 직접 참여. 준비 전략을 꿰뚫고 있습니다.", "Sit on the panel evaluating biotech and deep-tech firms for KOSDAQ listing.", "バイオ・ディープテック企業の上場審査に参加。上場準備戦略を熟知。", "参与生物科技和深科技企业的上市评审,熟悉上市准备策略。"),
              },
              {
                org: L("보건산업진흥원", "KHIDI", "保健産業振興院", "保健产业振兴院"),
                title: L("보건신기술(NET)", "NET Certification", "保健新技術(NET)", "保健新技术(NET)"),
                sub: L("인증 심사위원", "Certification Reviewer", "認証審査委員", "认证审查委员"),
                desc: L("의료와 바이오 분야 신기술 인증 심사 담당. 통과 포인트를 정확히 압니다.", "Review medical and bio new-technology certifications — know exactly what passes.", "医療・バイオ分野の新技術認証審査を担当。認証取得のポイントを把握。", "负责医疗·生物领域新技术认证审查,掌握获证关键要点。"),
              },
              {
                org: L("창업진흥원", "KISED", "創業振興院", "创业振兴院"),
                title: L("창업사업 패키지", "K-Startup Programs", "スタートアップ育成事業", "创业育成项目"),
                sub: L("심사위원", "Program Evaluator", "審査委員", "评审委员"),
                desc: L("예비창업, 초기창업, 도약패키지, 모두의 창업 등 주요 지원 사업 심사 담당.", "Evaluate applications for the Pre-Startup, Early-Stage, and Leap Package programs and the Startup for All project.", "予備創業・初期創業・跳躍パッケージ、「みんなの創業」等、主要支援事業の審査を担当。", "负责预备创业、初期创业、跳跃项目、“全民创业”等主要扶持事业的评审。"),
              },
            ].map((p) => (
              <div key={p.title} className="z-cred">
                <h3>{p.title}</h3>
                <p className="z-cred-sub">{p.org} {p.sub}</p>
                <p>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {items.length > 0 && (
        <section className="z-sec">
          <div className="z-wrap">
            <div className="z-row-head">
              <h2>{t.recentNl}</h2>
              <a className="z-arrow" {...linkTo("newsletter")}>{L("전체 보기", "View all", "すべて見る", "查看全部")}</a>
            </div>
            <div className="z-posts">{items.slice(0, 3).map(insightRow)}</div>
          </div>
        </section>
      )}
    </>
  );

  const pageHead = (title, lead) => (
    <div className="z-page-head">
      <Scenery large={libraryLarge} small={librarySmall} />
      <div className="z-wrap"><h1>{title}</h1><p>{lead}</p></div>
    </div>
  );

  const jumpTo = (id) => (e) => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const servicesPage = tab === "services" && (
    <section className="z-page flush">
      {pageHead(t.tabs.services, SERVICES_LEAD[lang])}
      <nav className="z-wrap z-jump" aria-label={t.tabs.services}>
        {SERVICES[lang].map((s, i) => <a key={s.name} href={`#service-${i + 1}`} onClick={jumpTo(`service-${i + 1}`)}>{s.name}</a>)}
      </nav>
      {SERVICES[lang].map((s, i) => (
        <section key={s.name} id={`service-${i + 1}`} className={`z-service${i % 2 ? " paper" : ""}`}>
          <div className="z-wrap z-service-in">
            <div className="z-service-head">
              <h2>{s.name}</h2>
              <p>{s.lead}</p>
              {i === 3 && <a className="z-service-value z-out" {...valueLink} title={value.newTab}>{L("Zenith Value에서 기술 둘러보기", "Browse technologies on Zenith Value", "Zenith Valueで技術を見る", "在 Zenith Value 浏览技术")}</a>}
            </div>
            <dl>
              {s.items.map(([name, desc]) => <div key={name}><dt>{name}</dt><dd>{desc}</dd></div>)}
            </dl>
          </div>
        </section>
      ))}
    </section>
  );

  const locationPage = tab === "location" && (
    <section className="z-page">
      {pageHead(t.tabs.location, L("서울 관악구, 지하철 2호선 낙성대역 가까이에 있습니다.", "In Gwanak-gu, Seoul, close to Nakseongdae Station on Subway Line 2.", "ソウル市冠岳区、地下鉄2号線の落星垈（ナクソンデ）駅の近くです。", "位于首尔冠岳区，邻近地铁2号线落星垈站。"))}
      <div className="z-wrap z-location">
        <div className="z-map">
          <p>{L("지도를 불러오지 못하면 아래 지도 앱 버튼을 눌러 주세요.", "If the map does not load, use one of the map links.", "地図が表示されない場合は、地図アプリのボタンをご利用ください。", "如地图无法显示，请使用地图应用按钮。")}</p>
          <iframe title={L("제니스특허법률사무소 지도", "Map to Zenith Patent & Law Firm", "ゼニス特許法律事務所の地図", "事务所地图")} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${encodeURIComponent(MAP_ADDRESS)}&z=17&hl=${lang === "zh" ? "zh-CN" : lang}&output=embed`} />
        </div>
        <div className="z-place">
          <h2>{t.siteTitle}</h2>
          <dl>
            <div><dt>{L("주소", "Address", "住所", "地址")}</dt><dd>{t.contactAddr}{lang !== "ko" && <span lang="ko">{i18n.ko.contactAddr}</span>}</dd></div>
            <div><dt>{L("지하철", "Subway", "地下鉄", "地铁")}</dt><dd>{L("2호선 낙성대역", "Line 2, Nakseongdae Station", "2号線 落星垈（ナクソンデ）駅", "2号线 落星垈站")}</dd></div>
            <div><dt>{L("전화", "Tel", "電話", "电话")}</dt><dd><a href="tel:+82-2-888-3066">{L("02-888-3066", "+82-2-888-3066", "+82-2-888-3066", "+82-2-888-3066")}</a></dd></div>
          </dl>
          <div className="z-map-links">
            <a className="z-btn" href={`https://map.naver.com/p/search/${encodeURIComponent(MAP_ADDRESS)}`} target="_blank" rel="noopener noreferrer">{L("네이버 지도", "Naver Map", "NAVER地図", "NAVER地图")}</a>
            <a className="z-btn" href={`https://map.kakao.com/link/search/${encodeURIComponent(MAP_ADDRESS)}`} target="_blank" rel="noopener noreferrer">{L("카카오맵", "KakaoMap", "KakaoMap", "KakaoMap")}</a>
            <a className="z-btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_ADDRESS)}`} target="_blank" rel="noopener noreferrer">{L("구글 지도", "Google Maps", "Googleマップ", "谷歌地图")}</a>
          </div>
          <button className="z-btn ghost wide" onClick={copyAddress}>{addrCopied ? L("복사 완료", "Copied", "コピー完了", "已复制") : L("주소 복사하기", "Copy Korean address", "韓国語の住所をコピー", "复制韩文地址")}</button>
        </div>
      </div>
    </section>
  );

  const teamPage = tab === "team" && (
    <section className="z-page">
      {pageHead(L("구성원", "Our Team", "メンバー", "团队成员"), t.teamDesc)}
      <div className="z-wrap">
        <div className="z-members">
          {members.map(memberCard)}
        </div>
      </div>
    </section>
  );

  const insightsPage = tab === "newsletter" && (
    <section className="z-page">
      {pageHead(L("인사이트", "Insights", "インサイト", "洞察"), L("특허와 상표 실무에 필요한 판례와 제도 소식을 전합니다.", "Case law and practice updates on patents and trademarks.", "特許と商標の実務に役立つ判例や制度情報をお届けします。", "分享专利与商标实务所需的判例和制度动态。"))}
      <div className="z-wrap">

        {isAdmin && (showNlWrite ? (
          <div className="z-editor">
            <h2>{L("인사이트 작성", "Write Insight", "インサイト作成", "撰写洞察")}</h2>
            <input className="z-input" value={nlTitle} onChange={(e) => setNlTitle(e.target.value)} placeholder={L("제목", "Title", "タイトル", "标题")} />
            <input className="z-input" value={nlSummary} onChange={(e) => setNlSummary(e.target.value)} placeholder={L("요약 (한 줄)", "Summary (one line)", "要約 (一行)", "摘要 (一行)")} />
            <textarea className="z-input" value={nlBody} onChange={(e) => setNlBody(e.target.value)} rows={12} placeholder={L("내용 작성...\n\n## 소제목\n본문", "Write content...\n\n## Subheading\nBody", "本文を入力...\n\n## 小見出し\n本文テキスト", "输入内容...\n\n## 小标题\n正文")} />
            <p className="z-field-note">{L("##으로 소제목, **굵게**, 줄바꿈 2번으로 단락 구분", "## for subheading, **bold**, double newline for paragraph", "## で小見出し、**太字**、改行2回で段落", "## 小标题，**加粗**，两次换行分段")}</p>
            <div className="z-actions">
              <button className="z-btn ghost" onClick={() => { setShowNlWrite(false); setNlTitle(""); setNlSummary(""); setNlBody(""); }}>{L("취소", "Cancel", "キャンセル", "取消")}</button>
              <button className="z-btn" disabled={!nlTitle.trim()} onClick={async () => { const html = nlBody.replace(/^## (.+)$/gm, '<h3>$1</h3>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n\n/g, '</p><p>').replace(/^/, '<p>').replace(/$/, '</p>'); await saveNewsletter({ title: nlTitle, summary: nlSummary || nlTitle, content: `<h2>${nlTitle}</h2>${html}`, author: account.name, authorEmail: account.email, cover: "📝", type: "POST", size: "-", date: new Date().toISOString().slice(0, 10) }); setNlTitle(""); setNlSummary(""); setNlBody(""); setShowNlWrite(false); }}>{L("게시", "Publish", "公開", "发布")}</button>
            </div>
          </div>
        ) : (
          <div className="z-admin-row">
            <button className="z-btn" onClick={() => setShowNlWrite(true)}>{L("인사이트 작성하기", "Write an insight", "インサイトを作成", "撰写洞察")}</button>
            <div className={`z-upload${dragging ? " drag" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop} onClick={() => inputRef.current.click()}>
              <input ref={inputRef} type="file" multiple accept=".pdf,.docx,.doc,.pptx,.xlsx,.png,.jpg" hidden onChange={(e) => handleFiles(e.target.files)} />
              {t.uploadText}
            </div>
          </div>
        ))}
        {toast && <p className="z-msg ok">{toast}{t.uploaded}</p>}

        <div className="z-posts large">{items.map(insightRow)}</div>
        {items.length === 0 && <p className="z-empty">{nlLoaded ? L("아직 게시된 인사이트가 없습니다.", "No insights yet.", "まだ投稿がありません。", "暂无内容。") : L("불러오는 중입니다.", "Loading.", "読み込み中です。", "加载中。")}</p>}
      </div>
    </section>
  );

  const isMine = (x) => account && (x.authorEmail === account.email || (!x.authorEmail && x.author === account.name));
  const confirmBox = (onNo, onYes) => (
    <div className="z-confirm">
      <span>{L("삭제하시겠습니까?", "Delete this post?", "削除しますか？", "确定删除吗？")}</span>
      <div className="z-actions">
        <button className="z-btn ghost" onClick={onNo}>{L("아니오", "No", "いいえ", "否")}</button>
        <button className="z-btn danger" onClick={onYes}>{L("네", "Yes", "はい", "是")}</button>
      </div>
    </div>
  );

  const articlePage = rv && (() => {
    const { tag, text } = splitTitle(inLang(rv).title);
    const enBody = rvEn && enBodies[rv.id];
    return (
      <article className="z-article">
        <button className="z-back" onClick={() => goTab("newsletter")}>{t.backBtn}</button>
        {tag && <span className="z-tag">{tag}</span>}
        <h1>{text}</h1>
        <div className="z-article-meta">
          <span>{authorName(rv.author)}</span><span>{rv.date}</span><span>{views} {rv.views || 0}</span>
          {rv.id && (
            <button onClick={async () => {
              const url = insightUrl(rv) + (lang === "ko" ? "" : `?lang=${lang}`);
              try { await navigator.clipboard.writeText(url); }
              catch (e) { const ta = document.createElement("textarea"); ta.value = url; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (err) {} document.body.removeChild(ta); }
              setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2000);
            }}>{linkCopied ? L("복사됨", "Link copied", "コピーしました", "已复制") : L("링크 복사", "Copy link", "リンクをコピー", "复制链接")}</button>
          )}
        </div>
        {!rvEn || enBody === false
          ? <div className="z-prose" lang="ko" dangerouslySetInnerHTML={{ __html: articleHtml(rv) }} />
          : enBody
            ? <div className="z-prose" lang="en" dangerouslySetInnerHTML={{ __html: enBody }} />
            : <p className="z-empty">{L("", "Loading.", "読み込み中です。", "加载中。")}</p>}
        {NAMETAGS[rv.author] && (
          <aside className="z-author">
            {PHOTOS_SM[rv.author] && <img src={PHOTOS_SM[rv.author]} alt="" width="540" height="720" />}
            <div>
              <h2><a href={memberPath(teamData.flatMap(g => g.members).find(m => m.name === rv.author))}>{authorName(rv.author)}</a> <small>{L("변리사", "Patent Attorney", "弁理士", "专利代理人")}</small></h2>
              <p>{L("제니스특허법률사무소", "Zenith Patent & Law Firm", "ゼニス特許法律事務所", "真尼斯专利法律事务所")}</p>
              <p><a href={`mailto:${NAMETAGS[rv.author].email}`}>{NAMETAGS[rv.author].email}</a><br />{NAMETAGS[rv.author].phone}</p>
            </div>
          </aside>
        )}
        {isMine(rv) && (
          <div className="z-own">
            {editingNl ? (
              <div className="z-editor">
                <input className="z-input" value={editNlTitle} onChange={(e) => setEditNlTitle(e.target.value)} />
                <textarea className="z-input" value={editNlBody} onChange={(e) => setEditNlBody(e.target.value)} rows={14} />
                <div className="z-actions">
                  <button className="z-btn ghost" onClick={() => setEditingNl(false)}>{L("취소", "Cancel", "キャンセル", "取消")}</button>
                  <button className="z-btn" onClick={async () => { const html = editNlBody.replace(/^## (.+)$/gm, '<h3>$1</h3>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n\n/g, '</p><p>').replace(/^/, '<p>').replace(/$/, '</p>'); await updateNewsletter(rv.id, { title: editNlTitle, content: `<h2>${editNlTitle}</h2>${html}` }); setEditingNl(false); setRv(null); }}>{L("저장", "Save", "保存", "保存")}</button>
                </div>
              </div>
            ) : confirmDel ? confirmBox(() => setConfirmDel(false), async () => { await deleteNewsletter(rv.id); setRv(null); setConfirmDel(false); }) : (
              <div className="z-actions start">
                <button className="z-btn ghost" onClick={() => { setEditNlTitle(rv.title); setEditNlBody(rv.content.replace(/<h2>.*?<\/h2>/, '').replace(/<h3>/g, '## ').replace(/<\/h3>/g, '\n').replace(/<strong>/g, '**').replace(/<\/strong>/g, '**').replace(/<\/?p>/g, '\n').trim()); setEditingNl(true); }}>{L("수정", "Edit", "編集", "编辑")}</button>
                <button className="z-btn ghost" onClick={() => setConfirmDel(true)}>{L("삭제", "Delete", "削除", "删除")}</button>
              </div>
            )}
          </div>
        )}
      </article>
    );
  })();

  const submitComment = async () => {
    if (!newComment.trim()) return;
    await saveComment(boardView.id, { author: account.name, authorEmail: account.email, text: newComment });
    setNewComment("");
  };

  const boardPage = tab === "board" && (
    <section className="z-page plain">
      <div className="z-wrap narrow">
        {!isLoggedIn ? (
          <>
            <h1>{t.tabs.board}</h1>
            <p className="z-page-lead">{L("사내게시판은 로그인 후 이용 가능합니다.", "Please log in to access the internal board.", "社内掲示板はログイン後にご利用いただけます。", "内部公告需登录后查看。")}</p>
            <button className="z-btn" onClick={() => setShowLogin(true)}>{t.login}</button>
          </>
        ) : boardView ? (
          <>
            <button className="z-back" onClick={() => { setBoardView(null); setConfirmBoardDel(false); }}>{t.backBtn}</button>
            <h1 className="z-board-title">{boardView.title}</h1>
            <div className="z-article-meta"><span>{boardView.author}</span><span>{boardView.date}</span><span>{views} {boardView.views || 0}</span></div>
            <p className="z-board-body">{boardView.content}</p>
            <div className="z-comments">
              <h2>{L("댓글", "Comments", "コメント", "评论")} {boardView.comments.length}</h2>
              {boardView.comments.map((c, i) => <p key={i}><b>{c.author}</b>{c.text}</p>)}
              <div className="z-comment-new">
                <input className="z-input" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder={L("댓글을 입력하세요", "Write a comment...", "コメントを入力", "输入评论...")} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submitComment(); }} />
                <button className="z-btn" onClick={submitComment}>{L("등록", "Post", "送信", "提交")}</button>
              </div>
            </div>
            {isMine(boardView) && (
              <div className="z-own">
                {editingBoard ? (
                  <div className="z-editor">
                    <input className="z-input" value={editBoardTitle} onChange={(e) => setEditBoardTitle(e.target.value)} />
                    <textarea className="z-input" value={editBoardBody} onChange={(e) => setEditBoardBody(e.target.value)} rows={8} />
                    <div className="z-actions">
                      <button className="z-btn ghost" onClick={() => setEditingBoard(false)}>{L("취소", "Cancel", "キャンセル", "取消")}</button>
                      <button className="z-btn" onClick={async () => { await updateBoardPost(boardView.id, { title: editBoardTitle, content: editBoardBody }); setEditingBoard(false); setBoardView(null); }}>{L("저장", "Save", "保存", "保存")}</button>
                    </div>
                  </div>
                ) : confirmBoardDel ? confirmBox(() => setConfirmBoardDel(false), async () => { await deleteBoardPost(boardView.id); setBoardView(null); setConfirmBoardDel(false); }) : (
                  <div className="z-actions start">
                    <button className="z-btn ghost" onClick={() => { setEditBoardTitle(boardView.title); setEditBoardBody(boardView.content); setEditingBoard(true); }}>{L("수정", "Edit", "編集", "编辑")}</button>
                    <button className="z-btn ghost" onClick={() => setConfirmBoardDel(true)}>{L("삭제", "Delete", "削除", "删除")}</button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="z-row-head">
              <h1>{t.tabs.board}</h1>
              <button className="z-btn" onClick={() => setShowNewPost(true)}>{L("글쓰기", "New Post", "新規作成", "发帖")}</button>
            </div>
            {showNewPost && (
              <div className="z-editor">
                <input className="z-input" value={newPostTitle} onChange={(e) => setNewPostTitle(e.target.value)} placeholder={L("제목", "Title", "タイトル", "标题")} />
                <textarea className="z-input" value={newPostBody} onChange={(e) => setNewPostBody(e.target.value)} rows={6} placeholder={L("내용을 입력하세요", "Write your post...", "内容を入力", "输入内容...")} />
                <div className="z-actions">
                  <button className="z-btn ghost" onClick={() => { setShowNewPost(false); setNewPostTitle(""); setNewPostBody(""); }}>{L("취소", "Cancel", "キャンセル", "取消")}</button>
                  <button className="z-btn" disabled={!newPostTitle.trim()} onClick={async () => { await saveBoardPost({ title: newPostTitle, author: account.name, authorEmail: account.email, content: newPostBody, date: new Date().toISOString().slice(0, 10) }); setNewPostTitle(""); setNewPostBody(""); setShowNewPost(false); }}>{L("등록", "Submit", "投稿", "发布")}</button>
                </div>
              </div>
            )}
            <div className="z-board">
              {boardPosts.map((p) => (
                <button key={p.id} onClick={() => { setBoardView(p); incrementBoardViews(p.id); window.scrollTo(0, 0); }}>
                  <b>{p.title}</b>
                  <span>{p.author}</span><span>{p.date}</span>
                  <span>{L("댓글", "Comments", "コメント", "评论")} {p.comments.length}</span>
                  <span>{views} {p.views || 0}</span>
                </button>
              ))}
              {boardPosts.length === 0 && <p className="z-empty">{L("등록된 글이 없습니다.", "No posts yet.", "まだ投稿がありません。", "暂无内容。")}</p>}
            </div>
          </>
        )}
      </div>
    </section>
  );

  const footer = (
    <footer className="z-footer">
      <div className="z-wrap">
        <div className="z-contact">
          <div>
            <h2>{L("지금 문의하세요", "Get in touch with us", "お気軽にお問い合わせください", "欢迎联系我们")}</h2>
            <p>{L("전문가 팀이 상담을 도와드립니다.", "Our expert team is ready to help you.", "専門チームがご相談に対応いたします。", "我们的专业团队将为您提供帮助。")}</p>
            <button className="z-btn light" onClick={() => setShowEmail(true)}>{contactLabel}</button>
          </div>
          <dl>
            <div><dt>{L("전화", "Tel", "電話", "电话")}</dt><dd><a href="tel:+82-2-888-3066">+82-2-888-3066</a></dd></div>
            <div><dt>{L("팩스", "Fax", "FAX", "传真")}</dt><dd>+82-2-888-3678</dd></div>
            <div><dt>{L("이메일", "Email", "メール", "邮箱")}</dt><dd><a href="mailto:zenith@ipzenith.com">zenith@ipzenith.com</a></dd></div>
            <div><dt>{L("주소", "Address", "住所", "地址")}</dt><dd>{t.contactAddr}</dd></div>
          </dl>
        </div>
        <div className="z-footlinks">
          <div>
            <h3>{L("무료 도구", "Free tools", "無料ツール", "免费工具")}</h3>
            <a href="/trademark-goods-search.html" target="_blank" rel="noopener noreferrer">{L("상표 지정상품 검색 (2026)", "Trademark Goods Search (2026)", "商標指定商品検索 (2026)", "商标指定商品检索 (2026)")}</a>
            <a href="/priority-exam.html" target="_blank" rel="noopener noreferrer">{L("우선심사대상 여부 확인", "Priority Examination Eligibility", "優先審査対象確認", "优先审查对象确认")}</a>
            <a href="/pct-drawing-converter.html" target="_blank" rel="noopener noreferrer">{L("PCT 도면 변환기", "PCT Drawing Converter", "PCT図面変換ツール", "PCT附图转换工具")}</a>
          </div>
          <div>
            <h3>{L("바로가기", "Site", "サイト", "网站")}</h3>
            {tabKeys.map((k) => <a key={k} {...linkTo(k)}>{t.tabs[k]}</a>)}
            <a href="https://www.z-ipvalue.com/" target="_blank" rel="noopener">{L("기술거래", "IP Marketplace", "技術取引", "技术交易")}</a>
          </div>
          <div>
            <h3>{L("임직원", "Staff", "所内専用", "员工")}</h3>
            <a {...linkTo("board")}>{t.tabs.board}</a>
            {account ? <button onClick={logoutAccount}>{t.logout}</button> : <button onClick={() => setShowLogin(true)}>{t.login}</button>}
          </div>
          <div className="z-foot-id">
            <span className="z-logo"><b><i>Z</i>ENITH</b><span>{firmLabel}</span></span>
            <p>{L("대표자", "Representative", "代表者", "代表人")}: {L("공병욱", "Byung-wook Kong", "Byung-wook Kong", "Byung-wook Kong")}<br />© {new Date().getFullYear()} {t.siteTitle}. All rights reserved.<br />{L("사진", "Photos", "写真", "图片")}: Alexandre Van Thuan, Debby Hudson, Dariusz Sankowski</p>
          </div>
        </div>
      </div>
    </footer>
  );

  return (
    <div className="z-site" lang={lang === "zh" ? "zh-CN" : lang}>
      {header}
      <main>{rv ? articlePage : <>{aboutPage}{servicesPage}
        {teamPage}
        {locationPage}{insightsPage}{boardPage}</>}</main>
      {footer}
      {mobileMenu}{loginModal}{resetPwModal}{changePwModal}{emailModal}{memberModal}
    </div>
  );
}
