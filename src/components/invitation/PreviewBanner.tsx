export default function PreviewBanner({ text }: { text: string }) {
  return (
    <div className="sticky top-0 z-50 bg-olive-800 px-4 py-2 text-center text-xs font-medium text-ivory-50">
      Mode pratinjau · {text}
    </div>
  );
}
