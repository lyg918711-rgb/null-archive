import { getTimePeriod, hasSouvenir } from '../systems/game-state.js';

const items = {
  terminal: { label: '电脑终端', description: '屏幕亮着，界面停留在连接状态。' },
  notice: { label: '公告板', description: '几张旧纸被固定在公告板上。' },
  cabinet: { label: '实验柜', description: '金属抽屉紧闭着，标签已经模糊。' },
  switch: { label: '照明开关', description: '开关处于断开状态，面板边缘刻着一串小字。' },
  door: { label: '实验室门', description: '门保持关闭。' },
  papers: { label: '实验摘要', description: '实验摘要放在工作台左侧，封面标注着测绘项目与编号 0000。' },
  supplies: { label: '实验用品', description: '收纳盒和用品摆放在工作台旁。' },
};

const innerDescriptions = {
  terminal: '终端显示着同一场实验，但记录时间比表世界早了整整一天。',
  notice: '值班表上的姓名被划去，背面多出一行陌生的笔迹。',
  cabinet: '柜门没有上锁，抽屉里的物品却和刚才的摆放位置不同。',
  door: '门后的空间不再是墙面，而是一条向远处延伸的暗蓝走廊。',
  papers: '纸页记录着实验已经成功，但落款是尚未发生的日期。',
  supplies: '采样瓶里的水面映出了另一间亮着灯的实验室。',
  switch: '开关背面的 L-0 标记清晰可见，镜像房间里的灯仍然亮着。',
};

const timeDescriptions = {
  past: {
    terminal: '终端日志显示，测绘实验将在明天开始。门禁系统刚刚完成安装。',
    notice: '值班表上的日期比现在早一天，所有姓名都还没有被划去。',
    cabinet: '实验柜仍在使用中，抽屉盘点条上写着“事故前检查”。',
    door: '门锁尚未发生故障。门框内侧夹着一条当日门禁记录。',
    papers: '实验摘要的结论栏尚未填写，纸页上留有刚写下的测绘数据。',
    supplies: '采样工具包还没有拆封，封条日期是实验前一天。',
  },
  future: {
    terminal: '终端只剩下最后一段残存记录，时间戳来自事故后的第十一年。',
    notice: '公告纸已经褪色，值班安排被水渍和焦痕覆盖。',
    cabinet: '抽屉已经变形，里面的东西被移动过。',
    door: '门锁从内部损坏，门后传来微弱的回声。',
    papers: '摘要被烧掉一角，背面出现了事故后第十一年的记录。',
    supplies: '工具包已经拆开，封口袋里残留着无法辨认的样本编号。',
  },
};

