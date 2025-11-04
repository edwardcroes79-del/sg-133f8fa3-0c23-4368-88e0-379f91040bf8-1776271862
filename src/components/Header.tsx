import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, Home, Users, QrCode, LogOut, Utensils, X } from "lucide-react";
import { ThemeSwitch } from "@/components/ThemeSwitch";

interface HeaderProps {
  isStaffAuthenticated?: boolean;
  onLogout?: () => void;
}

export function Header({ isStaffAuthenticated, onLogout }: HeaderProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/guest", label: "Guest", icon: Users },
    { href: "/qr-codes", label: "QR Codes", icon: QrCode },
  ];

  const isActive = (path: string) => router.pathname === path;

  const handleNavClick = (href: string) => {
    setMobileMenuOpen(false);
    if (href && typeof href === "string") {
      router.push(href);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200/50 bg-white/80 backdrop-blur-xl shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link 
            href="/" 
            className="flex items-center gap-3 hover:opacity-80 transition-opacity group"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow">
              <Utensils className="w-5 h-5 text-white" />
            </div>
            <div className="hidden sm:block">
              <div className="text-xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Restaurant App
              </div>
              <div className="text-xs text-gray-500 -mt-0.5">Smart Service System</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant="ghost"
                    className={`gap-2 transition-all ${
                      active
                        ? "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-blue-600 font-semibold"
                        : "hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
            {isStaffAuthenticated ? (
              <Button
                variant="ghost"
                onClick={onLogout}
                className="gap-2 text-red-600 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            ) : (
              <Link href="/staff/login">
                <Button
                  variant="ghost"
                  className={`gap-2 ${
                    isActive("/staff/login") || isActive("/staff")
                      ? "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-blue-600 font-semibold"
                      : "hover:bg-gray-100"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Staff
                </Button>
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <ThemeSwitch />
            </div>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[320px]">
                <div className="flex flex-col gap-6 mt-8">
                  <div className="flex items-center gap-3 pb-4 border-b border-gray-200">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                      <Utensils className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-lg font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                        Restaurant App
                      </div>
                      <div className="text-xs text-gray-500">Smart Service</div>
                    </div>
                  </div>

                  <nav className="flex flex-col gap-2">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.href);
                      return (
                        <Button
                          key={item.href}
                          variant="ghost"
                          onClick={() => handleNavClick(item.href)}
                          className={`justify-start gap-3 h-12 text-base ${
                            active
                              ? "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-blue-600 font-semibold"
                              : "hover:bg-gray-100"
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          {item.label}
                        </Button>
                      );
                    })}
                    {isStaffAuthenticated ? (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onLogout?.();
                        }}
                        className="justify-start gap-3 h-12 text-base text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="w-5 h-5" />
                        Logout
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() => handleNavClick("/staff/login")}
                        className={`justify-start gap-3 h-12 text-base ${
                          isActive("/staff/login") || isActive("/staff")
                            ? "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-blue-600 font-semibold"
                            : "hover:bg-gray-100"
                        }`}
                      >
                        <Users className="w-5 h-5" />
                        Staff Login
                      </Button>
                    )}
                  </nav>

                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between px-3 py-2">
                      <span className="text-sm font-medium text-gray-700">Theme</span>
                      <ThemeSwitch />
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
