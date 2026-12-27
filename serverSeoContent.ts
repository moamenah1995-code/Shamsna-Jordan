import { SOLAR_SCIENTIFIC_ARTICLES } from './src/data/solarScientificArticles.ts';
import type { StaticSeoPageMeta } from './src/data/siteSeoConfig.ts';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildArticleCardsHtml(limit = SOLAR_SCIENTIFIC_ARTICLES.length): string {
  return SOLAR_SCIENTIFIC_ARTICLES.slice(0, limit)
    .map(
      (a) => `<article>
        <h3>${esc(a.titleAr)}</h3>
        <p><small>${esc(a.hubCategoryLabelAr)} · ${esc(a.readMinutes + ' دقيقة قراءة')} · ${esc(a.updatedLabelAr)}</small></p>
        <p>${esc(a.abstractAr)}</p>
        ${a.jordanPerspectiveAr ? `<p><strong>الخلاصة للسوق الأردني:</strong> ${esc(a.jordanPerspectiveAr)}</p>` : ''}
      </article>`
    )
    .join('\n');
}

function buildNavFooterHtml(): string {
  return `<nav aria-label="أقسام منصة شمسنا الأردن">
    <ul>
      <li><a href="/">الرئيسية</a></li>
      <li><a href="/calculator">حاسبة الطاقة الشمسية في الأردن</a></li>
      <li><a href="/visitor/residential">مسار المنازل</a></li>
      <li><a href="/visitor/commercial">المسار التجاري C&amp;I</a></li>
      <li><a href="/visitor/industrial">المسار الصناعي والمصانع</a></li>
      <li><a href="/consumer-tools">التسوية السنوية لصافي الفوترة ومولد BOQ ودليل الوكيل</a></li>
      <li><a href="/engineering-check">فحص الكوابل H1Z2Z2-K والقواطع وأحمال الرياح</a></li>
      <li><a href="/quote-audit">فحص عرض سعر المقاول</a></li>
      <li><a href="/standards">معايير السلامة وفحوصات التسليم IEC 62446-1</a></li>
      <li><a href="/methodology">المنهجية الهندسية والمعادلات</a></li>
      <li><a href="/news">الدراسات والأبحاث الهندسية والأخبار</a></li>
      <li><a href="/distribution">دليل شركات التوزيع JEPCO وIDECO وEDCO</a></li>
      <li><a href="/equipment">دليل الألواح والعواكس والبطاريات</a></li>
      <li><a href="/installation">دليل التركيب والترخيص</a></li>
      <li><a href="/faq">الأسئلة الشائعة</a></li>
      <li><a href="/about">من نحن واتصل بنا</a></li>
      <li><a href="/privacy">سياسة الخصوصية</a></li>
      <li><a href="/terms">شروط الاستخدام</a></li>
    </ul>
  </nav>
  <footer>
    <p><strong>تحذير قانوني وإخلاء مسؤولية:</strong> تقدم منصة شمسنا الأردن (engpvjo.com) تقديرات هندسية ومالية أولية لأغراض التوجيه فقط ولا تغني عن زيارة ميدانية أو تصميم نهائي معتمد ومختوم من مهندس نقابي ومقاول مرخص من وزارة الطاقة وهيئة تنظيم قطاع الطاقة والمعادن (EMRC)، ولا عن شهادة السلامة الإنشائية (مهندس مدني مرخص خاصة فوق 5 kWp).</p>
    <p>الإشراف الهندسي: م. مؤمنة أحمد العليمات (بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة · نقابة المهندسين الأردنيين) — الهاتف: +962 77 079 5947 — البريد: moamenah1995@gmail.com</p>
  </footer>`;
}

/**
 * Generates non-cloaked, readable semantic Arabic HTML injected inside #root
 * for initial HTML responses so search engines and AdSense review bots receive
 * genuine editorial content matching the interactive React SPA.
 */
