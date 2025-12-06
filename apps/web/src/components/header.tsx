import { ModeToggle } from "./mode-toggle";

export default function Header() {
  return (
    <div className="flex flex-row items-center justify-between border-b px-6 py-4">
      <h1 className="font-bold text-2xl">PDFman</h1>
      <div className="flex items-center gap-2">
        <ModeToggle />
      </div>
    </div>
  );
}
