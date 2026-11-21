import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3 flex items-center justify-between">
      <Link href="/" className="text-2xl font-bold text-primary">
        MedEmergency
      </Link>
      <nav className="hidden md:flex space-x-4">
        <Link href="/" className="text-sm hover:text-primary transition-colors">
          Home
        </Link>
        <Link href="/dashboard" className="text-sm hover:text-primary transition-colors">
          Dashboard
        </Link>
        <Link href="/dashboard/blood-bank" className="text-sm hover:text-primary transition-colors">
          Blood Bank
        </Link>
        <Link href="/about" className="text-sm hover:text-primary transition-colors">
          About
        </Link>
        <Link href="/emergency" className="text-sm hover:text-primary transition-colors">
          911
        </Link>
        <Link href="/login" className="text-sm hover:text-primary transition-colors">
          Sign In
        </Link>
        <Link href="/register" className="text-sm hover:text-primary transition-colors">
          Get Started
        </Link>
      </nav>
      <div className="flex items-center space-x-2">
        <ThemeToggle />
      </div>
    </header>
  );
}
