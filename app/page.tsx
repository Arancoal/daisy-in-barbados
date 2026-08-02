import Image from "next/image";
import { readListing } from "@/lib/data";
import BookingCard from "@/components/BookingCard";

type HomeProps = {
  searchParams?: {
    payment?: string;
  };
};

export default async function Home({ searchParams }: HomeProps) {
  const listing = await readListing();
  const paymentParam = searchParams?.payment;
  const marketing = listing.marketing;
  const [mainImg, ...restImgs] = listing.heroImages;
  const whatsappHref = marketing.whatsappNumber
    ? `https://wa.me/${marketing.whatsappNumber.replace(/\D/g, "")}`
    : "";
  const callHref = marketing.callNumber
    ? `tel:${marketing.callNumber.replace(/[^+\d]/g, "")}`
    : "";
  const stayHighlights = [
    `${listing.guests} guests`,
    `${listing.bedrooms} bedrooms`,
    `${listing.baths} baths`,
    marketing.highlightWalkText
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      {paymentParam === "success" && (
        <div className="mt-4 rounded-xl2 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 fade-up">
          Payment received successfully. The host will confirm your reservation details shortly.
        </div>
      )}
      {paymentParam === "cancelled" && (
        <div className="mt-4 rounded-xl2 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 fade-up">
          Card checkout was cancelled. You can still submit an inquiry or try payment again.
        </div>
      )}

      <header className="flex items-center justify-between py-6 sm:py-8 fade-up">
        <span className="text-brand font-semibold text-3xl tracking-tight">{listing.title}</span>
        <a
          href="/admin"
          className="text-sm text-brand-subtle hover:text-brand-ink underline underline-offset-2"
        >
          Host admin
        </a>
      </header>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-end mb-8 fade-up">
        <div>
          <p className="uppercase tracking-[0.2em] text-xs font-semibold text-brand mb-3">
            {marketing.heroBadge}
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl leading-tight font-semibold mb-4">
            {marketing.heroHeadline}
          </h1>
          <p className="text-brand-subtle text-base sm:text-lg max-w-xl">{listing.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {stayHighlights.map((item) => (
              <span
                key={item}
                className="px-3 py-1.5 rounded-full text-sm border border-brand/20 bg-white/80"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
        <div className="glass-card p-5 sm:p-6 fade-up-2">
          <div className="flex items-center justify-between">
            <p className="text-sm uppercase tracking-wider text-brand-subtle">Guest rating</p>
            <p className="font-semibold">★ {listing.rating.toFixed(2)}</p>
          </div>
          <p className="mt-2 text-sm text-brand-subtle">{listing.reviewCount} verified reviews</p>
          <p className="mt-4 text-brand-ink">
            {marketing.heroIntro}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href="#booking"
              className="inline-block rounded-lg bg-brand text-white px-4 py-2.5 text-sm font-medium hover:bg-brand-dark transition"
            >
              Check availability
            </a>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-lg border border-brand/30 px-4 py-2.5 text-sm font-medium hover:bg-white/80 transition"
              >
                WhatsApp host
              </a>
            )}
            {callHref && (
              <a
                href={callHref}
                className="inline-block rounded-lg border border-brand/30 px-4 py-2.5 text-sm font-medium hover:bg-white/80 transition"
              >
                Call host
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-4 grid-rows-2 gap-2 rounded-xl2 overflow-hidden h-[420px] sm:h-[520px] mb-10 fade-up-2">
        <div className="col-span-2 row-span-2 relative">
          <Image src={mainImg} alt={listing.title} fill className="object-cover" priority />
        </div>
        {restImgs.slice(0, 4).map((src, i) => (
          <div key={i} className="relative">
            <Image src={src} alt={`${listing.title} photo ${i + 2}`} fill className="object-cover" />
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <div className="glass-card p-6 sm:p-7 mb-6 fade-up">
            <div className="flex items-center justify-between border-b border-black/10 pb-6 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold">
                  Entire home hosted by {listing.host.name}
                </h2>
                <p className="text-brand-subtle">
                  {listing.guests} guests · {listing.bedrooms} bedrooms · {listing.beds} beds · {listing.baths} baths
                </p>
              </div>
              <div className="text-right">
                <div className="font-semibold">★ {listing.rating.toFixed(2)}</div>
                <div className="text-sm text-brand-subtle">{listing.reviewCount} reviews</div>
              </div>
            </div>

            {listing.host.isSuperhost && (
              <div className="flex items-center gap-2 mb-6 text-sm">
                <span className="rounded-full bg-brand/10 text-brand px-3 py-1 font-medium">
                  Superhost
                </span>
                <span className="text-brand-subtle">{listing.host.yearsHosting} years hosting</span>
              </div>
            )}

            <p className="text-brand-ink leading-relaxed whitespace-pre-line mb-8">{listing.description}</p>

            <h3 className="section-title">What this place offers</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
              {listing.amenities.map((a) => (
                <div key={a} className="flex items-center gap-2 text-brand-ink">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand" />
                  {a}
                </div>
              ))}
            </div>

            <h3 className="section-title">House rules</h3>
            <ul className="space-y-2 text-brand-ink">
              {listing.houseRules.map((r) => (
                <li key={r} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-ink/40" />
                  {r}
                </li>
              ))}
            </ul>

            <h3 className="section-title mt-8">Location</h3>
            <p className="text-brand-ink">{listing.location}</p>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 fade-up-2">
            <div className="glass-card p-5">
              <p className="text-sm text-brand-subtle">Nightly from</p>
              <p className="text-3xl font-semibold text-brand">${listing.pricing.basePrice}</p>
            </div>
            <div className="glass-card p-5">
              <p className="text-sm text-brand-subtle">Weekend nights</p>
              <p className="text-3xl font-semibold text-brand">${listing.pricing.weekendPrice}</p>
            </div>
            <div className="glass-card p-5">
              <p className="text-sm text-brand-subtle">Cleaning fee</p>
              <p className="text-3xl font-semibold text-brand">${listing.pricing.cleaningFee}</p>
            </div>
          </section>
        </div>

        <div id="booking" className="fade-up-2">
          <BookingCard listing={listing} />
        </div>
      </div>

      <section className="mt-12 glass-card p-6 sm:p-8 fade-up">
        <h2 className="section-title">Why book direct?</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {marketing.valueProps.map((value, i) => (
            <div key={`${value.title}-${i}`}>
              <h3 className="text-lg font-semibold mb-1">{value.title}</h3>
              <p className="text-sm text-brand-subtle">{value.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5 fade-up-2">
        {marketing.testimonials.map((item, i) => (
          <article key={`${item.name}-${i}`} className="glass-card p-5">
            <p className="text-brand-ink text-sm leading-relaxed">"{item.quote}"</p>
            <p className="mt-3 font-semibold text-sm">{item.name}</p>
            <p className="text-xs text-brand-subtle">{item.location}</p>
          </article>
        ))}
      </section>

      <section className="mt-8 glass-card p-6 sm:p-8 fade-up">
        <h2 className="section-title">Frequently asked questions</h2>
        <div className="space-y-4">
          {marketing.faq.map((item, i) => (
            <details key={`${item.question}-${i}`} className="group border-b border-black/10 pb-4">
              <summary className="cursor-pointer list-none font-semibold text-brand-ink">
                {item.question}
              </summary>
              <p className="text-sm text-brand-subtle mt-2">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-black/10 py-6 mt-12 text-sm text-brand-subtle text-center">
        © {new Date().getFullYear()} {listing.title}. Not affiliated with Airbnb.
      </footer>
    </main>
  );
}
