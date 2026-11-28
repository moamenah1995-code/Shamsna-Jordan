import React from 'react';

interface FooterProps {
  onOpenLeadModal: () => void;
  onOpenReportModal: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLeadModal, onOpenReportModal }) => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-800">
          <div className="md:col-span-5">
            <div className="font-display text-xl font-extrabold text-white mb-3">
              شمسنا الأردن
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              منصة استرشادية وهندسية مستقلة لحساب جدوى أنظمة الطاقة الشمسية في المملكة الأردنية الهاشمية وفق بيانات الإشعاع الشمسي وشرائح التعرفة الكهربائية المعتمدة.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-bold text-white mb-3">روابط سريعة</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#calculator" className="hover:text-amber-400 transition-colors">
                  الحاسبة التفاعلية
                </a>
              </li>
              <li>
                <a href="#engineering-report" className="hover:text-amber-400 transition-colors">
                  التقرير الهندسي والمالي
                </a>
              </li>
              <li>
                <a href="#utilities-guide" className="hover:text-amber-400 transition-colors">
                  دليل JEPCO و IDECO و EDCO
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-amber-400 transition-colors">
                  الأسئلة الشائعة
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-display text-sm font-bold text-white mb-3">الخدمات الهندسية</h3>
            <div className="space-y-2.5 text-sm">
              <button
                type="button"
                onClick={onOpenLeadModal}
                className="block text-right text-amber-400 hover:text-amber-300 font-medium transition-colors cursor-pointer"
              >
                طلب 3 عروض أسعار من شركات معتمدة ←
              </button>
              <button
                type="button"
                onClick={onOpenReportModal}
                className="block text-right text-emerald-400 hover:text-emerald-300 font-medium transition-colors cursor-pointer"
              >
                طلب الدراسة الهندسية والمالية المفصلة (PDF) ←
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} شمسنا الأردن · جميع الحسابات استرشادية وتخضع للمعاينة الميدانية وموافقات شركة الكهرباء المختصة.
          </p>
          <p className="tabular-nums">
            معامل الأداء المعتمد: PR = 0.81 · تدهور سنوي 0.5%
          </p>
        </div>
      </div>
    </footer>
  );
};
