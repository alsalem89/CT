import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع في التطبيق.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#0B1F3A] mb-2">
              تعذر تحميل هذا القسم
            </h1>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              واجهت المنصة خطأً تقنيًا أثناء الاتصال بالبيانات. يمكنك إعادة تحميل الصفحة للمتابعة.
            </p>
            <details className="text-right bg-slate-50 border border-slate-200 rounded-lg p-3 mb-6 text-xs text-slate-600 overflow-auto max-h-40">
              <summary className="cursor-pointer font-semibold text-slate-800">
                تفاصيل تقنية للمسؤول
              </summary>
              <pre className="mt-2 whitespace-pre-wrap break-all font-mono text-[11px]">
                {this.state.message}
              </pre>
            </details>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium rounded-lg hover:bg-[#132F54] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تحميل المنصة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
