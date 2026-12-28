import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let msg = error.message || 'حدث خطأ غير متوقع في التطبيق.';
    if (msg.includes('Quota exceeded')) {
      msg = 'تم بلوغ الحد اليومي المؤقت لقاعدة البيانات. يُعاد تفعيل الحصة تلقائياً غداً.';
    } else if (msg.startsWith('{') && msg.includes('operationType')) {
      msg = 'تعذر إتمام العملية بسبب الصلاحيات أو الاتصال بقاعدة البيانات. يرجى تسجيل الدخول أو المحاولة لاحقاً.';
    }
    return { hasError: true, message: msg };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#FAF8F2] text-[#12211B] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white border border-[#E2DAC8] rounded-2xl p-8 text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#FAE6E6] text-[#8F1D1D] flex items-center justify-center mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold mb-2">عذراً، حدث خطأ أثناء التشغيل</h1>
            <p className="text-sm text-[#556B62] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B4232] text-[#FAF8F2] rounded-lg text-sm font-semibold hover:bg-[#125B45] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة تحميل المنصة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