export function buildInitialRouteHtml(cleanPath: string, meta: StaticSeoPageMeta): string {
  const heading = `<h1>${esc(meta.h1 || meta.title)}</h1>`;
  const intro = `<p>${esc(meta.intro || meta.description)}</p>`;
  const highlightsList =
    meta.highlights && meta.highlights.length > 0
      ? `<ul>${meta.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`
      : '';

  if (cleanPath === '/news') {
    return `<main dir="rtl" lang="ar">
      ${heading}
      ${intro}
      <section>
        <h2>الدراسات والأبحاث الهندسية الأصلية (${SOLAR_SCIENTIFIC_ARTICLES.length} دراسة مرجعية)</h2>
        ${buildArticleCardsHtml()}
      </section>
      ${buildNavFooterHtml()}
    </main>`;
  }

  if (cleanPath === '/') {
    return `<main dir="rtl" lang="ar">
      <h1>شمسنا الأردن — منصة هندسة وحسابات الطاقة الشمسية في الأردن</h1>
      <p>أداة تقدير أولي ودراسة جدوى مبدئية ومكتبة دراسات هندسية متخصصة للمنازل والمنشآت التجارية والصناعية (C&amp;I) في محافظات المملكة الأردنية الـ 12 ضمن مناطق امتياز JEPCO وIDECO وEDCO.</p>
      <section>
        <h2>مؤشرات التكلفة الاسترشادية المفصولة حسب القطاع (السوق الأردني — ديسمبر 2026)</h2>
        <table>
          <thead><tr><th>الفئة والقدرة</th><th>نطاق التكلفة (JOD/Wp)</th><th>نطاق الشمول والاستثناءات</th></tr></thead>
          <tbody>
            <tr><td>منزلي صغير (&lt; 3 kWp)</td><td>0.56 – 0.65</td><td>ألواح وعاكس وهيكل قياسي وكوابل وحمايات أساسية. لا يشمل رسوم ترقية العداد أو الأعمال المدنية.</td></tr>
            <tr><td>منزلي قياسي (3 – 10 kWp)</td><td>0.43 – 0.55</td><td>مؤشر استرشادي؛ الأرقام القريبة من 0.55 د.أ/Wp قد تمثل مكونات أساسية فقط وقد تستثني الضرائب أو رسوم الربط.</td></tr>
            <tr><td>تجاري وصناعي C&amp;I (&gt; 10 kWp)</td><td>0.34 – 0.42</td><td>نطاق المنظومة الأساسية DC/AC فقط؛ يستثني محولات الجهد المتوسط وتقوية الشبكة وتدعيم الأسقف.</td></tr>
            <tr><td>هجين مع بطاريات LFP</td><td>0.72 – 1.05</td><td>عاكس هجين مع بطاريات تخزين معتمدة (IEC 62619 / UL 1973) حسب السعة بالكيلوواط ساعة.</td></tr>
          </tbody>
        </table>
        <p>الافتراضات المعتمدة: نسبة الأداء PR بين 76%–82%، خسائر الغبار 4.5%–8.5% (وتصل إلى 15%–20% دون غسيل)، التدهور السنوي 0.40%–0.55%، أفق التحليل 25 سنة، معدل الخصم 6%، وتسوية الفائض ضمن نظام صافي الفوترة بـ 45 فلس/kWh مرجعياً.</p>
      </section>
      <section>
        <h2>صافي الفوترة مقابل صافي القياس واشتراطات السلامة الإلزامية في الأردن</h2>
        <p>في نظام صافي الفوترة الساري وفق تعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC)، تُستهلك الطاقة المولّدة نهاراً مباشرة لتوفير سعر الشريحة الفعلية، بينما يُسوّى الفائض المصدّر بسعر تعرفة التصدير المنظمة الأقل، بخلاف صافي القياس القديم (1:1).</p>
        <ul>
          <li>تنفيذ وربط المنظومة إلزامي عبر مقاول مرخص من وزارة الطاقة وهيئة EMRC.</li>
          <li>شهادة سلامة إنشائية موقّعة من مهندس مدني مرخص (خاصة فوق 5 kWp أو أسطح القرميد والساندويتش بانل).</li>
          <li>قيود الفازات: الأنظمة أحادية الفاز محدودة القدرة (عادة 5–6 kW)؛ وما يتجاوز ذلك يتطلب 3 فاز وتوازن أحمال.</li>
          <li>مواصفات دنيا: كوابل H1Z2Z2-K 6mm² مقاومة للأشعة فوق البنفسجية، مانعات زيادة جهد SPD Type 2 للجهتين DC وAC، قواطع AC بمنحنيات B/C/D، هياكل مصممة لأحمال رياح 120–150 كم/س، تأريض ≤ 5–10 أوم، وفحوصات تسليم IEC 62446-1.</li>
          <li>ملاحظة مصطلحية: تصنيف BNEF Tier 1 يُنطبق حصراً على مصنّعي الألواح الشمسية، وليس على البطاريات أو العواكس.</li>
        </ul>
      </section>
      <section>
        <h2>أبرز الدراسات والأبحاث الهندسية الأصلية المنشورة في المنصة</h2>
        ${buildArticleCardsHtml(4)}
        <p><a href="/news">تصفح جميع الدراسات الهندسية الأصلية (${SOLAR_SCIENTIFIC_ARTICLES.length} دراسة متكاملة)</a></p>
      </section>
      ${buildNavFooterHtml()}
    </main>`;
  }

  return `<main dir="rtl" lang="ar">
    ${heading}
    ${intro}
    ${highlightsList}
    <section>
      <h2>مرجع هندسي ومصادر بيانات موثوقة</h2>
      <p>تستند حسابات منصة شمسنا الأردن إلى بيانات الإشعاع الشمسي PVGIS 5.3 (1994–2023) وGlobal Solar Atlas ومعايير IEC الدولية، وتعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وشركات التوزيع JEPCO وIDECO وEDCO في الأردن.</p>
    </section>
    ${buildNavFooterHtml()}
  </main>`;
}
