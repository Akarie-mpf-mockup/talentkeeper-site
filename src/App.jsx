import { useState, useEffect, useRef } from 'react';
import { homeHero } from './data/homeHero';
import { voices, voicesHubHref } from './data/voices';
import { companyCases } from './data/companyCases';

/* ── スクロール表示フック ── */
function useInView(threshold = 0.12) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
}

/* ── 写真（public/images に WebP 3サイズを生成済み） ── */
function Photo({ name, alt, className = '', sizes = '100vw', priority = false, style }) {
  const url = w => `/images/${name}-${w}.webp`;
  return (
    <img
      src={url(1000)}
      srcSet={`${url(600)} 600w, ${url(1000)} 1000w, ${url(1600)} 1600w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
      style={style}
    />
  );
}

/* ── フェードイン ラッパー ── */
function Reveal({ children, delay = 0, from = 'bottom', className = '' }) {
  const [ref, inView] = useInView();
  const transforms = { bottom: 'translateY(40px)', left: 'translateX(-40px)', right: 'translateX(40px)' };
  return (
    <div ref={ref} className={`reveal ${className}`} data-reveal-from={from} style={{
      transition: `opacity 0.7s ease ${delay}s, transform 0.7s ease ${delay}s`,
      opacity: inView ? 1 : 0,
      '--reveal-transform': inView ? 'none' : (transforms[from] || transforms.bottom),
    }}>
      {children}
    </div>
  );
}

/* ── メインコンポーネント ── */
export default function TalentKeeperLandingPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [formData, setFormData] = useState({ company: '', name: '', email: '', size: '', message: '', requestType: window.location.hash === '#consultation' ? '導入相談' : '資料請求' });
  const [formStatus, setFormStatus] = useState('idle'); // idle | sending | sent | error

  const navLinks = [["特長と機能", "/features/"], ["導入事例", "/case/"], ["働く人の声", "/voices/"], ["お役立ち記事", "/column/"], ["お問い合わせ", "#consultation"]];

  useEffect(() => {
    const syncContactType = () => {
      if (['#contact', '#consultation'].includes(window.location.hash)) {
        setFormData(prev => ({ ...prev, requestType: window.location.hash === '#consultation' ? '導入相談' : '資料請求' }));
        setFormStatus('idle');
      }
    };
    window.addEventListener('hashchange', syncContactType);
    return () => window.removeEventListener('hashchange', syncContactType);
  }, []);

  const selectContactType = requestType => {
    setFormData(prev => ({ ...prev, requestType }));
    setFormStatus('idle');
    setMobileOpen(false);
  };

  const handleNavLink = href => {
    if (href === '#consultation') selectContactType('導入相談');
    else setMobileOpen(false);
  };

  const handleFormChange = e => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleFormSubmit = async e => {
    e.preventDefault();
    setFormStatus('sending');
    try {
      // Formspree: https://formspree.io でアカウント作成後、FORM_ID を差し替えてください
      const res = await fetch('https://formspree.io/f/xdapojqn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...formData, _subject: `【TalentKeeper／${formData.requestType}】${formData.company} ${formData.name}様よりお問い合わせ` }),
      });
      setFormStatus(res.ok ? 'sent' : 'error');
      if (res.ok) {
        // Only successful acceptance is a lead; never send entered personal data.
        try {
          window.gtag?.('event', 'generate_lead', {
            request_type: formData.requestType === '導入相談' ? 'consultation' : 'document_request',
          });
        } catch { /* Analytics must not affect the accepted form's success state. */ }
      }
    } catch {
      setFormStatus('error');
    }
  };

  const C = {
    // ライト（ナビ・ヒーロー）: ロゴ地色のクリーム
    nav:       "#fdf5e8",
    // ダーク（コンタクト・フッター・動画用）: ブランドネイビー系
    darkBg:    "#081a3c",
    darkCard:  "#0f2a5a",
    cardDark:  "#0b2351",
    text:      "#f7f2e8",
    textMuted: "#a9b7cf",
    textDim:   "#8496b3",
    border:    "rgba(253,245,232,0.12)",

    // ライト（コンテンツセクション）
    bg:        "#ffffff",
    bgAlt:     "#fdf5e8",   // クリーム
    card:      "#ffffff",
    lt:        "#101c33",
    ltMuted:   "#475569",
    ltDim:     "#8a93a5",
    ltBorder:  "rgba(11,35,81,0.12)",

    // ブランド（ロゴ実測値）: ネイビー #0b2351 / オレンジ #fe7b01 / クリーム #fdf5e8
    accent:    "#123566",   // ラベル・見出し下線・タグなど編集アクセント
    accentDeep:"#0b2351",   // ロゴのネイビー（バッジ・強い面）
    cta:       "#fe7b01",   // CTA ボタン専用（ロゴの扉のオレンジ）
    ctaLight:  "#ff9633",
    accentRed: "#dc2626",   // フォーム必須 * とエラーのみ使用
  };

  const plans = [
    {
      name: "スタンダード", nameEn: "STANDARD",
      maxFollow: "30名まで",
      guideline: "毎月5名入社 × 6ヶ月フォロー",
      slots: "月最大 5枠",
      target: "中小企業・成長期スタートアップ",
    },
    {
      name: "プレミアム", nameEn: "PREMIUM",
      maxFollow: "60名まで",
      guideline: "毎月10名入社 × 6ヶ月フォロー",
      slots: "月最大 10枠",
      target: "中堅企業・大規模採用企業",
      recommended: true,
    },
    {
      name: "エンタープライズ", nameEn: "ENTERPRISE",
      maxFollow: "61名以上・上限なし",
      guideline: "規模・体制に応じて設計",
      slots: "カスタム（上限なし）",
      target: "大企業・多拠点展開企業",
      enterprise: true,
    },
  ];

  const featureMatrix = [
    { label: "AIチャットボット（24h対応）",  basic: true,       premium: true,       enterprise: "ご相談" },
    { label: "事務局モニタリング",            basic: true,       premium: true,       enterprise: "ご相談" },
    { label: "月次レポート",                  basic: true,       premium: true,       enterprise: "ご相談" },
    { label: "最大同時フォロー人数",          basic: "30名",     premium: "60名",     enterprise: "ご相談" },
    { label: "お悩み面談 相談枠",            basic: "月5枠",    premium: "月10枠",   enterprise: "ご相談" },
    { label: "専任担当者",                    basic: false,      premium: false,      enterprise: "ご相談" },
    { label: "推奨企業規模",                  basic: "中小企業", premium: "中堅企業", enterprise: "ご相談" },
  ];

  return (
      <div style={{ background: C.bg, color: C.lt }} className="min-h-screen">

        {/* ─── Navigation ─── */}
        <nav style={{ background: C.nav, borderBottom: `1px solid ${C.ltBorder}` }} className="sticky top-0 z-50">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-3 sm:px-6 lg:px-12 lg:py-5">
            {/* ロゴ */}
            <a href="#" className="flex items-center" onClick={() => setMobileOpen(false)} aria-label="TalentKeeper ホーム">
              <img src="/images/logo/tk-lockup.png" alt="TalentKeeper" width="900" height="269"
                className="h-9 w-auto lg:h-11" />
            </a>

            {/* PC ナビ */}
            <div className="hidden items-center gap-8 md:flex">
              {navLinks.map(([label, href]) => (
                <a key={label} href={href} className="text-xs font-medium tracking-[0.12em] transition"
                  onClick={() => handleNavLink(href)}
                  style={{ color: C.ltMuted }}
                  onMouseOver={e => e.target.style.color = C.accent}
                  onMouseOut={e => e.target.style.color = C.ltMuted}>
                  {label}
                </a>
              ))}
            </div>

            {/* PC CTA */}
            <a href="#contact" onClick={() => selectContactType('資料請求')} className="order-3 inline-flex shrink-0 rounded-full px-4 md:px-6 py-2.5 text-base font-bold text-white transition hover:opacity-80"
              style={{ background: C.cta }}>
              資料請求
            </a>

            {/* モバイル ハンバーガー */}
            <button className="order-2 ml-auto mr-2 md:hidden flex flex-col gap-1.5 p-2" onClick={() => setMobileOpen(o => !o)}
              aria-label="メニュー" aria-expanded={mobileOpen} aria-controls="mobile-navigation">
              <span className="block h-0.5 w-6 rounded transition-all"
                style={{ background: C.lt, transform: mobileOpen ? 'translateY(8px) rotate(45deg)' : 'none' }} />
              <span className="block h-0.5 w-6 rounded transition-all"
                style={{ background: C.lt, opacity: mobileOpen ? 0 : 1 }} />
              <span className="block h-0.5 w-6 rounded transition-all"
                style={{ background: C.lt, transform: mobileOpen ? 'translateY(-8px) rotate(-45deg)' : 'none' }} />
            </button>
          </div>

          {/* モバイル ドロワー */}
          <div id="mobile-navigation" inert={!mobileOpen} className="md:hidden overflow-hidden transition-all duration-300"
            style={{ maxHeight: mobileOpen ? '400px' : '0', borderTop: mobileOpen ? `1px solid ${C.ltBorder}` : 'none' }}>
            <div className="flex flex-col px-6 py-6 gap-2" style={{ background: C.nav }}>
              {navLinks.map(([label, href]) => (
                <a key={label} href={href}
                  className="rounded-xl px-4 py-3 text-sm font-semibold tracking-[0.08em] transition hover:opacity-80"
                  style={{ color: C.ltMuted, background: "rgba(0,0,0,0.04)" }}
                  onClick={() => handleNavLink(href)}>
                  {label}
                </a>
              ))}
              <a href="#contact" onClick={() => selectContactType('資料請求')}
                className="mt-2 rounded-full px-6 py-3 text-base font-bold text-white text-center transition hover:opacity-80"
                style={{ background: C.cta }}>
                資料を請求する
              </a>
            </div>
          </div>
        </nav>

        {/* ─── Hero ─── */}
        <section className="home-hero" style={{ background: C.nav, position: 'relative', overflow: 'hidden' }}>
          <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-14 lg:px-12 lg:py-16">
            <div className="grid items-center gap-16 lg:grid-cols-2">
              <div>
                <h1 className="inline-flex items-center gap-2 rounded-full border border-[#0b23512e] bg-[#0b23510f] px-4 py-2 text-sm font-bold text-[#123566]">
                  <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#123566]" />{homeHero.heading}
                </h1>
                <p className="hero-industries mt-3 text-sm font-bold text-slate-600">{homeHero.industries}</p>
                <p className="hero-catch serif mt-3 text-5xl font-bold leading-snug sm:text-6xl lg:text-[3.6rem]">{homeHero.catchphrase.map(phrase => <span className="inline-block" key={phrase}>{phrase}</span>)}</p>
                <p className="mt-4 text-lg font-bold text-[#123566] sm:text-xl">{homeHero.subheading}</p>
                <p className="mt-3 max-w-lg leading-relaxed text-slate-600 sm:text-lg">{homeHero.description}</p>
                <div className="hero-actions mt-5 flex flex-wrap gap-3">
                  <a href="#contact" onClick={() => selectContactType('資料請求')}
                    className="rounded-full px-5 py-3 font-bold text-[#101c33] shadow-sm" style={{ background: C.cta }}>
                    {homeHero.requestLabel}
                  </a>
                  <a href="/case/" className="rounded-full border border-slate-400 px-5 py-3 font-bold">{homeHero.casesLabel}</a>
                </div>
                <dl className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-300 pt-4 sm:mt-10">
                  {homeHero.figures.map(([value, label]) => (
                    <div key={label} className="flex flex-col-reverse items-start">
                      <dt className="text-xs font-bold text-slate-600 sm:text-sm">{label}</dt>
                      <dd className="serif text-2xl font-bold text-[#123566] sm:text-3xl">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* ヒーロー写真 */}
              <Reveal from="right" delay={0.2}>
                <div className="relative">
                  <div className="overflow-hidden rounded-3xl" style={{ boxShadow: "0 30px 70px rgba(11,35,81,0.18)" }}>
                    <Photo name="hero-greeting" priority sizes="(min-width: 1024px) 46vw, 92vw"
                      alt="施設の廊下で、主任が新入社員に声をかけている様子"
                      className="block w-full object-cover"
                      style={{ aspectRatio: "4 / 3" }} />
                  </div>

                  <p className="mt-4 text-right text-[11px]" style={{ color: C.ltDim }}>※写真はイメージです</p>
                </div>
              </Reveal>
            </div>
          </div>

        </section>


        <section id="story" className="py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <h2 className="serif max-w-4xl text-3xl font-bold sm:text-4xl">入社3ヶ月・半年の早期離職を防ぐ、入社後フォロー</h2>
            <p className="mt-5">入社後フォローを継続的にサポートし、スタッフが自律的に定着できる環境づくりを支援します。</p>
            <p>100人以上のヒアリングが、このサービスの土台です。新入社員が定着する職場には、共通の仕組みがあります。三層サポート体制と24時間対応で、早期離職を未然に防ぎます。</p>
            <div className="mt-8 grid gap-10 lg:grid-cols-2">
              <div>
                <h3 className="serif text-2xl font-bold">入社後のフォローを継続して行う</h3>
                <p className="mt-2">何に困っているのかが分かっていれば、配置・教育ペース・勤務体制を早い段階で調整できます。</p>
                <h3 className="serif mt-6 text-2xl font-bold">夜間・休日の不安も24時間受け止める社外窓口</h3>
                <p className="mt-2">上司でも人事でもない外部の窓口だから、書ける本音があります。AIチャットボットが夜でも受け止めます。</p>
                <h3 className="serif mt-6 text-2xl font-bold">「大丈夫です」の裏側で、起きていること</h3>
                <p className="mt-2">早期離職は、ある日突然決まるわけではありません。入社から定着までの間に、会社側から見えにくい時間があります。</p>
                <a className="mt-4 inline-block font-bold underline" href="/features/">入社後フォローの流れを詳しく見る →</a>
              </div>
              <div>
                  <div className="mt-8 max-w-xl rounded-2xl p-6"
                    style={{ background: C.card, border: `1px solid ${C.ltBorder}`, boxShadow: "0 20px 50px rgba(11,35,81,0.14)" }}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[11px] font-semibold tracking-[0.22em] uppercase" style={{ color: C.accent }}>実態データ</p>
                      <p className="text-[11px] font-semibold" style={{ color: C.ltDim }}>パーソル総合研究所 ほか</p>
                    </div>
                    <div className="mt-5 space-y-4">
                      {[
                        { label: "入社後1年で未解決の不安を抱える割合", value: "60.6", unit: "%" },
                        { label: "不安がピークを迎えるタイミング", value: "入社1", unit: "ヶ月" },
                        { label: "早期離職の採用コストロス倍率", value: "約3", unit: "倍" },
                      ].map((st, i) => (
                        <div key={st.label} className="flex items-baseline gap-4">
                          <span className="text-[11px] font-semibold tabular-nums" style={{ color: C.ltDim, minWidth: '1.4em' }}>0{i + 1}</span>
                          <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4">
                            <span className="flex items-baseline gap-1">
                              <span className="serif text-4xl font-bold leading-none" style={{ color: C.accentDeep }}>{st.value}</span>
                              <span className="serif text-base font-bold" style={{ color: C.accentDeep }}>{st.unit}</span>
                            </span>
                            <p className="text-[13px] leading-6" style={{ color: C.ltMuted }}>{st.label}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="bg-[#fdf5e8] py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <h2 className="serif max-w-4xl text-3xl font-bold sm:text-4xl">離職の予兆を早期に把握し、経営者・人事が動ける情報に</h2>
            <p className="mt-5">離職予兆を早期に把握し、辞める前に手を打てる状態をつくります。</p>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="serif text-2xl font-bold">離職予兆の見える化</h3>
                <p className="mt-2">専門スタッフが内容を確認し、秘匿性に配慮したうえで、会社側が動くべき論点として共有します。</p>
              </div>
              <div>
                <h3 className="serif text-2xl font-bold">3層のサポート体制</h3>
                <p className="mt-2">AIチャットボット・事務局ウォッチ・専門家相談の三層で、24時間365日、声を受け止めます。</p>
              </div>
            </div>
            <h3 className="serif mt-6 text-2xl font-bold">三層サポート体制で漏れなく支える</h3>
            <p className="mt-2">AIと人のハイブリッドで、未解決の課題を早期発見します。</p>
            <a className="mt-4 inline-block font-bold underline" href="/features/#support">3層の支援内容を詳しく見る →</a>
          </div>
        </section>

        {/* ─── 動画（管理者向け93s / 従業員向け43s） ─── */}
        <section id="movie" style={{ background: C.darkBg }} className="py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <Reveal>
              <div className="mb-14 max-w-3xl">
                <p className="text-xs font-semibold tracking-[0.22em] uppercase" style={{ color: C.ctaLight }}>MOVIE</p>
                <h3 className="serif mt-4 text-4xl font-bold leading-snug lg:text-5xl" style={{ color: C.text }}>
                  90秒で、全体像がわかります
                </h3>
                <p className="mt-5 text-base leading-8" style={{ color: C.textMuted }}>
                  導入を検討する方向けと、実際に使う従業員向けの2本をご用意しています。社内共有にもそのままお使いいただけます。
                </p>
              </div>
            </Reveal>

            <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
              {[
                { file: "tk-admin-93s", label: "検討中の方へ", title: "タレントキーパー 管理者向け", time: "1分33秒", main: true },
                { file: "tk-staff-43s", label: "導入後の社内案内に", title: "スタッフサポート 従業員向け", time: "43秒" },
              ].map(v => (
                <Reveal key={v.file} delay={v.main ? 0 : 0.1}>
                  <div className="overflow-hidden rounded-2xl" style={{ background: C.cardDark, border: `1px solid ${C.border}` }}>
                    <video controls preload="none" playsInline className="block w-full"
                      poster={`/video/${v.file}-poster.jpg`} style={{ aspectRatio: "16 / 9", background: "#000" }}>
                      <source src={`/video/${v.file}.mp4`} type="video/mp4" />
                      お使いのブラウザは動画の再生に対応していません。
                    </video>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.16em]" style={{ color: C.ctaLight }}>{v.label}</p>
                        <p className="serif mt-1 text-lg font-bold" style={{ color: C.text }}>{v.title}</p>
                      </div>
                      <span className="text-xs font-semibold tabular-nums" style={{ color: C.textDim }}>{v.time}</span>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>


        {/* ─── 競合比較 ─── */}
        <section style={{ background: C.bgAlt }} className="py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <Reveal>
              <p className="text-xs font-semibold tracking-[0.22em] uppercase" style={{ color: C.accent }}>WHY US</p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <h3 className="serif text-4xl font-bold lg:text-5xl" style={{ color: C.lt }}>
                  他の手段と、<br />何が違うのか
                </h3>
                <p className="max-w-sm text-base sm:text-right" style={{ color: C.ltMuted }}>
                  夜間の不安もAIが受け止め、専門スタッフがフォローにつなげます
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-12 overflow-x-auto rounded-xl" style={{ border: `1px solid ${C.ltBorder}` }}>
                <table className="w-full text-sm min-w-[640px]">
                  <thead>
                    <tr style={{ background: C.bg }}>
                      <th className="p-5 text-left font-bold" style={{ color: C.ltDim, width: "24%" }}>手段</th>
                      {[
                        ["24時間受付", "夜間・休日の相談"],
                        ["本音が出やすい", "心理的安全性"],
                        ["個別対応", "一人ひとりに寄り添う"],
                        ["継続フォロー", "解決まで伴走"],
                      ].map(([label, sub]) => (
                        <th key={label} className="p-5 text-center font-bold" style={{ color: C.ltDim }}>
                          <div>{label}</div>
                          <div className="text-xs font-bold mt-0.5" style={{ color: C.ltDim }}>{sub}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        name: "メンタル相談\n（産業医）",
                        vals: ["×", "×", "△", "△"],
                        note: "予約制・敷居が高く「今すぐ」の悩みに対応できない",
                        tk: false,
                      },
                      {
                        name: "内部通報\n（弁護士）",
                        vals: ["×", "×", "△", "×"],
                        note: "重大不正向け。日常の離職予兆には心理的ハードルが高すぎる",
                        tk: false,
                      },
                      {
                        name: "アンケート・\n適性検査",
                        vals: ["×", "△", "×", "△"],
                        note: "広く浅い定点観測。入社後のリアルタイム対応は不可",
                        tk: false,
                      },
                      {
                        name: "人事窓口・\n社員対応",
                        vals: ["△", "△", "△", "△"],
                        note: "評価者への遠慮で本音が出にくい。リソース限界もある",
                        tk: false,
                      },
                      {
                        name: "TalentKeeper®",
                        vals: ["◎", "◎", "◎", "◎"],
                        note: "AIが24時間相談を受付。専門スタッフが確認し、必要な対応につなげます",
                        tk: true,
                      },
                    ].map((row, i) => (
                      <tr key={i} style={{
                        background: row.tk ? C.accent : i % 2 === 0 ? C.card : C.bg,
                        borderTop: `1px solid ${row.tk ? "rgba(255,255,255,0.15)" : C.ltBorder}`,
                      }}>
                        <td className="p-5">
                          <div className="font-bold text-sm whitespace-pre-line"
                            style={{ color: row.tk ? "white" : C.lt }}>
                            {row.name}
                          </div>
                          <div className="mt-1 text-xs leading-5"
                            style={{ color: row.tk ? "rgba(255,255,255,0.75)" : C.ltDim }}>
                            {row.note}
                          </div>
                        </td>
                        {row.vals.map((v, j) => (
                          <td key={j} className="p-5 text-center">
                            <span className="text-lg font-bold" style={{
                              color: row.tk
                                ? "white"
                                : v === "◎" ? C.accent
                                : v === "○" ? C.accent
                                : v === "△" ? C.ltDim
                                : "#c4b5a0",
                            }}>
                              {v}
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal>

            {/* KEY TAKEAWAY */}
            <Reveal delay={0.15}>
              <div className="mt-8 rounded-xl p-6 flex items-start gap-4"
                style={{ background: "#f8fafc", border: `1px solid ${C.ltBorder}` }}>
                <div className="shrink-0 mt-1 w-0.5 h-12 rounded-full" style={{ background: C.accent }} />
                <p className="text-base leading-8" style={{ color: C.ltMuted }}>
                  <strong style={{ color: C.lt }}>AIチャットが24時間365日、従業員の相談を受け付けます。</strong>
                  専門スタッフが相談内容を確認し、必要に応じて専門家相談や企業側の対応につなげます。従業員の相談は7〜8割が営業時間外に発生します。
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ─── Case Studies ─── */}
        <section style={{ background: C.bg }} className="py-28" id="cases">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <Reveal>
              <p className="text-xs font-semibold tracking-[0.22em] uppercase" style={{ color: C.accent }}>CASE STUDIES</p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <h2 className="serif text-4xl font-bold lg:text-5xl" style={{ color: C.lt }}>
                  介護・医療・小売など、さまざまな業種の導入事例
                </h2>
                <p className="max-w-sm text-base sm:text-right" style={{ color: C.ltMuted }}>
                  従業員の声をどう拾い、どのような対応につなげているのか。導入企業の具体的な取り組みをご紹介します。
                </p>
              </div>
            </Reveal>

            <h3 className="serif mt-10 text-2xl font-bold">導入企業に聞く、現場の声とフォローの実践</h3>
            <a className="mt-3 inline-block font-bold underline" href="/case/">導入事例一覧を見る →</a>
            <div className="mt-6 grid gap-6 md:grid-cols-2" data-company-cases>
              {companyCases.map((c, i) => (
                <Reveal key={c.href} delay={i * 0.1} className="h-full">
                  <a href={c.href} className={`company-story company-story--${c.brand}`}>
                    <div className="company-story-brand">
                      <div className="company-story-meta">
                        <span>{c.category}</span>
                        <span>導入事例 {String(i + 1).padStart(2, '0')}</span>
                      </div>
                      <div className="company-story-logo">
                        <img src={c.logo} alt={`${c.company}のロゴ`} width="320" height="172"
                          loading="lazy" decoding="async" />
                      </div>
                      <p className="company-story-name">{c.company}</p>
                    </div>
                    <div className="company-story-content">
                      <h3 className="company-story-title">{c.title.split('、').map((line, index, lines) => (
                        <span key={index} className="block">{line}{index < lines.length - 1 ? '、' : ''}</span>
                      ))}</h3>
                      <p className="company-story-summary">{c.summary}</p>
                      <div className="company-story-point">
                        <span>取り組みのポイント</span>
                        <p>{c.point}</p>
                      </div>
                      <div className="company-story-link">
                        <span>導入事例を読む</span><span className="company-story-arrow" aria-hidden="true">↗</span>
                      </div>
                    </div>
                  </a>
                </Reveal>
              ))}
            </div>

            <Reveal>
              <h3 className="serif mt-16 text-2xl font-bold" style={{ color: C.lt }}>匿名でご紹介する導入事例</h3>
            </Reveal>

            <div className="mt-14 grid gap-6 md:grid-cols-2">
              {[
                {
                  id: "CASE 01", company: "G社", industry: "介護施設（複数拠点）",
                  meta: "従業員 約80名 ／ 導入3ヶ月目",
                  before: "新人が早期退職し採用コストが重荷に。離職の兆候が見えず、事後対応のみ。「平気そうに見えて実は不安はある」という本音が言えない環境。",
                  action: "チャット相談（約20分）で気軽に相談できる環境を提供。体力的負担や人間関係の違和感を早期キャッチ。",
                  result: "初年度離職率 3%改善",
                  resultSub: "1名あたり30万円のコスト削減",
                },
                {
                  id: "CASE 02", company: "N社", industry: "小売業（店舗複数）",
                  meta: "従業員 約150名 ／ 導入2ヶ月目",
                  before: "事業所内で退職まで完結し、本音が見えない。「退職希望」が実は「異動希望」だったことに気づけない状態。",
                  action: "第三者窓口による本音の収集。短期・中期・長期の段階的アクション計画を策定。",
                  result: "退職を未然に回避",
                  resultSub: "前向きな異動希望を実現",
                },
                {
                  id: "CASE 03", company: "K社", industry: "医療・介護施設",
                  meta: "従業員 約120名 ／ 導入4ヶ月目",
                  before: "現場の声が経営層に届かず判断が遅れる。ルール違反の常態化が不満の温床に。愚痴と重要な意見の区別がつかない。",
                  action: "正直な意見の収集と適切な取捨選択。現場運用のグレーゾーンを可視化し、ルール統一を実現。",
                  result: "機会ロス大幅減少",
                  resultSub: "経営判断のスピードが向上",
                },
                {
                  id: "CASE 04", company: "S社", industry: "スタートアップ",
                  meta: "従業員 約30名 ／ 導入1ヶ月目",
                  before: "限られた人員で新人フォローが困難。月20時間以上の残業が常態化し、「家族との時間を確保したい」という本音が言えない。",
                  action: "事業所外の相談窓口を設置。ハラスメント疑いを本社へエスカレーション。段階的な対応を実施。",
                  result: "「もっと頑張りたい」",
                  resultSub: "モチベーション向上・定着実現",
                },
              ].map((c, i) => (
                <Reveal key={c.id} delay={i * 0.1}>
                  <div className="rounded-xl p-8 h-full flex flex-col"
                    style={{ background: C.card, border: `1px solid ${C.ltBorder}` }}>
                    {/* ヘッダー */}
                    <div className="pb-5 mb-5 border-b" style={{ borderColor: C.ltBorder }}>
                      <span className="text-xs font-semibold tracking-[0.22em]" style={{ color: C.ltDim }}>{c.id}</span>
                      <h3 className="serif mt-2 text-2xl font-bold" style={{ color: C.lt }}>{c.company}</h3>
                      <p className="mt-1 text-sm" style={{ color: C.ltMuted }}>{c.industry}</p>
                      <p className="mt-0.5 text-xs" style={{ color: C.ltDim }}>{c.meta}</p>
                    </div>

                    {/* Before */}
                    <div className="mb-5">
                      <p className="text-[10px] font-semibold tracking-[0.22em] mb-2" style={{ color: C.ltDim }}>BEFORE</p>
                      <p className="text-sm leading-7" style={{ color: C.ltMuted }}>{c.before}</p>
                    </div>

                    {/* Action */}
                    <div className="mb-6">
                      <p className="text-[10px] font-semibold tracking-[0.22em] mb-2" style={{ color: C.ltDim }}>ACTION</p>
                      <p className="text-sm leading-7" style={{ color: C.ltMuted }}>{c.action}</p>
                    </div>

                    {/* Result */}
                    <div className="mt-auto pt-5 border-t" style={{ borderColor: C.ltBorder }}>
                      <p className="text-[10px] font-semibold tracking-[0.22em] mb-2" style={{ color: C.accent }}>RESULT</p>
                      <p className="serif text-2xl font-bold" style={{ color: C.lt }}>{c.result}</p>
                      <p className="mt-1 text-sm" style={{ color: C.ltMuted }}>{c.resultSub}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            {/* 声 — 3つだけ */}
            <Reveal delay={0.1}>
              <div className="mt-12 grid gap-4 md:grid-cols-3">
                {[
                  { text: "めっちゃこれいいです。チャットの形で話ができるので。自然と話せます", role: "IT カスタマーサクセス職" },
                  { text: "社内の人か、社外の人が選べるのがいいです。第三者に判断してもらいたい時があります", role: "不動産 営業職" },
                  { text: "このシステムを導入しているだけで、会社が従業員を大切にしている思いを感じます", role: "元 介護職" },
                ].map((v, i) => (
                  <div key={i} className="rounded-xl p-5 flex flex-col gap-3"
                    style={{ background: C.card, border: `1px solid ${C.ltBorder}` }}>
                    <p className="text-sm leading-7" style={{ color: C.ltMuted }}>「{v.text}」</p>
                    <p className="text-xs font-bold" style={{ color: C.ltDim }}>— {v.role}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ─── 従業員の声（ハブ記事・個別記事への導線） ─── */}
        <section id="voices" style={{ background: C.bgAlt }} className="py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <Reveal>
              <div className="relative mb-12 overflow-hidden rounded-3xl">
                <Photo name="voices-newcomer" alt="施設の廊下に立つ入社まもない従業員"
                  sizes="(min-width: 1024px) 90vw, 100vw"
                  className="block w-full object-cover"
                  style={{ aspectRatio: "16 / 7", minHeight: 250 }} />
                <div className="absolute inset-0"
                  style={{ background: `linear-gradient(100deg, rgba(11,35,81,0.94) 0%, rgba(11,35,81,0.82) 42%, rgba(11,35,81,0.12) 100%)` }} />
                <div className="absolute inset-0 flex flex-col justify-center px-7 py-8 sm:px-12 lg:px-14">
                  <p className="text-xs font-semibold tracking-[0.22em] uppercase" style={{ color: C.ctaLight }}>VOICES</p>
                  <h2 className="serif mt-4 max-w-2xl text-3xl font-bold leading-snug sm:text-4xl lg:text-5xl" style={{ color: C.text }}>
                    働く人の声
                  </h2>
                  <h3 className="mt-2 font-bold text-white">従業員から実際に寄せられた声</h3>
                  <p className="mt-3 max-w-md text-sm leading-7 sm:text-base sm:leading-8" style={{ color: "rgba(247,242,232,0.86)" }}>
                    あなたの会社では、こうした声を拾えていますか？<br className="hidden sm:block" />
                    いずれも退職の申し出より前に寄せられた相談です。
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {voices.map((v, i) => (
                <Reveal key={v.caseNo} delay={i * 0.06} className="h-full">
                  <a href={v.href} className="group flex h-full flex-col rounded-2xl p-7 transition hover:-translate-y-1"
                    style={{ background: C.card, border: `1px solid ${C.ltBorder}`, boxShadow: "0 1px 2px rgba(11,35,81,0.06)" }}>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[11px] font-bold tracking-[0.18em] tabular-nums" style={{ color: C.accentDeep }}>{v.caseNo}</span>
                      <span className="rounded-full px-3 py-1 text-[11px] font-semibold" style={{ background: "rgba(11,35,81,0.07)", color: C.accent }}>{v.category}</span>
                    </div>
                    <p className="serif mt-5 text-xl font-bold leading-relaxed" style={{ color: C.lt }}>「{v.quote}」</p>
                    <p className="mt-4 flex-1 text-sm leading-7" style={{ color: C.ltMuted }}>{v.summary}</p>
                    <span className="mt-6 inline-flex items-center gap-2 text-xs font-bold tracking-[0.1em]" style={{ color: C.cta }}>
                      この事例を読む
                      <span className="transition group-hover:translate-x-1">→</span>
                    </span>
                  </a>
                </Reveal>
              ))}

              <Reveal delay={0.3} className="h-full">
                <a href={voicesHubHref} className="group flex h-full flex-col justify-center rounded-2xl p-7 transition hover:opacity-90"
                  style={{ background: C.accentDeep }}>
                  <p className="serif text-xl font-bold leading-relaxed" style={{ color: "#ffffff" }}>
                    5つの声を<br />まとめて読む
                  </p>
                  <p className="mt-4 text-sm leading-7" style={{ color: "rgba(255,255,255,0.72)" }}>
                    それぞれの相談内容と、企業側が検討した対応をまとめています。
                  </p>
                  <span className="mt-6 inline-flex items-center gap-2 text-xs font-bold tracking-[0.1em]" style={{ color: C.ctaLight }}>
                    記事を読む
                    <span className="transition group-hover:translate-x-1">→</span>
                  </span>
                </a>
              </Reveal>
            </div>

            <p className="mt-6 text-[11px]" style={{ color: C.ltDim }}>
              ※事例は守秘義務のため匿名化しています。写真はイメージです。
            </p>
          </div>
        </section>


        {/* ─── Contact ─── */}
        <section id="contact" style={{ background: C.darkBg, position: 'relative', overflow: 'hidden' }} className="py-24">
          <span id="consultation" className="absolute top-0" aria-hidden="true" />
          <div className="hero-orb hero-orb-contact" />
          <div className="relative mx-auto max-w-6xl px-6 lg:px-12">
            <div className="grid gap-16 lg:grid-cols-[1fr_1.4fr] items-start">

              {/* 左：見出し＋安心材料 */}
              <Reveal>
                <p className="text-xs font-semibold tracking-[0.22em] uppercase" style={{ color: C.accent }}>06 — CONTACT</p>
                <h2 className="serif mt-5 text-4xl font-bold text-white lg:text-5xl">
                  資料請求（無料）・お問い合わせ
                </h2>
                <p className="mt-4 text-lg text-white">最大3ヶ月のトライアルがあります。</p>
                <h3 className="serif mt-6 text-2xl font-bold text-white">まずは、資料をご覧ください</h3>
                <p className="mt-3 text-lg leading-9" style={{ color: C.textMuted }}>
                  サービス内容や料金、導入事例について、資料をご案内します。自社での活用について具体的にお話ししたい方は、導入相談をお選びください。
                </p>
                <ul className="mt-8 space-y-4">
                  {[
                    "返信は通常1〜2営業日以内",
                    "初期費用なし・クレジットカード不要",
                    "効果が見込みにくい場合は率直にお伝えします",
                  ].map(t => (
                    <li key={t} className="flex items-center gap-3 text-base font-semibold" style={{ color: C.textMuted }}>
                      <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke={C.accent} strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                      </svg>
                      {t}
                    </li>
                  ))}
                </ul>
              </Reveal>

              {/* 右：フォーム */}
              <Reveal from="right" delay={0.15}>
                <div className="rounded-xl p-8 lg:p-10" style={{ background: C.card, border: `1px solid ${C.ltBorder}`, boxShadow: "0 24px 60px rgba(8,26,60,0.28)" }}>
                  {formStatus === 'sent' ? (
                    <div className="text-center py-10">
                      <div className="mb-5 mx-auto flex h-14 w-14 items-center justify-center rounded-full" style={{ background: "rgba(11,35,81,0.08)" }}>
                        <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke={C.accent} strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                      </div>
                      <h3 className="serif text-2xl font-bold" style={{ color: C.lt }}>{formData.requestType === '資料請求' ? '資料請求を受け付けました' : '導入相談を受け付けました'}</h3>
                      <p className="mt-3 text-base" style={{ color: C.ltMuted }}>
                        {formData.requestType === '資料請求' ? 'ご入力のメールアドレスへ、通常1〜2営業日以内に資料をご案内します。' : '通常1〜2営業日以内に、担当者より日程やご相談内容についてご連絡します。'}
                      </p>
                      <button type="button" onClick={() => setFormStatus('idle')} className="mt-6 text-sm underline" style={{ color: C.accent }}>別の用件を送る</button>
                    </div>
                  ) : (
                    <>
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-base font-bold" style={{ color: C.lt }}>資料請求・導入相談</p>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-full px-3 py-1"
                        style={{ background: "rgba(11,35,81,0.06)", color: C.accent }}>
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                        </svg>
                        約30秒で入力完了
                      </span>
                    </div>
                    <form onSubmit={handleFormSubmit} className="space-y-5">
                      <fieldset disabled={formStatus === 'sending'} className="space-y-5 disabled:opacity-70">
                        <div>
                          <label htmlFor="request-type" className="block text-sm font-semibold mb-2" style={{ color: C.textMuted }}>ご希望の内容 <span style={{ color: C.accentRed }}>*</span></label>
                          <select id="request-type" name="requestType" required value={formData.requestType} onChange={handleFormChange}
                            className="w-full rounded-xl px-4 py-3 text-base outline-none" style={{ background: C.bgAlt, border: `1px solid ${C.ltBorder}`, color: C.lt }}>
                            <option value="資料請求">資料請求</option>
                            <option value="導入相談">導入について相談する</option>
                          </select>
                          <p className="mt-2 text-sm leading-6" style={{ color: C.ltMuted }}>
                            {formData.requestType === '資料請求' ? '資料はメールでご案内します。デモや商談の予約は不要です。' : '自社の定着課題や活用方法についてご相談いただけます。'}
                          </p>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          {/* 会社名 */}
                          <div>
                            <label className="block text-sm font-semibold mb-2" style={{ color: C.textMuted }}>
                              会社名 <span style={{ color: C.accentRed }}>*</span>
                            </label>
                            <input type="text" name="company" required value={formData.company} onChange={handleFormChange}
                              placeholder="株式会社〇〇"
                              className="w-full rounded-xl px-4 py-3 text-base outline-none transition"
                              style={{ background: C.bgAlt, border: `1px solid ${C.ltBorder}`, color: C.lt }}
                              onFocus={e => e.target.style.borderColor = C.accent}
                              onBlur={e => e.target.style.borderColor = C.ltBorder} />
                          </div>
                          {/* お名前 */}
                          <div>
                            <label className="block text-sm font-semibold mb-2" style={{ color: C.textMuted }}>
                              お名前 <span style={{ color: C.accentRed }}>*</span>
                            </label>
                            <input type="text" name="name" required value={formData.name} onChange={handleFormChange}
                              placeholder="山田 太郎"
                              className="w-full rounded-xl px-4 py-3 text-base outline-none transition"
                              style={{ background: C.bgAlt, border: `1px solid ${C.ltBorder}`, color: C.lt }}
                              onFocus={e => e.target.style.borderColor = C.accent}
                              onBlur={e => e.target.style.borderColor = C.ltBorder} />
                          </div>
                        </div>

                        {/* メールアドレス */}
                        <div>
                          <label className="block text-sm font-semibold mb-2" style={{ color: C.textMuted }}>
                            メールアドレス <span style={{ color: C.accentRed }}>*</span>
                          </label>
                          <input type="email" name="email" required value={formData.email} onChange={handleFormChange}
                            placeholder="taro@company.co.jp"
                            className="w-full rounded-xl px-4 py-3 text-base outline-none transition"
                            style={{ background: C.bgAlt, border: `1px solid ${C.ltBorder}`, color: C.lt }}
                            onFocus={e => e.target.style.borderColor = C.accent}
                            onBlur={e => e.target.style.borderColor = C.ltBorder} />
                        </div>

                        {/* 従業員規模 */}
                        <div>
                          <label className="block text-sm font-semibold mb-2" style={{ color: C.textMuted }}>
                            年間採用人数（目安）
                          </label>
                          <select name="size" value={formData.size} onChange={handleFormChange}
                            className="w-full rounded-xl px-4 py-3 text-base outline-none transition"
                            style={{ background: C.bgAlt, border: `1px solid ${C.ltBorder}`, color: formData.size ? C.lt : C.ltDim }}>
                            <option value="">選択してください</option>
                            <option value="〜5名">〜5名</option>
                            <option value="6〜15名">6〜15名</option>
                            <option value="16〜30名">16〜30名</option>
                            <option value="31〜60名">31〜60名</option>
                            <option value="61名以上">61名以上</option>
                          </select>
                        </div>

                        {/* お問い合わせ内容 */}
                        <div>
                          <label className="block text-sm font-semibold mb-2" style={{ color: C.textMuted }}>
                            お問い合わせ内容
                          </label>
                          <textarea name="message" rows={4} value={formData.message} onChange={handleFormChange}
                            placeholder="課題や気になる点をご記入ください（任意）"
                            className="w-full rounded-xl px-4 py-3 text-base outline-none transition resize-none"
                            style={{ background: C.bgAlt, border: `1px solid ${C.ltBorder}`, color: C.lt }}
                            onFocus={e => e.target.style.borderColor = C.accent}
                            onBlur={e => e.target.style.borderColor = C.ltBorder} />
                        </div>

                        {/* エラー */}
                        {formStatus === 'error' && (
                          <p className="text-sm font-bold" style={{ color: C.accentRed }}>
                            送信に失敗しました。時間をおいて再度お試しください。
                          </p>
                        )}

                        {/* 送信ボタン */}
                        <button type="submit" disabled={formStatus === 'sending'}
                          className="w-full rounded-full py-4 text-lg font-bold text-white transition hover:opacity-80 disabled:opacity-50"
                          style={{ background: C.cta }}>
                          {formStatus === 'sending' ? '送信中...' : formData.requestType === '資料請求' ? '資料を請求する →' : '導入について相談する →'}
                        </button>

                        <p className="text-center text-xs font-bold" style={{ color: C.textDim }}>
                          {formData.requestType === '資料請求' ? '通常1〜2営業日以内に、メールで資料をご案内します' : '通常1〜2営業日以内にご返信します'}
                        </p>
                      </fieldset>
                    </form>
                    </>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ─── Pricing ─── */}
        <section id="pricing" style={{ background: C.bgAlt }} className="py-24">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">

            <div className="mb-10">
              <h3 className="serif text-4xl font-bold lg:text-5xl">料金プラン</h3>
              <p className="mt-3">料金は個別見積もりです。フォロー期間と対象人数に応じてお見積もりします。</p>
            </div>

            {/* プランカード 3枚 */}
            <div className="grid gap-6 lg:grid-cols-3 items-start mb-10">
              {plans.map((plan, i) => (
                <Reveal key={plan.name} delay={i * 0.1}>
                  {plan.enterprise ? (
                    /* Enterprise カード */
                    <div className="relative rounded-xl p-8 h-full flex flex-col transition hover:-translate-y-0.5"
                      style={{
                        background: "#f8fafc",
                        border: `1px solid ${C.ltBorder}`,
                      }}>
                      <div className="text-xs font-semibold tracking-[0.14em] mb-2" style={{ color: C.ltDim }}>
                        {plan.nameEn}
                      </div>
                      <h3 className="serif text-2xl font-bold" style={{ color: C.lt }}>{plan.name}</h3>

                      <div className="mt-5">
                        <p className="serif text-3xl font-bold" style={{ color: C.lt }}>個別見積もり</p>
                        <p className="mt-1 text-xs" style={{ color: C.ltMuted }}>
                          規模・要件に応じてお見積りします
                        </p>
                      </div>

                      <div className="my-5 h-px" style={{ background: C.ltBorder }} />

                      <ul className="space-y-3 flex-1">
                        {[
                          ["最大同時フォロー", plan.maxFollow],
                          ["月の目安", plan.guideline],
                          ["お悩み面談", plan.slots],
                          ["推奨規模", plan.target],
                        ].map(([k, v]) => (
                          <li key={k} className="flex flex-col gap-0.5">
                            <span className="text-xs font-semibold tracking-[0.08em]" style={{ color: C.ltDim }}>{k}</span>
                            <span className="text-sm font-medium" style={{ color: C.lt }}>{v}</span>
                          </li>
                        ))}
                      </ul>

                      <a href="#consultation" onClick={() => selectContactType('導入相談')}
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-base font-bold transition hover:opacity-80"
                        style={{ background: "transparent", color: C.lt, border: `1.5px solid ${C.lt}` }}>
                        内容を相談する
                        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                      </a>
                    </div>
                  ) : (
                    /* Standard / Premium カード */
                    <div className="relative rounded-xl p-8 h-full flex flex-col transition hover:-translate-y-0.5"
                      style={{
                        background: plan.recommended ? C.accent : C.card,
                        border: plan.recommended ? `1px solid ${C.accent}` : `1px solid ${C.ltBorder}`,
                        boxShadow: plan.recommended ? `0 12px 40px rgba(11,35,81,0.14)` : "none",
                      }}>
                      {plan.recommended && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1 text-[10px] font-semibold tracking-[0.18em] text-white uppercase"
                          style={{ background: C.cta }}>
                          Most Popular
                        </div>
                      )}
                      <div className="text-xs font-semibold tracking-[0.14em] mb-2"
                        style={{ color: plan.recommended ? "rgba(255,255,255,0.65)" : C.ltDim }}>
                        {plan.nameEn}
                      </div>
                      <h3 className="serif text-2xl font-bold" style={{ color: plan.recommended ? "white" : C.lt }}>{plan.name}</h3>

                      <p className="mt-5 text-xl font-bold" style={{ color: plan.recommended ? "white" : C.lt }}>個別見積もり</p>

                      <div className="my-5 h-px" style={{ background: plan.recommended ? "rgba(255,255,255,0.2)" : C.ltBorder }} />

                      <ul className="space-y-3 flex-1">
                        {[
                          ["最大同時フォロー", plan.maxFollow],
                          ["月の目安", plan.guideline],
                          ["お悩み面談", plan.slots],
                          ["推奨規模", plan.target],
                        ].map(([k, v]) => (
                          <li key={k} className="flex flex-col gap-0.5">
                            <span className="text-xs font-semibold tracking-[0.08em]"
                              style={{ color: plan.recommended ? "rgba(255,255,255,0.5)" : C.ltDim }}>{k}</span>
                            <span className="text-sm font-bold"
                              style={{ color: plan.recommended ? "white" : C.lt }}>{v}</span>
                          </li>
                        ))}
                      </ul>

                      <a href="#consultation" onClick={() => selectContactType('導入相談')}
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-base font-bold transition hover:opacity-80"
                        style={{ background: C.cta, color: "white" }}>
                        導入について相談する
                        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                        </svg>
                      </a>
                    </div>
                  )}
                </Reveal>
              ))}
            </div>

            {/* プラン別の機能比較 */}
            <Reveal>
              <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${C.ltBorder}` }}>
                <div className="grid grid-cols-4 text-sm font-semibold tracking-[0.08em]"
                  style={{ background: C.card }}>
                  <div className="p-4" style={{ color: C.ltDim }}>プラン比較</div>
                  {plans.map((p) => (
                    <div key={p.nameEn} className="p-4 text-center"
                      style={{ color: p.recommended ? C.accent : p.enterprise ? C.accent : C.ltMuted }}>
                      {p.nameEn}
                    </div>
                  ))}
                </div>
                {featureMatrix.map((row, i) => (
                  <div key={row.label} className="grid grid-cols-4 text-sm"
                    style={{ background: i % 2 === 0 ? C.bgAlt : C.card, borderTop: `1px solid ${C.ltBorder}` }}>
                    <div className="p-4 font-semibold" style={{ color: C.ltMuted }}>{row.label}</div>
                    {[row.basic, row.premium, row.enterprise].map((val, j) => (
                      <div key={j} className="p-4 flex items-center justify-center">
                        {val === true ? (
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke={C.accent} strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                          </svg>
                        ) : val === false ? (
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="#c4b5a0" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                          </svg>
                        ) : (
                          <span className="rounded-full px-3 py-0.5 text-xs font-bold"
                            style={{ background: "rgba(11,35,81,0.12)", color: C.accent }}>
                            {val}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </Reveal>

            {/* 安心ワード */}
            <Reveal delay={0.1}>
              <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm font-bold" style={{ color: C.ltDim }}>
                {[
                  "✓ 年次一括払い／月次契約はいつでも解約可",
                  "✓ 最大3ヶ月のトライアルあり",
                  "✓ クレジットカード不要",
                  "✓ 即日ご対応",
                ].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </Reveal>

          </div>
        </section>

        {/* ─── FAQ ─── */}
        <section style={{ background: C.bg }} className="py-24">
          <div className="mx-auto max-w-4xl px-6 lg:px-12">
            <Reveal>
              <p className="text-xs font-semibold tracking-[0.22em] uppercase" style={{ color: C.accent }}>FAQ</p>
              <h3 className="serif mt-4 text-4xl font-bold lg:text-5xl" style={{ color: C.lt }}>よくある質問</h3>
            </Reveal>
            <div className="mt-12 space-y-4">
              {[
                {
                  q: "既存のSlack・社内チャットや面談制度と何が違いますか？",
                  a: "社内ツールや上司との面談では「言いにくい本音」が残ります。TalentKeeperは外部の中立的な第三者窓口として機能するため、従業員が社内では言えない不満・不安を吐き出せる環境をつくります。AIが24時間受け付け、専門スタッフがフォローする仕組みが差別化点です。",
                },
                {
                  q: "契約期間はどう選べばいいですか？",
                  a: "月次契約と年次契約の2種類からお選びいただけます。料金はフォロー期間・対象人数に応じて個別にお見積もりします。最大3ヶ月のトライアルをご用意しています。離職防止の効果は6〜12ヶ月で実感いただけることが多いため、年次契約でじっくり取り組まれる企業が多数です。",
                },
                {
                  q: "従業員の相談内容は会社に筒抜けになりますか？",
                  a: "相談内容の秘匿性に配慮し、会社には組織の傾向や改善すべき課題を共有します。個別の対応が必要な場合は、ご本人と共有範囲を確認したうえで、必要な担当者につなぎます。",
                },
                {
                  q: "導入までどれくらいかかりますか？",
                  a: "最短3週間で稼働できます。初回ヒアリング → 設定 → 従業員向け案内 → 運用開始のステップで進めます。ITシステムの大規模導入は不要で、スモールスタートが可能です。",
                },
                {
                  q: "効果が出なかった場合はどうなりますか？",
                  a: "効果が見込みにくい場合は、導入相談の段階で率直にお伝えしています。導入後も定期レポートで状況を共有し、活用が進んでいない場合は改善提案を行います。成果が出ない場合のリスクを最小化できるよう、トライアル期間を設けています。",
                },
              ].map((item, i) => (
                <Reveal key={i} delay={i * 0.05}>
                  <details className="group rounded-xl overflow-hidden"
                    style={{ border: `1px solid ${C.ltBorder}`, background: C.card }}>
                    <summary className="flex items-center justify-between gap-4 px-7 py-5 cursor-pointer list-none font-bold text-base"
                      style={{ color: C.lt }}>
                      <span>Q. {item.q}</span>
                      <svg className="shrink-0 transition-transform group-open:rotate-45" width="20" height="20"
                        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                      </svg>
                    </summary>
                    <div className="px-7 pb-6 text-base leading-8" style={{ color: C.ltMuted }}>
                      {item.a}
                    </div>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer style={{ background: "#050f26", borderTop: `1px solid ${C.border}` }} className="py-12">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
              <div className="flex items-center gap-4">
                <img src="/images/logo/tk-symbol.png" alt="" width="512" height="512" aria-hidden="true"
                  className="h-11 w-11 rounded-xl" />
                <div>
                  <span className="serif text-lg font-bold" style={{ color: C.text }}>TalentKeeper<sup style={{ fontSize: "0.6em", letterSpacing: 0 }}>®</sup></span>
                  <p className="text-xs font-semibold tracking-[0.06em]" style={{ color: C.textDim }}>採用の、その先へ。</p>
                </div>
              </div>
              <div className="flex min-w-0 max-w-full flex-wrap justify-center gap-x-8 gap-y-4">
                {[["特長と機能", "/features/"], ["導入事例", "/case/"], ["働く人の声", voicesHubHref], ["お役立ち記事", "/column/"], ["料金", "#pricing"]].map(([label, href]) => (
                  <a key={label} href={href} className="text-xs font-bold tracking-[0.08em]" style={{ color: C.textDim }}>{label}</a>
                ))}
                <a href="https://www.robottte.com/" target="_blank" rel="noopener noreferrer"
                  className="text-xs font-bold tracking-[0.08em]" style={{ color: C.textDim }}>運営会社</a>
              </div>
              <p className="text-sm font-bold" style={{ color: C.textDim }}>© 2025 TalentKeeper®.</p>
            </div>
            <div className="mt-8 border-t pt-6" style={{ borderColor: C.border }}>
              <p className="text-xs leading-6" style={{ color: C.textDim }}>
                ※1 パーソル総合研究所「新入社員の定着実態調査」より。一部の導入事例は守秘義務のため社名を匿名化しています。
              </p>
            </div>
          </div>
        </footer>

      </div>
  );
}
