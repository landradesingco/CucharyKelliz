import React from 'react';
import { LayoutDashboard, CheckCircle } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl max-w-md w-full text-center shadow-xl">
        <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center mx-auto mb-4">
          <LayoutDashboard className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">CucharyKelliz</h1>
        <p className="text-slate-400 mb-6">
          Tu panel de control en GitHub + Vercel + Firebase está en línea.
        </p>
        <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-full text-sm font-medium">
          <CheckCircle className="w-4 h-4" />
          Conexión exitosa
        </div>
      </div>
    </div>
  );
}
