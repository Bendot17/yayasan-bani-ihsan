import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let friendly = error.message || 'Terjadi kesalahan yang tidak terduga.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        if (parsed.error.toLowerCase().includes('permission')) {
          friendly = `Akses database dibatasi (${parsed.operationType || 'read'} pada ${parsed.path || 'koleksi'}). Pastikan akun admin sudah masuk dengan email terverifikasi.`;
        } else {
          friendly = parsed.error;
        }
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: friendly };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Portal ErrorBoundary:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F7F5] flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-[#DFE4E0] p-8">
            <div className="flex items-center gap-3 text-[#78350F] mb-4">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span className="text-sm font-semibold">Gangguan Memuat Halaman</span>
            </div>
            <h1 className="font-serif text-2xl text-[#111815] mb-3">
              Portal Yayasan Bani Ihsan perlu dimuat ulang
            </h1>
            <p className="text-sm text-[#4B5650] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#14532D] text-white text-sm font-medium hover:bg-[#0E3D21] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
