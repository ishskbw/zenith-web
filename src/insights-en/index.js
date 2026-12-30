// 인사이트 글의 영문본. 영어, 일본어, 중국어 화면에서 국문 대신 보여 준다.
// 키는 글의 Firestore 문서 id, 파일 이름은 글 번호(/insights/번호)와 같다.
// 여기에 없는 글은 국문 그대로 보인다. 국문을 고치면 영문도 함께 고친다.
const INSIGHTS_EN = {
  // 3. 특허심사, 더 빠르게 받을 수 있을까? 2026년 우선심사·초고속심사 활용 포인트
  "XVmVUPaIyuo8YTEAabmC": {
    title: "Can Patent Examination Be Faster? Using Korea's Accelerated and Super-Accelerated Examination in 2026",
    summary: "Eligibility for AI and advanced biotech companies, support for start-ups built on university and public research, and the planned extension to young entrepreneurs.",
    load: () => import("./3.js"),
  },
  // 4. 특허료 미납으로 소멸한 특허권, 회복 문턱 낮아집니다 — 2027년 3월 시행 개정
  "UHlfUiXjbeXMj2Rk7s4c": {
    title: "Restoring Korean Patents Lapsed for Unpaid Fees Becomes Easier: Amendment Effective March 2027",
    summary: "The standard for restoration is relaxed from “justifiable grounds” to “not intentional”. Check the effective date, the cases covered, and what to do about rights that have already lapsed.",
    load: () => import("./4.js"),
  },
  // 5. 반도체·피지컬AI·AI 데이터센터 신규 상품명칭 72개 전체 목록과 2026년 지정상품 검색 안내
  "BkOBnPthafHOlhhqsRzE": {
    title: "[Korean Trademarks] 72 New Goods and Services Names for Semiconductors, Physical AI and AI Data Centers: Full List and 2026 Search Guide",
    summary: "Korea's Ministry of Intellectual Property has published 72 new names of goods and services, to be reflected in the official list from January 1, 2027. Check them when designating goods and services in Korean trademark applications.",
    load: () => import("./5.js"),
  },
  // 6. [바이오 특허 판례] 기존 의약품의 치료 대상 환자군만 한정해도 특허를 받을 수 있을까? - 의약용도발명의 명세서 기재요건 및 진보성에 관한 특허법원 판결(2025허10442)
  "ml7HThFRvdnT78ZGnPVq": {
    title: "[Korean Pharma Case Law] Is Narrowing the Patient Group for a Known Drug Enough for a Patent? IP High Court Decision 2025Heo10442 on Description Requirements and Inventive Step",
    summary: "Korea's IP High Court held that narrowing the patient group for a known drug is not enough in itself. The therapeutic effect in that group must be sufficiently described, and there must be a technical distinction that could not readily be predicted from the prior art.",
    load: () => import("./6.js"),
  },
  // 7. [미국 바이오 특허] 항체 특허를 여러 건 출원하면 특허기간도 연장할 수 있을까? - Genmab의 CD3·CD20 이중항체 특허 사례와 미국 Double Patenting 및 Terminal Disclaimer 제도
  "ZhukiGXN1LwrAS1wYojK": {
    title: "[US Bio Patents] Do Multiple Antibody Patents Mean a Longer Patent Term? Genmab's CD3 and CD3×CD20 Patents, Double Patenting and Terminal Disclaimers",
    summary: "What the disclaimers filed for Genmab's CD3 antibody and CD3×CD20 bispecific antibody patents show about double patenting, terminal disclaimers and filing strategy for follow-on antibody patents.",
    load: () => import("./7.js"),
  },
  // 8. [미국 특허 판례] 경쟁사의 회피설계를 막기 위해 13년 뒤에 계속출원을 해도 될까? - Hope Medical v. Accord Healthcare 판결과 미국 계속출원(Continuation Application) 전략
  "vfqpMfrvIJaIcAb4yshv": {
    title: "[US Patent Case Law] Can a Continuation Filed 13 Years Later Block a Competitor's Design-Around? Hope Medical v. Accord Healthcare and US Continuation Strategy",
    summary: "A Delaware court allowed enforcement of claims drafted with a competitor's generic product in mind, some 13 years after the original filing. We look at the judgment, the specification and the lessons for continuation strategy.",
    load: () => import("./8.js"),
  },
  // 9. [미국 항체특허 판례] 항체 하나의 실험데이터로 모든 항체의 의약용도를 보호할 수 있을까? - Teva v. Eli Lilly 판결과 항체특허의 Written Description·Enablement 요건
  "Q0mNvLWYOEMpggzlRKhd": {
    title: "[US Antibody Case Law] Can Data on One Antibody Protect the Medical Use of All? Teva v. Eli Lilly and the Written Description and Enablement Requirements",
    summary: "The Federal Circuit reversed the invalidation of Teva's claims to treating headache with humanized anti-CGRP antagonist antibodies. We look at the claims, the data in the specification, the dissent and the lessons for practice.",
    load: () => import("./9.js"),
  },
  // 10. [특허제도 안내] 2026~2027년 특허 우선심사·초고속심사 확대 — AI·바이오·첨단로봇·창업기업·청년창업자 대상 신청요건 총정리
  "YDmQvbeBgdrEreLsbhjh": {
    title: "[Korean Patent System] Expanded Accelerated and Super-Accelerated Examination for 2026–2027: Requirements for AI, Bio, Advanced Robotics, Start-ups and Young Entrepreneurs",
    summary: "A guide to the four notices issued by Korea's Ministry of Intellectual Property on October 30, 2026, covering eligible technologies, applicant requirements, filing periods, caps and documents.",
    load: () => import("./10.js"),
  },
  // 11. [유럽 제약·바이오 특허 판례] 기존 의약품의 안정성 개선만으로 특허를 받을 수 있을까? – 보르테조밉 액상 제형 사건(T 0702/25)
  "n3cCpyp2HHe0nYcPSiFD": {
    title: "[European Pharma and Bio Case Law] Can Improved Stability of a Known Drug Support a Patent? The Bortezomib Liquid Formulation Case (T 0702/25)",
    summary: "An EPO Board of Appeal held that stability data over 42 days did not give a reasonable expectation of stability for three months or more. We look at inventive step and data strategy for pharmaceutical formulation patents.",
    load: () => import("./11.js"),
  },
  // 12. [유럽 특허 판례] 유럽특허 청구항을 보정하면 명세서도 반드시 수정해야 할까? – G 1/25 결정
  "2L2LItaHFZj6mu3tXwwg": {
    title: "[European Patent Case Law] Must the Description Always Be Adapted When European Claims Are Amended? Decision G 1/25",
    summary: "The EPO's Enlarged Board of Appeal held that embodiments not covered by the claims need not be deleted across the board. We look at how G 1/25 and the follow-up notice change practice on adapting the description, and at filing strategy.",
    load: () => import("./12.js"),
  },
  // 13. [기능성 식품 특허 전략 2편] 기능성 식품 특허, 글로벌 기업은 어떻게 권리화하는가?
  "bRBaAp1pxMtidJ3COP0D": {
    title: "[Functional Food Patent Strategy, Part 2] Functional Food Patents: How Do Global Companies Claim Them?",
    summary: "An analysis of claim differences and protection strategies in five major jurisdictions through granted patent families of Nestlé and Otsuka.",
    load: () => import("./13.js"),
  },
  // 14. [기능성 식품 특허 전략 1편] 기능성 식품 특허, 과연 어디까지 독점할 수 있는가?
  "PjxwQ6hg8jX2z2y0265B": {
    title: "[Functional Food Patent Strategy, Part 1] Functional Food Patents: How Far Does Exclusivity Really Go?",
    summary: "From Korea's individual recognition of health functional food ingredients to assessing infringement by competing products and filing strategies in Korea, the United States, Europe, Japan and China.",
    load: () => import("./14.js"),
  },
};

export default INSIGHTS_EN;
