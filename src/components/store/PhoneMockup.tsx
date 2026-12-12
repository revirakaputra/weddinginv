export default function PhoneMockup({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[9/19] rounded-[2.2rem] border-[7px] border-ink bg-ink shadow-2xl ${className}`}>
      <div className="absolute left-1/2 top-1.5 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-ink" aria-hidden />
      <div className="h-full w-full overflow-hidden rounded-[1.7rem] bg-ivory-50">{children}</div>
    </div>
  );
}
