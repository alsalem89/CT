#!/usr/bin/env python3
"""Generate the official Arabic RTL Ministry of Education presentation PDF for المعلم المبدع."""

import base64
from pathlib import Path

MOE_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#C69214" stroke-width="2.4" />
  <circle cx="32" cy="32" r="25" fill="none" stroke="#0B1F3A" stroke-width="1" stroke-dasharray="2 1.5" />
  <path d="M14 39C11 31 13 21 20 15" fill="none" stroke="#34A853" stroke-width="2.4" stroke-linecap="round" />
  <path d="M50 39C53 31 51 21 44 15" fill="none" stroke="#34A853" stroke-width="2.4" stroke-linecap="round" />
  <path d="M19 46C24 49.5 40 49.5 45 46" fill="none" stroke="#C69214" stroke-width="2.2" stroke-linecap="round" />
  <path d="M32 11L35.2 19.5C35.8 21.1 34.6 23 32 23C29.4 23 28.2 21.1 28.8 19.5L32 11Z" fill="#EA4335" />
  <path d="M32 14.5L33.7 19.3C34 20.1 33.3 21 32 21C30.7 21 30 20.1 30.3 19.3L32 14.5Z" fill="#FBBC05" />
  <path d="M17 26.5C22.5 24.5 28 25.5 32 28.5C36 25.5 41.5 24.5 47 26.5V41.5C41.5 39.5 36 40.5 32 43C28 40.5 22.5 39.5 17 41.5V26.5Z" fill="#0B1F3A" />
  <path d="M19.5 28.2C24 26.8 28.4 27.6 31.3 30V40.3C28.2 38.4 24 37.8 19.5 39.1V28.2Z" fill="#FFFFFF" />
  <path d="M44.5 28.2C40 26.8 35.6 27.6 32.7 30V40.3C35.8 38.4 40 37.8 44.5 39.1V28.2Z" fill="#FFFFFF" />
  <line x1="22" y1="32" x2="29" y2="33" stroke="#4285F4" stroke-width="1.4" stroke-linecap="round" />
  <line x1="22" y1="35.5" x2="29" y2="36.3" stroke="#0B1F3A" stroke-width="1.2" stroke-linecap="round" />
  <line x1="35" y1="33" x2="42" y2="32" stroke="#4285F4" stroke-width="1.4" stroke-linecap="round" />
  <line x1="35" y1="36.3" x2="42" y2="35.5" stroke="#0B1F3A" stroke-width="1.2" stroke-linecap="round" />
</svg>"""

GEG_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect x="3" y="3" width="58" height="58" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.2" />
  <path d="M18 30C18 22.268 24.268 16 32 16C35.8 16 39.2 17.5 41.7 20L36.8 24.9C35.5 23.7 33.8 23 32 23C28.134 23 25 26.134 25 30H18Z" fill="#4285F4" />
  <path d="M44.8 22.5L39.6 26.5C40.5 27.9 41 29.5 41 31.2H48C48 28 46.8 24.9 44.8 22.5Z" fill="#EA4335" />
  <path d="M18 32C18 39.732 24.268 46 32 46L32 39C28.134 39 25 35.866 25 32H18Z" fill="#FBBC05" />
  <path d="M32 39V46C39.732 46 46 39.732 46 32V29.5H32V35.5H39C37.9 37.6 35.2 39 32 39Z" fill="#34A853" />
</svg>"""


def to_data_uri(svg: str) -> str:
    encoded = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{encoded}"


MOE_URI = to_data_uri(MOE_SVG)
GEG_URI = to_data_uri(GEG_SVG)

HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>المعلم المبدع — ملف تعريفي لتقديمه لوزارة التربية</title>
  <style>
    @page {
      size: A4;
      margin: 16mm 15mm 18mm 15mm;
      @top-center {
        content: element(running-header);
        width: 100%;
      }
      @bottom-left {
        content: "صفحة " counter(page, arabic-indic) " من " counter(pages, arabic-indic);
        font-family: 'Noto Sans Arabic', sans-serif;
        font-size: 8.5pt;
        color: #64748B;
      }
      @bottom-right {
        content: "منصة المعلم المبدع · أبدِع • شارِك • ألهِم";
        font-family: 'Noto Sans Arabic', sans-serif;
        font-size: 8.5pt;
        color: #475569;
      }
    }

    @page :first {
      margin-top: 12mm;
      @top-center {
        content: none;
      }
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'Noto Sans Arabic', sans-serif;
      color: #0F172A;
      font-size: 9.8pt;
      line-height: 1.7;
      direction: rtl;
      text-align: right;
      background: #FFFFFF;
    }

    .ltr {
      direction: ltr;
      unicode-bidi: isolate;
      display: inline-block;
      margin: 0 2px;
    }

    code {
      font-family: monospace;
      font-size: 8.5pt;
      background: #F1F5F9;
      padding: 1px 4px;
      border-radius: 3px;
      color: #0F172A;
      direction: ltr;
      unicode-bidi: isolate;
      display: inline-block;
    }

    .running-header {
      position: running(running-header);
      width: 100%;
      border-bottom: 1px solid #E2E8F0;
      padding-bottom: 5px;
      margin-bottom: 6px;
      font-size: 8pt;
      color: #475569;
    }
    .running-header-table {
      display: table;
      width: 100%;
    }
    .running-header-cell-r {
      display: table-cell;
      text-align: right;
    }
    .running-header-cell-l {
      display: table-cell;
      text-align: left;
    }

    .google-bar {
      display: table;
      width: 100%;
      height: 5px;
      table-layout: fixed;
    }
    .google-bar span {
      display: table-cell;
      height: 5px;
    }
    .g-blue { background: #4285F4; }
    .g-red { background: #EA4335; }
    .g-yellow { background: #FBBC05; }
    .g-green { background: #34A853; }

    .cover-header {
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      overflow: hidden;
      background: #FFFFFF;
      margin-bottom: 14px;
    }

    .cover-logos-table {
      display: table;
      width: 100%;
      padding: 12px 16px;
      border-bottom: 1px solid #E2E8F0;
      background: #F8FAFC;
    }

    .cover-logo-side-r {
      display: table-cell;
      width: 50%;
      vertical-align: middle;
      text-align: right;
    }

    .cover-logo-side-l {
      display: table-cell;
      width: 50%;
      vertical-align: middle;
      text-align: left;
    }

    .lockup-table {
      display: inline-table;
      vertical-align: middle;
    }

    .lockup-icon {
      display: table-cell;
      vertical-align: middle;
      width: 48px;
    }

    .lockup-text {
      display: table-cell;
      vertical-align: middle;
      padding: 0 10px;
      text-align: right;
    }

    .logo-title {
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-weight: 700;
      font-size: 10.5pt;
      color: #0B1F3A;
      line-height: 1.35;
    }

    .logo-sub {
      font-size: 8pt;
      color: #64748B;
      line-height: 1.35;
    }

    .cover-hero {
      padding: 20px 22px 18px 22px;
      background: #0B1F3A;
      color: #FFFFFF;
    }

    .kicker {
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 8.8pt;
      font-weight: 700;
      margin-bottom: 6px;
      color: #CBD5E1;
    }

    .hero-title {
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 20.5pt;
      font-weight: 700;
      line-height: 1.35;
      margin-bottom: 8px;
      color: #FFFFFF;
    }

    .hero-subtitle {
      font-size: 10pt;
      color: #E2E8F0;
      line-height: 1.7;
    }

    .tagline-row {
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid #334155;
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 9.5pt;
      font-weight: 700;
    }

    .section-title {
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 12pt;
      font-weight: 700;
      color: #0B1F3A;
      margin: 14px 0 7px 0;
      padding-bottom: 4px;
      border-bottom: 1.5px solid #E2E8F0;
    }

    .section-num {
      color: #1A73E8;
      margin-left: 5px;
    }

    p {
      margin-bottom: 8px;
      color: #334155;
      text-align: right;
    }

    .kpi-grid {
      display: table;
      width: 100%;
      table-layout: fixed;
      border-spacing: 8px 0;
      margin: 10px -8px 12px -8px;
    }

    .kpi-card {
      display: table-cell;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      background: #F8FAFC;
      vertical-align: top;
      overflow: hidden;
    }

    .kpi-top {
      height: 4px;
      width: 100%;
    }

    .kpi-body {
      padding: 9px 10px;
    }

    .kpi-label {
      font-size: 7.8pt;
      color: #64748B;
      margin-bottom: 3px;
    }

    .kpi-val {
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 12.5pt;
      font-weight: 700;
      color: #0B1F3A;
      line-height: 1.3;
    }

    .kpi-note {
      font-size: 7.6pt;
      font-weight: 700;
      margin-top: 3px;
    }

    .box-grid {
      display: table;
      width: 100%;
      table-layout: fixed;
      border-spacing: 10px 0;
      margin: 8px -10px 10px -10px;
    }

    .info-box {
      display: table-cell;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 11px 13px;
      background: #FFFFFF;
      vertical-align: top;
    }

    .info-box h4 {
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 9.8pt;
      font-weight: 700;
      color: #0B1F3A;
      margin-bottom: 6px;
    }

    ul.clean {
      padding-right: 16px;
      margin: 4px 0 6px 0;
    }
    ul.clean li {
      margin-bottom: 5px;
      color: #334155;
      font-size: 9.1pt;
      text-align: right;
    }

    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 12px 0;
      font-size: 8.8pt;
    }

    table.data-table th {
      background: #0B1F3A;
      color: #FFFFFF;
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-weight: 700;
      text-align: right;
      padding: 7px 9px;
      border: 1px solid #0B1F3A;
    }

    table.data-table td {
      padding: 6.5px 9px;
      border: 1px solid #E2E8F0;
      color: #1E293B;
      vertical-align: top;
      text-align: right;
    }

    table.data-table tr:nth-child(even) td {
      background: #F8FAFC;
    }

    .tree-chain {
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      background: #F8FAFC;
      padding: 10px 8px;
      margin: 8px 0 12px 0;
      text-align: center;
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 8.3pt;
      font-weight: 700;
      color: #0B1F3A;
      white-space: nowrap;
    }

    .tree-arrow {
      color: #1A73E8;
      margin: 0 3px;
    }

    .step-row {
      display: table;
      width: 100%;
      table-layout: fixed;
      border-spacing: 8px 0;
      margin: 8px -8px 12px -8px;
    }

    .step-card {
      display: table-cell;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      background: #FFFFFF;
      vertical-align: top;
      overflow: hidden;
    }

    .step-card-head {
      padding: 6px 9px;
      font-family: 'Noto Kufi Arabic', 'Noto Sans Arabic', sans-serif;
      font-size: 8.5pt;
      font-weight: 700;
      color: #FFFFFF;
    }

    .step-card-body {
      padding: 8px 9px;
      font-size: 8.4pt;
      color: #334155;
      line-height: 1.6;
      text-align: right;
    }

    .callout {
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      background: #F8FAFC;
      padding: 10px 13px;
      margin: 10px 0;
      font-size: 9pt;
      text-align: right;
    }

    .callout strong {
      color: #0B1F3A;
    }

    .page-break {
      page-break-before: always;
    }

    .c-blue { color: #1A73E8; }
    .c-green { color: #137333; }
    .c-yellow { color: #B06000; }
    .c-red { color: #C5221F; }
    .bg-blue { background: #1A73E8; }
    .bg-green { background: #137333; }
    .bg-yellow { background: #B06000; }
    .bg-red { background: #C5221F; }
  </style>
</head>
<body>

  <div class="running-header">
    <div class="running-header-table">
      <div class="running-header-cell-r"><strong>المعلم المبدع</strong> · مبادرة تبادل الموارد التعليمية الرقمية لمعلمي دولة الكويت</div>
      <div class="running-header-cell-l">وثيقة عرض ومقترح مشروع لوزارة التربية · ٢٠٢٦</div>
    </div>
  </div>

  <!-- ==================== PAGE 1 ==================== -->
  <div class="cover-header">
    <div class="google-bar">
      <span class="g-blue"></span>
      <span class="g-red"></span>
      <span class="g-yellow"></span>
      <span class="g-green"></span>
    </div>

    <div class="cover-logos-table">
      <div class="cover-logo-side-r">
        <div class="lockup-table">
          <div class="lockup-icon">
            <img src="__MOE_URI__" width="46" height="46" alt="شعار وزارة التربية" />
          </div>
          <div class="lockup-text">
            <div class="logo-title">وزارة التربية</div>
            <div class="logo-sub">دولة الكويت · الميدان التربوي</div>
          </div>
        </div>
      </div>

      <div class="cover-logo-side-l">
        <div class="lockup-table">
          <div class="lockup-text" style="text-align: left;">
            <div class="logo-title"><span class="ltr"><span style="color:#4285F4">G</span><span style="color:#EA4335">E</span><span style="color:#34A853">G</span> <span style="color:#0B1F3A">Kuwait</span></span></div>
            <div class="logo-sub">مجموعات معلمي <span class="ltr">Google</span></div>
          </div>
          <div class="lockup-icon">
            <img src="__GEG_URI__" width="44" height="44" alt="شعار GEG Kuwait" />
          </div>
        </div>
      </div>
    </div>

    <div class="cover-hero">
      <div class="kicker">ملف عرض ومقترح مشروع تربوي تقني مقدم إلى وزارة التربية — دولة الكويت</div>
      <div class="hero-title">منصة «المعلم المبدع» <span class="ltr" style="font-size:17pt;">(Creative Teacher)</span></div>
      <div class="hero-subtitle">
        منصة إلكترونية متكاملة وموثوقة لتبادل الموارد والإبداعات التعليمية الرقمية بين معلمي وزارة التربية بدولة الكويت،
        مصممة وفق مناهج الكويت من الصف الأول حتى الثاني عشر، ومدعومة بنظام مراجعة ثنائية صارم وحوكمة نقاط تحفيزية عادلة.
      </div>
      <div class="tagline-row">
        <span style="color:#60A5FA">أبدِع</span> •
        <span style="color:#4ADE80">شارِك</span> •
        <span style="color:#FBBF24">ألهِم</span>
        <span style="color:#94A3B8; font-weight:400; font-size:8.5pt; margin-right:10px;">
          | التاريخ: ٢٩ نوفمبر ٢٠٢٦ م
        </span>
      </div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-top g-blue"></div>
      <div class="kpi-body">
        <div class="kpi-label">التغطية المنهجية</div>
        <div class="kpi-val">١ – ١٢</div>
        <div class="kpi-note c-blue">ابتدائي · متوسط · ثانوي</div>
      </div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top g-green"></div>
      <div class="kpi-body">
        <div class="kpi-label">ضمان الجودة التربوية</div>
        <div class="kpi-val">مراجعة ثنائية</div>
        <div class="kpi-note c-green">مراجعان مستقلان قبل النشر</div>
      </div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top g-yellow"></div>
      <div class="kpi-body">
        <div class="kpi-label">نظام الحوافز العادل</div>
        <div class="kpi-val"><span class="ltr">+١٠ / +٢</span></div>
        <div class="kpi-note c-yellow">نشر معتمد وتحميل فريد بلا تكرار</div>
      </div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top g-red"></div>
      <div class="kpi-body">
        <div class="kpi-label">الهوية والعضوية</div>
        <div class="kpi-val">نطاق رسمي</div>
        <div class="kpi-note c-red">تسجيل <span class="ltr">Google</span> مقيّد بنطاق الوزارة</div>
      </div>
    </div>
  </div>

  <h2 class="section-title"><span class="section-num">١.</span> الملخص التنفيذي والرؤية التربوية</h2>
  <p>
    ينتج معلمو دولة الكويت يوميًا مئات العروض التقديمية، وأوراق العمل، والألعاب التفاعلية، والاختبارات الرقمية باستخدام أدوات
    <strong class="ltr">Google Workspace</strong> (مثل <span class="ltr">Google Slides</span> و <span class="ltr">Docs</span> و <span class="ltr">Forms</span> و <span class="ltr">Drive</span> و <span class="ltr">Vids</span>) وغيرها من الأدوات التعليمية الحديثة مثل <span class="ltr">Canva</span> و <span class="ltr">Wordwall</span> و <span class="ltr">GeoGebra</span>.
    إلا أن هذه الجهود المتميزة تبقى غالبًا مبعثرة داخل المدارس أو مجموعات التواصل دون فهرسة منهجية أو تحقق تربوي مشترك.
  </p>
  <p>
    تأتي منصة <strong>«المعلم المبدع»</strong> لمعالجة هذه الفجوة عبر بيئة سحابية آمنة موحدة تجمع إبداعات المعلمين وتصنّفها بدقة حسب
    <strong>المرحلة والصف والفصل والمادة والوحدة والدرس</strong>، ولا تسمح بنشر أي مورد لعموم المعلمين إلا بعد اجتياز
    <strong>موافقة مراجعَين تربويَّين مختلفَين</strong>، مما يحقق معيار الجودة التربوية ويحفّز المعلمين بنظام نقاط شفاف وقابل للتدقيق.
  </p>

  <div class="box-grid">
    <div class="info-box">
      <h4>الأهداف التربوية للمبادرة</h4>
      <ul class="clean">
        <li>الحد من تكرار الجهد وتوفير مكتبة رقمية معتمدة تخدم معلمي جميع المناطق التعليمية.</li>
        <li>رفع جودة الوسائل الرقمية عبر فحص علمي وتربوي مزدوج قبل النشر.</li>
        <li>تشجيع توظيف أدوات <span class="ltr">Google Workspace</span> والابتكار الرقمي في الغرفة الصفية.</li>
        <li>تكريم المعلمين الأكثر إسهامًا وتأثيرًا عبر لوحة شرف فصلية وتراكمية.</li>
      </ul>
    </div>
    <div class="info-box">
      <h4>أنواع الموارد والأدوات المدعومة</h4>
      <ul class="clean">
        <li><strong>أنواع الموارد:</strong> عروض تقديمية، صور تعليمية، فيديو، ألعاب تفاعلية، أوراق عمل، اختبارات، وأنشطة.</li>
        <li><strong>طرق المشاركة:</strong> رفع ملف مباشر (<span class="ltr">PDF, PPTX, DOCX, PNG, JPG</span>) أو رابط <span class="ltr">Google</span> / تعليمي آمن.</li>
        <li><strong>إقرار الحقوق:</strong> إلزام المعلم بإقرار ملكية الحقوق التعليمية وخلو المحتوى من بيانات الطلبة.</li>
      </ul>
    </div>
  </div>

  <!-- ==================== PAGE 2 ==================== -->
  <div class="page-break"></div>

  <h2 class="section-title"><span class="section-num">٢.</span> هيكلة المناهج والتصنيف الهرمي للمحتوى</h2>
  <p>
    صُممت قاعدة بيانات المنصة لتعكس الهيكل الرسمي للتعليم العام في دولة الكويت، بحيث يصل المعلم إلى المورد المناسب لدرسه خلال ثوانٍ عبر قوائم مترابطة وبحث فوري بالكلمات المفتاحية أو الأداة المستخدمة.
  </p>

  <div class="tree-chain">
    المرحلة (ابتدائي / متوسط / ثانوي)
    <span class="tree-arrow">←</span> الصف (١–١٢)
    <span class="tree-arrow">←</span> الفصل (١ / ٢)
    <span class="tree-arrow">←</span> المادة
    <span class="tree-arrow">←</span> الوحدة
    <span class="tree-arrow">←</span> الدرس
    <span class="tree-arrow">←</span> المورد
  </div>

  <div class="box-grid">
    <div class="info-box">
      <h4>إدارة شجرة المناهج من لوحة الإدارة</h4>
      <ul class="clean">
        <li>إضافة وتعديل وحذف المواد والوحدات والدروس بصلاحية المسؤولين فقط.</li>
        <li>استيراد جماعي لهيكل المناهج عبر ملفات الجداول (<strong class="ltr">CSV</strong>) لتسريع إدخال مناهج الصفوف الاثني عشر.</li>
        <li>تجهيز بيانات اختبار فورية للمراحل الثلاث لتجربة اللجان التربوية.</li>
      </ul>
    </div>
    <div class="info-box">
      <h4>تجربة المعلم في البحث والمشاركة</h4>
      <ul class="clean">
        <li>فلاتر متدرجة للوصول الدقيق من المرحلة حتى الدرس، مع تصفية حسب نوع المورد.</li>
        <li>مساعد صياغة اختياري بالذكاء الاصطناعي لاقتراح العنوان والوصف والكلمات المفتاحية (مع إتاحة الإدخال اليدوي الكامل).</li>
        <li>ملف شخصي للمعلم يعرض المدرسة، التخصص، المرحلة، المشاركات، النقاط، والترتيب.</li>
      </ul>
    </div>
  </div>

  <h2 class="section-title"><span class="section-num">٣.</span> حوكمة الجودة: نظام المراجعة الثنائية الإلزامية</h2>
  <p>
    يمثل نظام <strong>المراجعة الثنائية</strong> <span class="ltr">(Dual-Reviewer Workflow)</span> حجر الأساس لضمان موثوقية المحتوى المنشور. لا يظهر أي مورد في مكتبة البحث العامة إلا بعد مروره بأربع مراحل محكومة بقواعد خادم صارمة:
  </p>

  <div class="step-row">
    <div class="step-card">
      <div class="step-card-head bg-blue">١. إرسال المورد</div>
      <div class="step-card-body">
        يرفع المعلم مشاركته وتُحفظ تلقائيًا بحالة <strong>«بانتظار المراجعة»</strong>. يُمنع المؤلف برمجيًا ومن قاعدة البيانات من نشر مورده مباشرة.
      </div>
    </div>
    <div class="step-card">
      <div class="step-card-head bg-yellow">٢. الموافقة الأولى</div>
      <div class="step-card-body">
        يفحص <strong>المراجع الأول</strong> دقة المحتوى ومواءمته للدرس، ثم يمنح الموافقة الأولى. يبقى المورد محجوبًا عن المعلمين ولا تُحتسب نقاط بعد.
      </div>
    </div>
    <div class="step-card">
      <div class="step-card-head bg-green">٣. الموافقة الثانية والنشر</div>
      <div class="step-card-body">
        يعتمد <strong>مراجع ثانٍ مختلف</strong> المورد نهائيًا؛ فيُنشر في المكتبة وتُضاف <strong>١٠ نقاط</strong> للمؤلف تلقائيًا في معاملة ذرية واحدة.
      </div>
    </div>
    <div class="step-card">
      <div class="step-card-head bg-red">٤. طلب تعديل / رفض</div>
      <div class="step-card-body">
        تصل للمؤلف ملاحظات المراجع عبر الإشعارات. وعند إعادة الرفع تُصفَّر الموافقات السابقة وتبدأ المراجعة من جديد بنسخة محدثة.
      </div>
    </div>
  </div>

  <div class="callout">
    <strong>ضمان النزاهة على مستوى الخادم (<span class="ltr">Firestore Rules</span>):</strong> تتحقق قواعد الأمان في الخادم من أن <code>reviewer1Id != authorId</code>، وأن <code>reviewer2Id != reviewer1Id</code>، وأن <code>reviewer2Id != authorId</code>، مما يجعل تجاوز المراجعة الثنائية مستحيلًا حتى عند محاولة استدعاء واجهة البرمجة مباشرة.
  </div>

  <!-- ==================== PAGE 3 ==================== -->
  <div class="page-break"></div>

  <h2 class="section-title"><span class="section-num">٤.</span> نظام النقاط ومنع التكرار <span class="ltr">(Ledger Integrity)</span></h2>
  <p>
    يعتمد احتساب النقاط على دفتر معاملات غير قابل للتعديل (<code>pointTransactions</code>) وسجلات تحميل حتمية المعرّف، لضمان عدم التلاعب أو احتساب التحميلات المتكررة أو الذاتية:
  </p>

  <table class="data-table">
    <thead>
      <tr>
        <th style="width:28%;">الحدث التربوي</th>
        <th style="width:18%;">النقاط الممنوحة</th>
        <th style="width:54%;">آلية الضبط ومنع التكرار في النظام</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>نشر مورد معتمد</strong></td>
        <td><strong><span class="ltr">+١٠</span> نقاط</strong></td>
        <td>تُمنح مرة واحدة فقط عند انتقال الحالة من «موافقة أولى» إلى «منشور» عبر مستند حتمي <code>publish_{resourceId}</code>.</td>
      </tr>
      <tr>
        <td><strong>أول تحميل من زميل آخر</strong></td>
        <td><strong><span class="ltr">+٢</span> نقطتان</strong></td>
        <td>تُسجَّل مرة واحدة فقط لكل زميل مختلف عبر مفتاح مركّب <code>{resourceId}_{downloaderId}</code>.</td>
      </tr>
      <tr>
        <td><strong>التحميل المتكرر أو الذاتي</strong></td>
        <td><strong>لا نقاط (٠)</strong></td>
        <td>أي إعادة تحميل من نفس المعلم أو تحميل المؤلف لمورده تُفتح للتصفح دون منح نقاط إضافية.</td>
      </tr>
      <tr>
        <td><strong>التقييم والترتيب</strong></td>
        <td><strong>أفضل ١٠ معلمين</strong></td>
        <td>ترتيب فصلي وتراكمي في لوحة الشرف مع إمكانية بدء فصل دراسي جديد وتصفير نقاط الفصل مع حفظ الرصيد التراكمي.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-title"><span class="section-num">٥.</span> مصفوفة الصلاحيات والأدوار <span class="ltr">(RBAC)</span></h2>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:21%;">الدور</th>
        <th style="width:44%;">الصلاحيات المتاحة</th>
        <th style="width:35%;">القيود الأمنية المفروضة</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>معلم</strong> <span class="ltr">(Teacher)</span></td>
        <td>استكشاف الموارد المنشورة، تحميلها وتقييمها، إرسال مشاركات جديدة، تعديل ملفه، ومتابعة نقاطه.</td>
        <td>لا يرى الموارد غير المنشورة لغيره، ولا يستطيع تعديل دوره أو نقاطه أو مراجعة مورده.</td>
      </tr>
      <tr>
        <td><strong>مراجع تربوي</strong> <span class="ltr">(Reviewer)</span></td>
        <td>استعراض قائمة الانتظار، منح الموافقة الأولى أو الثانية، طلب التعديلات، والاطلاع على سجل القرارات.</td>
        <td>ممنوع من مراجعة مورده الشخصي أو منح موافقتين للمورد نفسه، ولا يدير إعدادات النظام.</td>
      </tr>
      <tr>
        <td><strong>مسؤول</strong> <span class="ltr">(Admin)</span></td>
        <td>إدارة المناهج (إضافة/تعديل/حذف/<span class="ltr">CSV</span>)، ترقية المعلمين والمراجعين، تهيئة حسابات الاختبار، وتصدير التقارير.</td>
        <td>لا يستطيع تعديل صلاحية المشرف العام المؤسس، وتُسجَّل جميع قراراته في سجل التدقيق (<span class="ltr">Audit Logs</span>).</td>
      </tr>
      <tr>
        <td><strong>مشرف عام</strong> <span class="ltr">(Super Admin)</span></td>
        <td>كافة الصلاحيات السيادية: تحديد نطاقات البريد الرسمية للوزارة، حدود الرفع، تصفير الفصل، وإدارة المسؤولين.</td>
        <td>تخضع عمليات النقاط والمراجعة لنفس قواعد التدقيق والأمان دون استثناءات عشوائية.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="section-title"><span class="section-num">٦.</span> الضوابط الأمنية وحماية خصوصية المعلمين</h2>
  <ul class="clean">
    <li><strong>تقييد الوصول بالنطاق الرسمي:</strong> يدعم النظام تفعيل وضع النطاق الصارم (<code>strictDomainEnforcement</code>) لحصر العضوية في نطاقات البريد الرسمي التي تعتمدها وزارة التربية لاحقًا، مع قائمة حسابات اختبار محدودة لإدارة التجربة الميدانية.</li>
    <li><strong>عزل البيانات الشخصية (<span class="ltr">PII Isolation</span>):</strong> يُحفظ البريد الإلكتروني في مجموعة مستقلة (<code>teacherPrivate</code>) لا يطلع عليها إلا صاحب الحساب أو مسؤولو النظام، بينما تعرض لوحة الشرف الاسم والمدرسة والمرحلة فقط.</li>
    <li><strong>التعطيل الفوري للحسابات:</strong> عند تعطيل أي حساب من لوحة الإدارة (<code>active = false</code>) يُمنع تلقائيًا من المشاركة أو المراجعة على مستوى قاعدة البيانات والواجهة معًا.</li>
    <li><strong>فحص أمني موثق:</strong> قواعد <code>firestore.rules</code> مفحوصة عبر مدقق الأمان الرسمي ومنشورة فعليًا، وتشمل ١٣ حالة اختبار سلبية لمنع تجاوز النشر أو حقن النقاط أو انتحال الصلاحيات.</li>
  </ul>

  <!-- ==================== PAGE 4 ==================== -->
  <div class="page-break"></div>

  <h2 class="section-title"><span class="section-num">٧.</span> البنية التقنية والهوية البصرية</h2>
  <div class="box-grid">
    <div class="info-box">
      <h4>المكونات البرمجية للمنصة</h4>
      <ul class="clean">
        <li><strong>الواجهة الأمامية:</strong> <span class="ltr">React + TypeScript + Tailwind CSS</span> بتصميم عربي كامل، اتجاه <span class="ltr">RTL</span> أصيل، وأرقام عربية <code>٠١٢٣٤٥٦٧٨٩</code>.</li>
        <li><strong>التوافق مع الأجهزة:</strong> استجابة كاملة للحاسوب واللوحي والهاتف الذكي.</li>
        <li><strong>الخلفية السحابية:</strong> <span class="ltr">Firebase Auth</span> (تسجيل <span class="ltr">Google</span>)، <span class="ltr">Cloud Firestore</span>، <span class="ltr">Cloud Storage</span>، وخادم <span class="ltr">Node.js / Express</span>.</li>
      </ul>
    </div>
    <div class="info-box">
      <h4>التكامل البصري والمؤسسي</h4>
      <ul class="clean">
        <li>دمج ألوان <strong class="ltr">Google</strong> الأربعة (الأزرق، الأحمر، الأصفر، الأخضر) بتوازن بصري مريح للقراءة.</li>
        <li>إبراز شعار <strong>وزارة التربية – دولة الكويت</strong> وشعار <strong class="ltr">GEG Kuwait</strong> في الهوية التعريفية للمنصة.</li>
        <li>تقارير قابلة للتصدير بصيغة <code>CSV</code> وتدقيق حي لصلاحيات القاعدة من داخل لوحة الإدارة.</li>
      </ul>
    </div>
  </div>

  <h2 class="section-title"><span class="section-num">٨.</span> الموقف التشغيلي الحالي ومتطلبات الاعتماد الرسمي</h2>
  <p>
    في إطار الشفافية المهنية عند عرض المشروع على اللجان المختصة بوزارة التربية، يوضح الجدول التالي ما هو جاهز ويعمل فعليًا مقابل الخطوات التنظيمية والتقنية المطلوبة للإطلاق الرسمي:
  </p>

  <table class="data-table">
    <thead>
      <tr>
        <th style="width:28%;">المكوّن / المتطلب</th>
        <th style="width:20%;">الحالة الراهنة</th>
        <th style="width:52%;">التفاصيل والإجراء المطلوب للاعتماد</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>واجهة المنصة وتصفح المناهج</strong></td>
        <td><strong class="c-green">جاهز ويعمل</strong></td>
        <td>واجهة عربية متكاملة، شجرة مناهج قابلة للتعديل والاستيراد (<span class="ltr">CSV</span>)، وبحث وفلاتر فعالة.</td>
      </tr>
      <tr>
        <td><strong>المراجعة الثنائية والنقاط والأمن</strong></td>
        <td><strong class="c-green">جاهز ومفحوص</strong></td>
        <td>قواعد <span class="ltr">Firestore</span> منشورة وتمنع النشر المباشر والمراجعة الذاتية وتكرار النقاط، مع تهيئة أدوار الاختبار (<code>roleInvites</code>).</td>
      </tr>
      <tr>
        <td><strong>مشاركة الروابط التعليمية</strong><br /><span class="ltr" style="font-size:8pt; color:#475569;">(Google Drive / Slides / Forms)</span></td>
        <td><strong class="c-green">جاهز ويعمل</strong></td>
        <td>يتيح للمعلم إرفاق روابط موارده الرقمية مباشرة وتمريرها عبر مسار المراجعة الثنائية.</td>
      </tr>
      <tr>
        <td><strong>رفع الملفات المباشر</strong><br /><span class="ltr" style="font-size:8pt; color:#475569;">(Cloud Storage)</span></td>
        <td><strong class="c-yellow">يتطلب تفعيلًا</strong></td>
        <td>يستلزم تفعيل خدمة <span class="ltr">Storage</span> من لوحة تحكم المشروع السحابي ونشر قواعد <code>storage.rules</code> المرفقة بالمشروع.</td>
      </tr>
      <tr>
        <td><strong>النطاق الرسمي لبريد الوزارة</strong></td>
        <td><strong class="c-blue">يُضبط إداريًا</strong></td>
        <td>يتم إدخال نطاقات البريد الرسمية المعتمدة من وزارة التربية في إعدادات المنصة فور صدور الاعتماد الإداري.</td>
      </tr>
      <tr>
        <td><strong>الاعتماد المؤسسي والشعارات</strong></td>
        <td><strong class="c-blue">قرار الوزارة</strong></td>
        <td>اعتماد استخدام الشعار الرسمي لوزارة التربية وتشكيل لجنة المراجعين التربويين الأوائل للمواد الدراسية.</td>
      </tr>
    </tbody>
  </table>

  <div class="callout">
    <strong>خطة التجربة الميدانية المقترحة (<span class="ltr">Pilot Phase</span> — ٤ أسابيع):</strong><br />
    ١) الأسبوع الأول: اعتماد ٤ حسابات اختبارية (معلم، مراجع أول، مراجع ثانٍ، مدير) واستيراد عينة دروس لمادتين.<br />
    ٢) الأسبوعان الثاني والثالث: تجربة رفع ومراجعة ١٥–٢٠ موردًا من مدارس مختارة وقياس زمن الاعتماد الثنائي.<br />
    ٣) الأسبوع الرابع: تفعيل النطاق الرسمي المعتمد وتعميم المنصة تدريجيًا على المراحل الدراسية.
  </div>

</body>
</html>
"""


def main() -> None:
    out_dir = Path("public")
    out_dir.mkdir(parents=True, exist_ok=True)
    html_path = Path("/tmp/creative-teacher-ministry-proposal.html")
    pdf_path = out_dir / "creative-teacher-ministry-proposal.pdf"
    html_content = (
        HTML_TEMPLATE
        .replace("__MOE_URI__", MOE_URI)
        .replace("__GEG_URI__", GEG_URI)
    )
    html_path.write_text(html_content, encoding="utf-8")
    print(f"Wrote {html_path} ({len(html_content)} chars) -> ready for weasyprint {pdf_path}")


if __name__ == "__main__":
    main()
