export default function SkeletonDetail() {
  return (
    <div className="flex animate-pulse flex-col gap-8">
      <div className="h-4 w-56 rounded bg-slate-200" />
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 md:items-start lg:gap-8">
        <div className="aspect-square w-full rounded-xl border border-slate-200 bg-white" />
        <div className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-2">
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="h-9 w-3/4 rounded bg-slate-200" />
          </div>
          <div className="flex flex-col gap-6">
            <div className="h-10 w-40 rounded bg-slate-200" />
            <div className="h-11 w-full rounded-md bg-slate-200" />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="h-6 w-32 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-5/6 rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-200" />
      </div>
    </div>
  );
}