const desktopScene = `
<svg class="lab-art-svg lab-art-desktop" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" role="group" aria-label="正视实验室插画，包含电脑终端、公告板、实验柜、文件和关闭的门">
  <defs>
    <pattern id="wall-grid" width="120" height="88" patternUnits="userSpaceOnUse"><path d="M120 0H0V88" fill="none" stroke="#d2d1bf" stroke-opacity=".07" stroke-width="1"/></pattern>
    <pattern id="floor-grid" width="88" height="54" patternUnits="userSpaceOnUse"><path d="M88 0H0V54" fill="none" stroke="#d4d0bf" stroke-opacity=".1" stroke-width="1"/></pattern>
    <linearGradient id="wall-tone" x2="0" y2="1"><stop stop-color="#555951"/><stop offset="1" stop-color="#3c413e"/></linearGradient>
    <linearGradient id="desk-tone" x2="0" y2="1"><stop stop-color="#746f60"/><stop offset="1" stop-color="#4b4a43"/></linearGradient>
    <filter id="lamp-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="13"/></filter>
  </defs>
  <rect width="1200" height="700" fill="#171c1b"/>
  <rect x="0" y="0" width="1200" height="548" fill="url(#wall-tone)"/>
  <rect x="0" y="0" width="1200" height="548" fill="url(#wall-grid)"/>
  <rect x="0" y="548" width="1200" height="152" fill="#292d2a"/>
  <rect x="0" y="548" width="1200" height="152" fill="url(#floor-grid)"/>
  <path d="M0 545H1200" stroke="#969688" stroke-opacity=".35"/>
  <path d="M0 515H1200" stroke="#242a28" stroke-width="7"/>
  <g opacity=".75"><rect x="72" y="512" width="1056" height="8" fill="#77776c"/><rect x="72" y="520" width="1056" height="5" fill="#292e2b"/></g>

  <g class="lamp"><ellipse cx="285" cy="76" rx="94" ry="19" fill="#eee6c8" opacity=".12" filter="url(#lamp-glow)"/><rect x="226" y="45" width="118" height="14" fill="#252a28"/><rect x="235" y="48" width="100" height="7" fill="#d9d1b4"/><path d="M245 60L170 254M325 60L410 254" stroke="#e5dfc4" stroke-opacity=".025" stroke-width="110"/></g>
  <g class="lamp"><ellipse cx="816" cy="76" rx="94" ry="19" fill="#eee6c8" opacity=".1" filter="url(#lamp-glow)"/><rect x="757" y="45" width="118" height="14" fill="#252a28"/><rect x="766" y="48" width="100" height="7" fill="#d9d1b4"/><path d="M776 60L700 254M856 60L936 254" stroke="#e5dfc4" stroke-opacity=".022" stroke-width="110"/></g>

  <g class="lab-interactive" tabindex="0" role="button" aria-label="公告板：调查" data-lab-item="notice">
    <rect class="object-outline" x="230" y="184" width="246" height="176" rx="2" fill="#333a37" stroke="#777c70" stroke-width="2"/>
    <rect x="242" y="196" width="222" height="151" fill="#282f2c" stroke="#151a19"/>
    <path d="M254 213H335M254 222H327M254 231H321M352 212H449M352 221H438" stroke="#98a18e" stroke-opacity=".42" stroke-width="2"/>
    <g transform="rotate(-4 287 286)"><rect x="254" y="254" width="63" height="78" fill="#b8b49e"/><path d="M263 268H306M263 276H300M263 284H303M263 292H293" stroke="#64665d" stroke-width="2" opacity=".65"/></g>
    <g transform="rotate(3 384 282)"><rect x="351" y="250" width="80" height="72" fill="#a6a58e"/><path d="M361 264H420M361 272H414M361 280H419M361 288H402" stroke="#64665d" stroke-width="2" opacity=".65"/></g>
    <circle cx="257" cy="255" r="4" fill="#bd8068"/><circle cx="431" cy="250" r="4" fill="#bd8068"/>
    <text class="object-tag" x="235" y="381">公告板</text>
  </g>

  <g class="lab-interactive" tabindex="0" role="button" aria-label="实验室门：调查" data-lab-item="door">
    <rect x="72" y="174" width="123" height="344" fill="#292f2d" stroke="#848679" stroke-width="3"/>
    <rect x="83" y="187" width="101" height="319" fill="#363c39" stroke="#202624" stroke-width="2"/>
    <rect x="100" y="205" width="67" height="115" fill="#242a28" stroke="#555b54"/>
    <rect x="107" y="212" width="53" height="100" fill="#303835"/>
    <circle cx="169" cy="355" r="5" fill="#aaa58e"/><rect x="164" y="372" width="3" height="38" fill="#aaa58e"/>
    <g class="inner-world-door" aria-hidden="true"><rect x="84" y="188" width="99" height="317" fill="#101a20"/><path d="M94 497V199H172V497" fill="none" stroke="#72a8b0" stroke-opacity=".62" stroke-width="2"/><path d="M104 477V216H164V477" fill="#17262b"/><path d="M112 455H156M112 430H156M112 405H156M112 380H156" stroke="#74959a" stroke-opacity=".24"/></g>
    <g class="timeline-past-door" aria-hidden="true"><rect x="84" y="188" width="99" height="317" fill="#b5a374"/><path d="M94 497V199H172V497" fill="none" stroke="#e5d39a" stroke-width="2"/><path d="M100 491L148 198" stroke="#f0dfab" stroke-opacity=".34" stroke-width="2"/><circle cx="162" cy="355" r="4" fill="#c4d49a"/></g>
    <g class="timeline-future-door" aria-hidden="true"><rect x="84" y="188" width="99" height="317" fill="#161918"/><path d="M93 497V199H171V497" fill="none" stroke="#686b60" stroke-width="3"/><path d="M106 202L132 253L119 294L151 339L130 384L158 429L142 493M171 220L149 258L162 299L137 327" fill="none" stroke="#858172" stroke-width="3"/><path d="M85 498L101 482L110 501L124 488L139 505L155 490L171 505H84Z" fill="#45473f"/></g>
    <text class="object-tag" x="82" y="538">关闭的门</text>
  </g>

  <g class="lab-interactive" tabindex="0" role="button" aria-label="实验柜：调查" data-lab-item="cabinet">
    <rect class="object-outline" x="938" y="284" width="185" height="236" fill="#383e3c" stroke="#85877b" stroke-width="2"/>
    <rect x="949" y="296" width="163" height="66" fill="#696c62" stroke="#272d2a"/>
    <rect x="949" y="370" width="163" height="66" fill="#5c6058" stroke="#272d2a"/>
    <rect x="949" y="444" width="163" height="64" fill="#696c62" stroke="#272d2a"/>
    <path d="M966 310H1000V319H966ZM966 384H1000V393H966ZM966 458H1000V467H966Z" fill="#d0c6a5" opacity=".56"/>
    <rect x="1045" y="324" width="38" height="5" fill="#272c2a"/><rect x="1045" y="398" width="38" height="5" fill="#272c2a"/><rect x="1045" y="471" width="38" height="5" fill="#272c2a"/>
    <text class="object-tag" x="951" y="541">实验柜</text>
  </g>

  <g class="lab-interactive" tabindex="0" role="button" aria-label="照明开关：调查" data-lab-item="switch"><rect x="1142" y="245" width="35" height="58" rx="2" fill="#333936" stroke="#999985" stroke-width="2"/><rect x="1151" y="257" width="17" height="30" fill="#171d1b" stroke="#777b70"/><path d="M1159.5 264V280" stroke="#d0c6a5" stroke-width="3"/><circle cx="1159.5" cy="296" r="2" fill="#bd8068"/><text class="object-tag" x="1127" y="321">照明开关</text></g>

  <g class="lab-interactive" tabindex="0" role="button" aria-label="实验用品：调查" data-lab-item="supplies">
    <rect x="844" y="450" width="61" height="62" fill="#645f51" stroke="#a39a7d"/>
    <path d="M844 465H905M875 450V512" stroke="#827a64" stroke-width="3"/>
    <rect x="869" y="415" width="29" height="36" fill="#777769" stroke="#373c38"/>
    <rect x="865" y="410" width="37" height="7" fill="#99937b"/>
    <text class="object-tag" x="842" y="536">采样工具包</text>
    <rect x="814" y="397" width="128" height="154" fill="transparent" pointer-events="all" aria-hidden="true"/>
  </g>

  <g class="desk"><rect x="314" y="448" width="500" height="32" fill="url(#desk-tone)" stroke="#8b8676" stroke-width="2"/><rect x="337" y="480" width="18" height="110" fill="#363b38"/><rect x="770" y="480" width="18" height="110" fill="#363b38"/><rect x="355" y="497" width="398" height="15" fill="#55564e"/><rect x="355" y="512" width="398" height="8" fill="#313633"/></g>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="实验摘要：调查" data-lab-item="papers">
    <rect x="350" y="431" width="103" height="20" fill="#ddd5bc" stroke="#777568" stroke-width="1.5" transform="rotate(-6 350 431)"/>
    <rect x="364" y="438" width="94" height="17" fill="#c7c0a8" stroke="#777568" stroke-width="1.5" transform="rotate(4 364 438)"/>
    <path d="M367 443H438M370 449H430" stroke="#77766b" stroke-width="2" opacity=".8"/>
    <rect x="426" y="441" width="15" height="9" fill="#9d6f5b" transform="rotate(4 426 441)"/>
    <text class="object-tag" x="351" y="482">实验摘要</text>
  </g>
  <g class="desk-chair"><rect x="567" y="499" width="92" height="12" fill="#292f2d"/><rect x="575" y="469" width="76" height="35" fill="#333a37"/><rect x="610" y="511" width="8" height="54" fill="#74766b"/><path d="M614 562L568 591M614 562L659 591M614 562V592" stroke="#64685f" stroke-width="6"/></g>

  <g class="lab-interactive" tabindex="0" role="button" aria-label="电脑终端：调查" data-lab-item="terminal">
    <path d="M498 420L516 378H657L674 420Z" fill="#353a37" stroke="#74776d" stroke-width="2"/>
    <rect class="object-outline" x="516" y="268" width="142" height="124" rx="3" fill="#272d2b" stroke="#a19d89" stroke-width="3"/>
    <rect x="525" y="277" width="124" height="103" fill="#0d1715" stroke="#111816" stroke-width="2"/>
    <path d="M539 298H616M539 311H604M539 324H622M539 337H589" stroke="#71ad99" stroke-opacity=".76" stroke-width="3"/>
    <path d="M539 351H579" stroke="#b4a77f" stroke-opacity=".62" stroke-width="3"/>
    <rect x="551" y="395" width="72" height="17" rx="2" fill="#65665d"/>
    <rect x="477" y="423" width="185" height="11" rx="2" fill="#343a37" stroke="#888678"/>
    <text class="object-tag" x="545" y="250">电脑终端</text>
  </g>

  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：塔罗牌" data-souvenir-pickup="tarotCard"><title>塔罗牌 · 实验摘要旁</title><rect x="461" y="419" width="20" height="27" rx="2" fill="#bca77b" stroke="#e6d5ad"/><path d="M466 440L470 426L476 440ZM470 435H474" fill="none" stroke="#544936" stroke-width="1.4"/><rect x="457" y="416" width="28" height="34" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：胶带" data-souvenir-pickup="tapeRoll" data-world="inner"><title>柜顶深处露出一截灰边</title><circle cx="1080" cy="274" r="11" fill="#817965" stroke="#c0b99f" stroke-width="2"/><circle cx="1080" cy="274" r="4" fill="#343833" stroke="#aaa188"/><rect x="1065" y="258" width="30" height="32" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：猫薄荷球" data-souvenir-pickup="catnipBall"><title>猫薄荷球 · 办公椅下</title><circle cx="668" cy="575" r="12" fill="#70816b" stroke="#b0b590" stroke-width="2"/><path d="M663 567Q658 558 665 557Q672 560 668 567M672 570Q681 562 684 568Q682 575 672 575" fill="#91a27a" stroke="#414e43"/><rect x="650" y="553" width="38" height="38" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：墙上的香蕉" data-souvenir-pickup="wallBanana"><title>粘在墙上的香蕉 · 公告板上方</title><path d="M648 193Q664 211 689 192L685 202Q664 221 647 201Z" fill="#d3b94e" stroke="#5c5433" stroke-width="2"/><path d="M648 193L644 189M689 192L692 187" stroke="#514832" stroke-width="4"/><path d="M657 204L682 196" stroke="#ebe0a0" stroke-width="2" opacity=".7"/><rect x="641" y="184" width="58" height="44" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：兔子玩偶" data-souvenir-pickup="bunnyToy" data-world="inner"><title>桌脚旁有一块不太像阴影的形状</title><ellipse cx="805" cy="564" rx="11" ry="9" fill="#aaa38d" stroke="#d4cbb1"/><circle cx="805" cy="552" r="8" fill="#b8b09a" stroke="#d4cbb1"/><ellipse cx="801" cy="541" rx="3" ry="8" fill="#b8b09a" stroke="#d4cbb1"/><ellipse cx="809" cy="541" rx="3" ry="8" fill="#b8b09a" stroke="#d4cbb1"/><circle cx="802" cy="552" r="1" fill="#343530"/><circle cx="808" cy="552" r="1" fill="#343530"/><rect x="789" y="532" width="32" height="46" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：死掉的金鱼" data-souvenir-pickup="deadGoldfish" data-world="inner"><title>暗处的玻璃罐反了一点光</title><path d="M912 405L940 405L937 431Q926 438 914 431Z" fill="#91aaa1" fill-opacity=".22" stroke="#b2c3b2" stroke-width="2"/><ellipse cx="926" cy="405" rx="14" ry="3" fill="#b2c3b2" fill-opacity=".35" stroke="#b2c3b2"/><path d="M913 418Q925 407 936 418Q925 429 913 418ZM936 418L944 412V424Z" fill="#c78356" stroke="#e2b080" stroke-width="1.5"/><circle cx="919" cy="417" r="1.4" fill="#332f29"/><rect x="909" y="402" width="38" height="38" fill="transparent" pointer-events="all"/></g>

  <g opacity=".75"><path d="M48 598H1152" stroke="#d0c8ac" stroke-opacity=".09"/><path d="M48 646H1152" stroke="#d0c8ac" stroke-opacity=".07"/><text x="48" y="674" class="room-mark">LABORATORY  /  FIXED VIEW  /  NO. 001</text><text x="1033" y="674" class="room-mark">SECTOR A</text></g>
</svg>`;

