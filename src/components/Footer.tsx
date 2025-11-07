
import { useEffect, useState } from "react";
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin, Clock } from "lucide-react";

interface FooterSettings {
  businessName: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  socialMedia: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
  };
  operatingHours: {
    [key: string]: { open: string; close: string; closed?: boolean };
  };
  footerLinks: {
    title: string;
    links: { label: string; url: string }[];
  }[];
}

const defaultFooterSettings: FooterSettings = {
  businessName: "Restaurant Name",
  description: "Experience exceptional dining with our finest cuisine and service.",
  email: "contact@restaurant.com",
  phone: "+1 (555) 123-4567",
  address: "123 Main Street, City, State 12345",
  socialMedia: {},
  operatingHours: {
    Monday: { open: "11:00", close: "22:00" },
    Tuesday: { open: "11:00", close: "22:00" },
    Wednesday: { open: "11:00", close: "22:00" },
    Thursday: { open: "11:00", close: "22:00" },
    Friday: { open: "11:00", close: "23:00" },
    Saturday: { open: "10:00", close: "23:00" },
    Sunday: { open: "10:00", close: "21:00" }
  },
  footerLinks: []
};

export function Footer() {
  const [settings, setSettings] = useState<FooterSettings>(defaultFooterSettings);
  const [mounted, setMounted] = useState(false);
  const [currentDay, setCurrentDay] = useState("");

  useEffect(() => {
    setMounted(true);
    const savedSettings = localStorage.getItem("footer_settings");
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
    setCurrentDay(new Date().toLocaleDateString("en-US", { weekday: "long" }));
  }, []);

  const todayHours = currentDay ? settings.operatingHours[currentDay] : null;

  return (
    <footer className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white mt-auto">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Business Info */}
          <div className="space-y-4">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-orange-400 to-orange-600 bg-clip-text text-transparent">
              {settings.businessName}
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              {settings.description}
            </p>
            {/* Social Media */}
            {Object.keys(settings.socialMedia).length > 0 && (
              <div className="flex gap-3 pt-2">
                {settings.socialMedia.facebook && (
                  <a
                    href={settings.socialMedia.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-slate-800 hover:bg-orange-500 flex items-center justify-center transition-all duration-300 hover:scale-110"
                  >
                    <Facebook className="w-5 h-5" />
                  </a>
                )}
                {settings.socialMedia.twitter && (
                  <a
                    href={settings.socialMedia.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-slate-800 hover:bg-orange-500 flex items-center justify-center transition-all duration-300 hover:scale-110"
                  >
                    <Twitter className="w-5 h-5" />
                  </a>
                )}
                {settings.socialMedia.instagram && (
                  <a
                    href={settings.socialMedia.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-slate-800 hover:bg-orange-500 flex items-center justify-center transition-all duration-300 hover:scale-110"
                  >
                    <Instagram className="w-5 h-5" />
                  </a>
                )}
                {settings.socialMedia.linkedin && (
                  <a
                    href={settings.socialMedia.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-slate-800 hover:bg-orange-500 flex items-center justify-center transition-all duration-300 hover:scale-110"
                  >
                    <Linkedin className="w-5 h-5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-orange-400 mb-4">Contact Us</h4>
            <div className="space-y-3">
              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-start gap-3 text-slate-300 hover:text-orange-400 transition-colors group"
                >
                  <Mail className="w-5 h-5 mt-0.5 flex-shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="text-sm">{settings.email}</span>
                </a>
              )}
              {settings.phone && (
                <a
                  href={`tel:${settings.phone}`}
                  className="flex items-start gap-3 text-slate-300 hover:text-orange-400 transition-colors group"
                >
                  <Phone className="w-5 h-5 mt-0.5 flex-shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="text-sm">{settings.phone}</span>
                </a>
              )}
              {settings.address && (
                <div className="flex items-start gap-3 text-slate-300">
                  <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{settings.address}</span>
                </div>
              )}
            </div>
          </div>

          {/* Operating Hours */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-orange-400 mb-4">Operating Hours</h4>
            {mounted && todayHours && currentDay && (
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3 mb-3">
                <div className="flex items-center gap-2 text-orange-400 mb-1">
                  <Clock className="w-4 h-4" />
                  <span className="font-semibold text-sm">Today ({currentDay})</span>
                </div>
                <p className="text-white text-sm ml-6">
                  {todayHours.closed ? "Closed" : `${todayHours.open} - ${todayHours.close}`}
                </p>
              </div>
            )}
            <div className="space-y-2">
              {Object.entries(settings.operatingHours).map(([day, hours]) => (
                <div
                  key={day}
                  className={`flex justify-between text-sm ${
                    mounted && day === currentDay ? "text-orange-400 font-semibold" : "text-slate-400"
                  }`}
                >
                  <span>{day}</span>
                  <span>{hours.closed ? "Closed" : `${hours.open} - ${hours.close}`}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Links */}
          {settings.footerLinks.length > 0 && (
            <div className="space-y-4">
              {settings.footerLinks.map((section, index) => (
                <div key={index}>
                  <h4 className="text-lg font-semibold text-orange-400 mb-3">{section.title}</h4>
                  <ul className="space-y-2">
                    {section.links.map((link, linkIndex) => (
                      <li key={linkIndex}>
                        <a
                          href={link.url}
                          className="text-slate-300 hover:text-orange-400 transition-colors text-sm"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Copyright */}
        <div className="border-t border-slate-700 pt-6">
          <p className="text-center text-slate-400 text-sm">
            © {new Date().getFullYear()} {settings.businessName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
