import { Link } from 'react-router-dom';

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
      <h1 className="font-display text-2xl font-bold text-slate-900">{title}</h1>
      <p className="text-sm text-slate-600">Vista pendiente de implementar.</p>
      <Link to="/" className="text-sm font-semibold text-brand-dark hover:underline">
        Volver al inicio
      </Link>
    </div>
  );
}
