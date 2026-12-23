// 첫 화면에 쓰는 특허 도면풍 그림 4종 (분야별)
const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;

// Reference numeral with a curved lead line, as in patent drawings
const Ref = ({ n, x, y, tx, ty, end }) => (
  <g>
    <path d={`M${x} ${y} Q${(x + tx) / 2 + 8} ${(y + ty) / 2 - 10} ${tx} ${ty}`} className="lead" />
    <text x={x + (end ? -5 : 5)} y={y + 5} textAnchor={end ? "end" : "start"}>{n}</text>
  </g>
);

const Frame = ({ children }) => (
  <svg viewBox="0 0 320 320" fill="none" aria-hidden="true" className="z-fig-svg">{children}</svg>
);

// 도 1: 항체 (IgG 도메인 구조)
export function AntibodyFigure() {
  const domain = (x, y, accent, key) => (
    <g key={key}>
      <rect x={x - 13} y={y - 21} width="26" height="42" rx="12" className={accent ? "accent" : ""} />
      {accent && [-9, -1, 7].map(d => <path key={d} d={`M${x - 8} ${y + d + 5} L${x + 8} ${y + d - 5}`} className="thin" />)}
    </g>
  );
  const arm = (dir) => (
    <g transform={`translate(${160 + dir * 17} 158) rotate(${dir * 42})`}>
      {domain(0, -28, false, "ch1")}{domain(0, -76, true, "vh")}
      {domain(dir * 31, -28, false, "cl")}{domain(dir * 31, -76, true, "vl")}
      <path d={`M0 -55V-49M${dir * 31} -55V-49M${dir * 13} -24H${dir * 18}`} />
    </g>
  );
  return (
    <Frame>
      {arm(-1)}{arm(1)}
      <path d="M145 160 Q149 170 147 186M175 160 Q171 170 173 186M149 170H171M148 177H172" />
      {domain(144, 207, false, "a")}{domain(176, 207, false, "b")}
      {domain(144, 256, false, "c")}{domain(176, 256, false, "d")}
      <path d="M144 228V235M176 228V235" />
      <Ref n="110" x={34} y={34} tx={76} ty={78} end />
      <Ref n="120" x={286} y={176} tx={232} ty={142} />
      <Ref n="130" x={234} y={274} tx={189} ty={256} />
    </Frame>
  );
}

// 도 2: 반도체 패키지 (다이와 본딩 와이어)
export function ChipFigure() {
  const pins = [0, 1, 2, 3, 4, 5, 6, 7];
  const side = (rot) => (
    <g key={rot} transform={`rotate(${rot} 160 160)`}>
      {pins.map(i => {
        const x = 97 + i * 18;
        const dx = 125 + i * 10;
        return (
          <g key={i}>
            <rect x={x - 4} y="46" width="8" height="24" />
            <path d={`M${x} 82 L${dx} 118`} className="thin" />
            <circle cx={x} cy="82" r="2.2" className="dot" />
          </g>
        );
      })}
    </g>
  );
  return (
    <Frame>
      {[0, 90, 180, 270].map(side)}
      <rect x="70" y="70" width="180" height="180" rx="5" />
      <rect x="113" y="113" width="94" height="94" />
      <rect x="126" y="126" width="38" height="30" className="accent" />
      <rect x="170" y="126" width="24" height="68" />
      <rect x="126" y="162" width="38" height="32" />
      <path d="M126 172H164M126 183H164M170 143H194M170 160H194M170 177H194M145 162V194" className="thin" />
      <Ref n="210" x={36} y={30} tx={132} ty={132} end />
      <Ref n="220" x={286} y={34} tx={226} ty={56} />
      <Ref n="230" x={286} y={296} tx={240} ty={240} />
    </Frame>
  );
}

// 도 3: 유성 기어 (톱니 수 12, 18, 48이 서로 맞물려 회전)
const M = 4.6; // module
const gearPath = (teeth, internal) => {
  const rp = (teeth * M) / 2;
  const tip = internal ? rp - M * 0.85 : rp + M * 0.85;
  const root = internal ? rp + M * 1.05 : rp - M * 1.05;
  const step = (2 * Math.PI) / teeth;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    d += `${i ? "L" : "M"}${pt(root, a - step * 0.29)}L${pt(tip, a - step * 0.09)}L${pt(tip, a + step * 0.09)}L${pt(root, a + step * 0.29)}`;
  }
  return `${d}Z`;
};
const SUN = gearPath(12), PLANET = gearPath(18), RING = gearPath(48, true);
export function GearFigure() {
  const dist = ((12 + 18) * M) / 2;
  return (
    <Frame>
      <g transform="translate(160 160)">
        <circle r="128" />
        <g className="spin ring"><path d={RING} /></g>
        {[0, 1, 2].map(k => {
          const th = (k * 2 * Math.PI) / 3 - Math.PI / 2;
          // Phase the planet so that a gap faces the sun's tooth on the line of centres
          const phase = ((th * (12 + 18)) / 18 + Math.PI + Math.PI / 18) * (180 / Math.PI);
          return (
            <g key={k} transform={`translate(${dist * Math.cos(th)} ${dist * Math.sin(th)}) rotate(${phase})`}>
              <g className="spin planet">
                <path d={PLANET} /><circle r="22" className="thin" /><circle r="9" />
                <path d="M9 0H22M-9 0H-22M0 9V22M0 -9V-22" className="thin" />
              </g>
            </g>
          );
        })}
        <g className="spin sun"><path d={SUN} className="accent" /><circle r="10" className="hole" /></g>
      </g>
      <Ref n="310" x={36} y={34} tx={72} ty={76} end />
      <Ref n="320" x={288} y={36} tx={176} ty={78} />
      <Ref n="330" x={288} y={292} tx={174} ty={174} />
    </Frame>
  );
}

// 도 4: 상표 도안 (작도선)
export function MarkFigure() {
  return (
    <Frame>
      <path d="M160 28V292M28 160H292M72 72L248 248M248 72L72 248" className="dash" />
      <circle cx="160" cy="160" r="112" />
      <circle cx="160" cy="160" r="96" className="dash" />
      <rect x="92" y="92" width="136" height="136" className="dash" />
      <path d="M106 98H216V106L143 214H190Q208 212 214 184H220L217 222H102V214L175 106H134Q116 108 111 132H105Z" className="accent" />
      <circle cx="160" cy="160" r="3" className="dot" />
      <Ref n="410" x={34} y={34} tx={78} ty={82} end />
      <Ref n="420" x={288} y={42} tx={214} ty={102} />
      <Ref n="430" x={288} y={286} tx={228} ty={226} />
    </Frame>
  );
}
