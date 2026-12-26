import Link from "next/link";
import { Clock, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";

import {
  FacebookLogo,
  InstagramLogo,
  XLogo,
  YoutubeLogo,
} from "@/components/icons/social-icons";
import { Logo } from "@/components/logo";
import { publicLinks, routes } from "@/lib/navigation";

const socialLinks = [
  { label: "PizzaHub on X", href: "https://x.com/pizzahub", icon: XLogo },
  {
    label: "PizzaHub on Instagram",
    href: "https://www.instagram.com/pizzahub",
    icon: InstagramLogo,
  },
  {
    label: "PizzaHub on Facebook",
    href: "https://www.facebook.com/pizzahub",
    icon: FacebookLogo,
  },
  {
    label: "PizzaHub on YouTube",
    href: "https://www.youtube.com/@pizzahub",
    icon: YoutubeLogo,
  },
];

interface ContactDetail {
  icon: LucideIcon;
  label: string;
  value: string;
  href?: string;
}

const contactDetails: ContactDetail[] = [
  {
    icon: MapPin,
    label: "Visit us",
    value: "742 Crust Avenue, Little Italy, NY 10012",
  },
  {
    icon: Phone,
    label: "Call us",
    value: "+1 (555) 013-0199",
    href: "tel:+15550130199",
  },
  {
    icon: Mail,
    label: "Email us",
    value: "hello@pizzahub.com",
    href: "mailto:hello@pizzahub.com",
  },
  {
    icon: Clock,
    label: "Opening hours",
    value: "Mon – Sun · 11:00 AM – 11:00 PM",
  },
];

const footerHeadingClass =
  "font-heading text-xs font-bold tracking-[0.18em] text-pizza-orange-light uppercase";

const footerLinkClass =
  "text-pizza-cream/70 transition-colors hover:text-pizza-orange-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange-light focus-visible:ring-offset-2 focus-visible:ring-offset-pizza-charcoal rounded-sm";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-pizza-charcoal text-pizza-cream">
      <div className="mx-auto w-full max-w-6xl px-6 pt-14 pb-8 sm:pt-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="space-y-5 lg:col-span-5">
            <Logo onDark />
            <p className="max-w-sm text-sm leading-relaxed text-pizza-cream/65">
              Hand-tossed, stone-baked pizza made with fresh, local ingredients —
              delivered piping hot to your door in 30 minutes or less.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-pizza-cream transition-colors hover:border-pizza-red hover:bg-pizza-red hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange-light focus-visible:ring-offset-2 focus-visible:ring-offset-pizza-charcoal"
                >
                  <Icon className="size-[1.05rem]" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <nav aria-label="Footer" className="lg:col-span-2">
            <h3 className={footerHeadingClass}>Quick Links</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {publicLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={footerLinkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={routes.signIn} className={footerLinkClass}>
                  Sign In
                </Link>
              </li>
              <li>
                <Link href={routes.signUp} className={footerLinkClass}>
                  Sign Up
                </Link>
              </li>
            </ul>
          </nav>

          {/* Contact */}
          <div className="lg:col-span-5">
            <h3 className={footerHeadingClass}>Get In Touch</h3>
            <ul className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {contactDetails.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-white/8 text-pizza-orange-light">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold tracking-wide text-pizza-cream/55 uppercase">
                      {label}
                    </span>
                    {href ? (
                      <a
                        href={href}
                        className="mt-1 block text-sm leading-snug text-pizza-cream/85 transition-colors hover:text-pizza-orange-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange-light focus-visible:ring-offset-2 focus-visible:ring-offset-pizza-charcoal rounded-sm"
                      >
                        {value}
                      </a>
                    ) : (
                      <span className="mt-1 block text-sm leading-snug text-pizza-cream/85">
                        {value}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-pizza-cream/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} PizzaHub. All rights reserved.</p>
          <p>Baked with love. Delivered with speed.</p>
        </div>
      </div>
    </footer>
  );
}
