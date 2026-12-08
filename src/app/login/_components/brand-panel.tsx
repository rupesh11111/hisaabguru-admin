import { Check } from 'lucide-react';

const HIGHLIGHTS = [
  {
    title: 'Global product catalog',
    text: 'Review, approve and merge the items every shop scans.',
  },
  {
    title: 'Shops and users',
    text: 'Memberships, roles and permissions across every dukaan.',
  },
  {
    title: 'Plans and releases',
    text: 'Subscription limits, referrals and app versions in one place.',
  },
];

/** Logo + product name, as the sidebar shows it. `light` for the green panel. */
export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- static 128px asset; next/image adds nothing here. */}
      <img src="/logo.png" alt="" width={44} height={44} className="size-11 rounded-xl shadow-sm" />
      <span>
        <span
          className={`block text-lg leading-tight font-extrabold ${light ? 'text-white' : 'text-ink'}`}>
          hisaabGuru
        </span>
        <span
          className={`block text-[11px] font-bold tracking-[0.14em] uppercase ${
            light ? 'text-white/75' : 'text-muted'
          }`}>
          Admin console
        </span>
      </span>
    </div>
  );
}

/** The green brand side of the split layout — desktop only. */
export function BrandPanel() {
  return (
    <section className="sidebar-brand relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/5"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-20 size-[28rem] rounded-full bg-accent/10"
      />

      <div className="relative">
        <BrandMark light />
      </div>

      <div className="relative my-auto max-w-md py-12">
        <h2 className="text-4xl leading-tight font-black tracking-tight">
          Run the platform behind every dukaan.
        </h2>
        <p className="mt-4 text-base text-white/80">
          One place to keep the catalog clean and the shops, users and plans in order.
        </p>

        <ul className="mt-10 flex flex-col gap-5">
          {HIGHLIGHTS.map((h) => (
            <li key={h.title} className="flex gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-brand-deep">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <span>
                <span className="block font-semibold">{h.title}</span>
                <span className="block text-sm text-white/70">{h.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-white/60">
        © {new Date().getFullYear()} hisaabGuru · Restricted to authorised staff
      </p>
    </section>
  );
}