const mobileScene = `
<svg class="lab-art-svg lab-art-mobile" viewBox="0 0 480 760" preserveAspectRatio="xMidYMid slice" role="group" aria-label="正视实验室插画，包含电脑终端、公告板和实验柜">
  <defs><pattern id="mobile-grid" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M64 0H0V64" fill="none" stroke="#d2d1bf" stroke-opacity=".075"/></pattern><linearGradient id="mobile-wall" x2="0" y2="1"><stop stop-color="#555951"/><stop offset="1" stop-color="#3c413e"/></linearGradient></defs>
  <rect width="480" height="760" fill="#171c1b"/><rect width="480" height="625" fill="url(#mobile-wall)"/><rect width="480" height="625" fill="url(#mobile-grid)"/><rect y="625" width="480" height="135" fill="#292d2a"/><path d="M0 625H480" stroke="#969688" stroke-opacity=".35"/>
  <rect x="52" y="45" width="98" height="12" fill="#252a28"/><rect x="59" y="48" width="84" height="6" fill="#d9d1b4"/>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="公告板：调查" data-lab-item="notice"><rect class="object-outline" x="84" y="149" width="312" height="154" fill="#333a37" stroke="#777c70" stroke-width="2"/><rect x="97" y="162" width="286" height="128" fill="#282f2c"/><g transform="rotate(-3 167 220)"><rect x="121" y="182" width="82" height="88" fill="#b8b49e"/><path d="M132 198H191M132 207H185M132 216H188M132 225H181" stroke="#64665d" stroke-width="2"/></g><g transform="rotate(3 289 219)"><rect x="247" y="181" width="104" height="86" fill="#a6a58e"/><path d="M260 198H336M260 207H330M260 216H335M260 225H322" stroke="#64665d" stroke-width="2"/></g><text class="object-tag" x="99" y="324">公告板</text></g>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="实验室门：调查" data-lab-item="door"><rect class="object-outline" x="18" y="354" width="74" height="218" fill="#292f2d" stroke="#848679" stroke-width="2"/><rect x="27" y="365" width="56" height="195" fill="#363c39"/><rect x="35" y="376" width="40" height="72" fill="#242a28"/><circle cx="74" cy="477" r="4" fill="#aaa58e"/><g class="inner-world-door" aria-hidden="true"><rect x="28" y="366" width="54" height="192" fill="#101a20"/><path d="M34 551V373H77V551" fill="none" stroke="#72a8b0" stroke-opacity=".62" stroke-width="2"/><path d="M40 535V390H71V535" fill="#17262b"/></g><g class="timeline-past-door" aria-hidden="true"><rect x="28" y="366" width="54" height="192" fill="#b5a374"/><path d="M34 551V373H77V551" fill="none" stroke="#e5d39a" stroke-width="2"/><circle cx="70" cy="477" r="3" fill="#c4d49a"/></g><g class="timeline-future-door" aria-hidden="true"><rect x="28" y="366" width="54" height="192" fill="#161918"/><path d="M34 551V373H77V551M42 380L64 419L53 456L73 499L59 550" fill="none" stroke="#858172" stroke-width="2.5"/><path d="M28 556L39 543L47 560L57 546L68 559L80 546V564H28Z" fill="#45473f"/></g><text class="object-tag" x="24" y="590">实验室门</text></g>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="实验柜：调查" data-lab-item="cabinet"><rect class="object-outline" x="386" y="365" width="76" height="180" fill="#383e3c" stroke="#85877b" stroke-width="2"/><rect x="393" y="373" width="62" height="49" fill="#696c62" stroke="#272d2a"/><rect x="393" y="429" width="62" height="49" fill="#5c6058" stroke="#272d2a"/><rect x="393" y="485" width="62" height="50" fill="#696c62" stroke="#272d2a"/><path d="M401 386H414V390H401M401 442H414V446H401M401 498H414V502H401" fill="#d0c6a5" opacity=".6"/><text class="object-tag" x="394" y="560">实验柜</text></g>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="照明开关：调查" data-lab-item="switch"><rect x="423" y="309" width="34" height="48" rx="2" fill="#333936" stroke="#999985" stroke-width="2"/><rect x="431" y="317" width="18" height="25" fill="#171d1b" stroke="#777b70"/><path d="M440 322V335" stroke="#d0c6a5" stroke-width="3"/><circle cx="440" cy="349" r="2" fill="#bd8068"/><text class="object-tag" x="402" y="379">照明开关</text></g>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="电脑终端：调查" data-lab-item="terminal"><rect x="130" y="394" width="220" height="154" rx="3" fill="#272d2b" stroke="#a19d89" stroke-width="3"/><rect x="143" y="407" width="194" height="119" fill="#0d1715"/><path d="M162 432H286M162 450H269M162 468H290M162 486H245" stroke="#71ad99" stroke-opacity=".76" stroke-width="4"/><rect x="200" y="551" width="80" height="18" fill="#65665d"/><rect x="100" y="571" width="280" height="16" fill="#746f60" stroke="#8b8676"/><rect x="122" y="587" width="16" height="92" fill="#363b38"/><rect x="342" y="587" width="16" height="92" fill="#363b38"/><text class="object-tag" x="188" y="381">电脑终端</text></g>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="实验摘要：调查" data-lab-item="papers"><rect x="18" y="584" width="76" height="20" fill="#ddd5bc" stroke="#777568" stroke-width="1.5" transform="rotate(-5 18 584)"/><rect x="26" y="594" width="70" height="16" fill="#c7c0a8" stroke="#777568" stroke-width="1.5" transform="rotate(3 26 594)"/><path d="M34 599H83M36 605H78" stroke="#77766b" stroke-width="2"/><rect x="75" y="594" width="12" height="8" fill="#9d6f5b" transform="rotate(3 75 594)"/><text class="object-tag" x="18" y="628">实验摘要</text></g>
  <g class="lab-interactive" tabindex="0" role="button" aria-label="采样工具包：调查并收取" data-lab-item="supplies"><rect x="385" y="568" width="52" height="55" fill="#645f51" stroke="#a39a7d"/><path d="M385 580H437M411 568V623" stroke="#827a64" stroke-width="3"/><text class="object-tag" x="370" y="644">采样工具包</text><rect x="366" y="548" width="108" height="110" fill="transparent" pointer-events="all" aria-hidden="true"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：塔罗牌" data-souvenir-pickup="tarotCard"><title>塔罗牌 · 实验桌旁</title><rect x="296" y="551" width="16" height="23" rx="2" fill="#bca77b" stroke="#e6d5ad"/><path d="M300 570L304 557L309 570ZM304 566H307" fill="none" stroke="#544936" stroke-width="1.2"/><rect x="291" y="546" width="26" height="34" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：胶带" data-souvenir-pickup="tapeRoll" data-world="inner"><title>柜顶深处露出一截灰边</title><circle cx="448" cy="357" r="9" fill="#817965" stroke="#c0b99f" stroke-width="2"/><circle cx="448" cy="357" r="3.5" fill="#343833" stroke="#aaa188"/><rect x="434" y="343" width="28" height="28" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：猫薄荷球" data-souvenir-pickup="catnipBall"><title>猫薄荷球 · 实验室地面</title><circle cx="100" cy="647" r="11" fill="#70816b" stroke="#b0b590" stroke-width="2"/><path d="M96 639Q91 632 97 631Q104 634 100 640M104 642Q112 635 115 641Q112 647 104 647" fill="#91a27a" stroke="#414e43"/><rect x="84" y="631" width="38" height="36" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：墙上的香蕉" data-souvenir-pickup="wallBanana"><title>粘在墙上的香蕉 · 墙角</title><path d="M264 190Q277 205 296 190L293 198Q278 214 263 197Z" fill="#d3b94e" stroke="#5c5433" stroke-width="2"/><path d="M264 190L261 186M296 190L299 185" stroke="#514832" stroke-width="3"/><rect x="257" y="181" width="48" height="38" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：兔子玩偶" data-souvenir-pickup="bunnyToy" data-world="inner"><title>桌脚旁有一块不太像阴影的形状</title><ellipse cx="353" cy="642" rx="10" ry="8" fill="#aaa38d" stroke="#d4cbb1"/><circle cx="353" cy="631" r="7" fill="#b8b09a" stroke="#d4cbb1"/><ellipse cx="350" cy="621" rx="2.5" ry="7" fill="#b8b09a" stroke="#d4cbb1"/><ellipse cx="357" cy="621" rx="2.5" ry="7" fill="#b8b09a" stroke="#d4cbb1"/><circle cx="351" cy="631" r="1" fill="#343530"/><circle cx="355" cy="631" r="1" fill="#343530"/><rect x="339" y="612" width="29" height="42" fill="transparent" pointer-events="all"/></g>
  <g class="souvenir-pickup" tabindex="0" role="button" aria-label="检查隐藏物件：死掉的金鱼" data-souvenir-pickup="deadGoldfish" data-world="inner"><title>暗处的玻璃罐反了一点光</title><path d="M399 544L425 544L422 566Q412 573 401 566Z" fill="#91aaa1" fill-opacity=".22" stroke="#b2c3b2" stroke-width="2"/><ellipse cx="412" cy="544" rx="13" ry="3" fill="#b2c3b2" fill-opacity=".35" stroke="#b2c3b2"/><path d="M400 557Q410 548 420 557Q410 566 400 557ZM420 557L427 552V562Z" fill="#c78356" stroke="#e2b080"/><circle cx="405" cy="556" r="1.2" fill="#332f29"/><rect x="397" y="542" width="34" height="34" fill="transparent" pointer-events="all"/></g>
  <text x="20" y="733" class="room-mark">LABORATORY / NO. 001</text>
</svg>`;

