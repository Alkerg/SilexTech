import { etiquetaCampo } from "./ProfilePage";

export default function UserInfoField({
  etiqueta,
  className = '',
  ...props
}: { etiqueta: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`flex flex-col items-stretch gap-1 ${className}`}>
      <span className={etiquetaCampo}>{etiqueta}</span>
      <input
        {...props}
        className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-[1.43] text-slate-900 outline-none focus:border-brand"
      />
    </label>
  );
}