export function createLabIllustration(container) {
  let lab;
  let disposed = false;
  const removeCollectedPickups = () => {
    container.querySelectorAll('[data-souvenir-pickup]').forEach((pickup) => {
      if (hasSouvenir(pickup.dataset.souvenirPickup)) pickup.remove();
    });
  };
  const showFallback = (error) => {
    console.warn('3D laboratory unavailable', error);
    container.classList.remove('lab3d');
    container.innerHTML = desktopScene + mobileScene;
    document.querySelector('.scene-instruction span:last-child').textContent = '点击物品进行调查';
    removeCollectedPickups();
  };
  // Three.js and the lab scene load as a separate chunk so the start screen is not blocked by them.
  import('../scenes/lab.js')
    .then(({ createLabScene }) => {
      if (disposed) return;
      try {
        lab = createLabScene(container, items);
        removeCollectedPickups();
      } catch (error) {
        showFallback(error);
      }
    })
    .catch((error) => {
      if (!disposed) showFallback(error);
    });
  const onClick = (event) => {
    const souvenir = event.target.closest('[data-souvenir-pickup]');
    if (souvenir) {
      if (hasSouvenir(souvenir.dataset.souvenirPickup)) {
        souvenir.remove();
        return;
      }
      const inInnerWorld = document.body.classList.contains('in-inner-world');
      if ((souvenir.dataset.world === 'inner') !== inInnerWorld) return;
      window.dispatchEvent(new CustomEvent('archive:souvenir-found', { detail: { id: souvenir.dataset.souvenirPickup } }));
      return;
    }
    const target = event.target.closest('[data-lab-item]');
    if (!target) return;
    const id = target.dataset.labItem;
    const item = items[id];
    const periodDescription = timeDescriptions[getTimePeriod()]?.[id];
    const description = periodDescription ?? (document.body.classList.contains('in-inner-world') ? innerDescriptions[id] : item.description);
    window.dispatchEvent(new CustomEvent('lab:inspect', { detail: { id, ...item, description } }));
  };
  const onKeyDown = (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-lab-item], [data-souvenir-pickup]')) {
      event.preventDefault();
      event.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  };
  const onSouvenirUpdated = (event) => {
    container.querySelectorAll('[data-souvenir-pickup]').forEach((pickup) => {
      if (pickup.dataset.souvenirPickup === event.detail?.souvenir?.id) pickup.classList.add('is-collected');
    });
  };
  container.addEventListener('click', onClick);
  container.addEventListener('keydown', onKeyDown);
  window.addEventListener('archive:souvenir-updated', onSouvenirUpdated);
  return {
    dispose() {
      disposed = true;
      lab?.dispose();
      container.removeEventListener('click', onClick);
      container.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('archive:souvenir-updated', onSouvenirUpdated);
      container.replaceChildren();
    },
  };
}
