"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Comp, Listing } from "@/lib/data";
import type { RateSuggestion } from "@/lib/pricing";

type Tab =
  | "pricing"
  | "availability"
  | "photos"
  | "content"
  | "marketing"
  | "access"
  | "payments"
  | "inquiries"
  | "rates";

const TABS: { id: Tab; label: string }[] = [
  { id: "pricing", label: "Pricing" },
  { id: "availability", label: "Availability" },
  { id: "photos", label: "Photos" },
  { id: "content", label: "Description & Amenities" },
  { id: "marketing", label: "Marketing" },
  { id: "access", label: "Admin Access" },
  { id: "payments", label: "Payments" },
  { id: "inquiries", label: "Inquiries" },
  { id: "rates", label: "Rate Suggestions" }
];

export default function AdminDashboard() {
  const [listing, setListing] = useState<Listing | null>(null);
  const [tab, setTab] = useState<Tab>("pricing");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [saveError, setSaveError] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/listing")
      .then((r) => r.json())
      .then(setListing);
  }, []);

  async function save(patch: Partial<Listing>) {
    setSaving(true);
    setSavedMsg("");
    setSaveError("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch("/api/listing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
        signal: controller.signal
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setSaveError("Session expired. Please log in again.");
        } else {
          setSaveError(data?.error || "Could not save changes.");
        }
        return;
      }

      setListing(data);
      setSavedMsg("Saved ✓");
      setTimeout(() => setSavedMsg(""), 2000);
    } catch (err) {
      setSaveError(
        err instanceof DOMException && err.name === "AbortError"
          ? "Save timed out. Check connection and try again."
          : "Could not reach the server. Try again."
      );
    } finally {
      clearTimeout(timeout);
      setSaving(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  if (!listing) {
    return <div className="p-10 text-brand-subtle">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-brand font-bold text-lg">{listing.title}</span>
            <span className="text-brand-subtle text-sm ml-2">Host admin</span>
          </div>
          <div className="flex items-center gap-4">
            {savedMsg && <span className="text-sm text-green-600">{savedMsg}</span>}
            {saveError && <span className="text-sm text-red-600">{saveError}</span>}
            <a href="/" target="_blank" className="text-sm text-brand-subtle hover:underline" rel="noreferrer">
              View live site ↗
            </a>
            <button onClick={logout} className="text-sm text-brand-subtle hover:text-brand-ink">
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <nav className="flex gap-1 mb-8 border-b overflow-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition whitespace-nowrap ${
                tab === t.id
                  ? "border-brand text-brand"
                  : "border-transparent text-brand-subtle hover:text-brand-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === "pricing" && <PricingTab listing={listing} save={save} saving={saving} />}
        {tab === "availability" && <AvailabilityTab listing={listing} save={save} saving={saving} />}
        {tab === "photos" && <PhotosTab listing={listing} save={save} saving={saving} />}
        {tab === "content" && <ContentTab listing={listing} save={save} saving={saving} />}
        {tab === "marketing" && <MarketingTab listing={listing} save={save} saving={saving} />}
        {tab === "access" && <AccessTab listing={listing} save={save} saving={saving} />}
        {tab === "payments" && <PaymentsTab listing={listing} save={save} saving={saving} />}
        {tab === "inquiries" && <InquiriesTab listing={listing} />}
        {tab === "rates" && <RatesTab listing={listing} save={save} saving={saving} />}
      </div>
    </div>
  );
}

function Card({ children, maxWidth = "max-w-3xl" }: { children: React.ReactNode; maxWidth?: string }) {
  return <div className={`bg-white border rounded-xl2 p-6 ${maxWidth}`}>{children}</div>;
}

function SaveButton({ onClick, saving }: { onClick: () => void; saving: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={saving}
      className="bg-brand hover:bg-brand-dark text-white font-medium rounded-lg px-5 py-2.5 transition disabled:opacity-60"
    >
      {saving ? "Saving…" : "Save changes"}
    </button>
  );
}

function PricingTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [pricing, setPricing] = useState(listing.pricing);

  return (
    <Card maxWidth="max-w-2xl">
      <h2 className="text-lg font-semibold mb-4">Nightly pricing</h2>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <Field label="Base price / night (USD)">
          <input
            type="number"
            value={pricing.basePrice}
            onChange={(e) => setPricing({ ...pricing, basePrice: Number(e.target.value) })}
            className="input"
          />
        </Field>
        <Field label="Weekend price / night (USD)">
          <input
            type="number"
            value={pricing.weekendPrice}
            onChange={(e) => setPricing({ ...pricing, weekendPrice: Number(e.target.value) })}
            className="input"
          />
        </Field>
        <Field label="Cleaning fee (USD)">
          <input
            type="number"
            value={pricing.cleaningFee}
            onChange={(e) => setPricing({ ...pricing, cleaningFee: Number(e.target.value) })}
            className="input"
          />
        </Field>
        <Field label="Minimum nights">
          <input
            type="number"
            value={pricing.minNights}
            onChange={(e) => setPricing({ ...pricing, minNights: Number(e.target.value) })}
            className="input"
          />
        </Field>
      </div>
      <p className="text-xs text-brand-subtle mb-4">Last updated: {pricing.lastUpdated}</p>
      <SaveButton
        saving={saving}
        onClick={() =>
          save({ pricing: { ...pricing, lastUpdated: new Date().toISOString().slice(0, 10) } })
        }
      />
    </Card>
  );
}

function AvailabilityTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [dates, setDates] = useState<string[]>(listing.blockedDates);
  const [newDate, setNewDate] = useState("");
  const [icalUrl, setIcalUrl] = useState("");
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [importingIcal, setImportingIcal] = useState(false);
  const [icalMsg, setIcalMsg] = useState("");

  function addDate() {
    if (newDate && !dates.includes(newDate)) {
      setDates([...dates, newDate].sort());
      setNewDate("");
    }
  }

  function removeDate(d: string) {
    setDates(dates.filter((x) => x !== d));
  }

  async function importIcal() {
    if (!icalUrl.trim()) {
      setIcalMsg("Enter an iCal URL first.");
      return;
    }

    setImportingIcal(true);
    setIcalMsg("");

    const res = await fetch("/api/availability/import-ical", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ icalUrl: icalUrl.trim(), mode: importMode })
    });

    const data = await res.json().catch(() => ({}));
    setImportingIcal(false);

    if (!res.ok) {
      setIcalMsg(data?.error || "Could not import iCal.");
      return;
    }

    setDates(Array.isArray(data?.blockedDates) ? data.blockedDates : dates);
    setIcalMsg(`Imported ${data?.importedCount || 0} blocked dates from iCal.`);
  }

  return (
    <Card maxWidth="max-w-2xl">
      <h2 className="text-lg font-semibold mb-4">Blocked dates</h2>
      <p className="text-sm text-brand-subtle mb-4">
        Dates guests won&apos;t be able to request. You can also import blocked dates from an Airbnb iCal feed.
      </p>
      <div className="flex gap-2 mb-4">
        <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="input" />
        <button onClick={addDate} className="border rounded-lg px-4 text-sm font-medium hover:bg-gray-50">
          Add
        </button>
      </div>
      <ul className="space-y-2 mb-4">
        {dates.map((d) => (
          <li key={d} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 text-sm">
            {d}
            <button onClick={() => removeDate(d)} className="text-red-600 hover:underline">
              Remove
            </button>
          </li>
        ))}
        {dates.length === 0 && <p className="text-sm text-brand-subtle">No blocked dates.</p>}
      </ul>

      <div className="mt-6 border-t pt-5">
        <h3 className="text-base font-semibold mb-2">Import Airbnb iCal</h3>
        <p className="text-xs text-brand-subtle mb-3">
          Paste the iCal export URL from Airbnb. Merge keeps existing blocked dates, Replace overwrites them.
        </p>

        <Field label="iCal URL">
          <input
            value={icalUrl}
            onChange={(e) => setIcalUrl(e.target.value)}
            placeholder="https://.../calendar.ics"
            className="input"
          />
        </Field>

        <div className="flex flex-wrap gap-4 mb-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={importMode === "merge"}
              onChange={() => setImportMode("merge")}
            />
            Merge with existing blocked dates
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={importMode === "replace"}
              onChange={() => setImportMode("replace")}
            />
            Replace blocked dates
          </label>
        </div>

        <button
          type="button"
          onClick={importIcal}
          disabled={importingIcal}
          className="border rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
        >
          {importingIcal ? "Importing..." : "Import iCal now"}
        </button>

        {icalMsg && <p className="text-sm text-brand-subtle mt-3">{icalMsg}</p>}
      </div>

      <SaveButton saving={saving} onClick={() => save({ blockedDates: dates })} />
    </Card>
  );
}

function PhotosTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [images, setImages] = useState<string[]>(listing.heroImages);
  const [newUrl, setNewUrl] = useState("");

  function addImage() {
    if (newUrl) {
      setImages([...images, newUrl]);
      setNewUrl("");
    }
  }

  function removeImage(i: number) {
    setImages(images.filter((_, idx) => idx !== i));
  }

  return (
    <Card maxWidth="max-w-3xl">
      <h2 className="text-lg font-semibold mb-4">Photos</h2>
      <p className="text-sm text-brand-subtle mb-4">
        First photo is the hero image. Paste image URLs.
      </p>
      <div className="grid grid-cols-2 gap-3 mb-4">
        {images.map((src, i) => (
          <div key={i} className="relative border rounded-lg overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="w-full h-32 object-cover" />
            <button
              onClick={() => removeImage(i)}
              className="absolute top-1 right-1 bg-white/90 text-red-600 text-xs rounded px-2 py-1"
            >
              Remove
            </button>
            {i === 0 && (
              <span className="absolute top-1 left-1 bg-brand text-white text-xs rounded px-2 py-1">
                Hero
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-2 mb-4">
        <input
          placeholder="https://..."
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          className="input flex-1"
        />
        <button onClick={addImage} className="border rounded-lg px-4 text-sm font-medium hover:bg-gray-50">
          Add
        </button>
      </div>
      <SaveButton saving={saving} onClick={() => save({ heroImages: images })} />
    </Card>
  );
}

function ContentTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [description, setDescription] = useState(listing.description);
  const [amenities, setAmenities] = useState(listing.amenities.join("\n"));
  const [hasPool, setHasPool] = useState(listing.hasPool);

  return (
    <Card maxWidth="max-w-2xl">
      <h2 className="text-lg font-semibold mb-4">Description & amenities</h2>
      <Field label="Description">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={6}
          className="input"
        />
      </Field>
      <Field label="Amenities (one per line)">
        <textarea
          value={amenities}
          onChange={(e) => setAmenities(e.target.value)}
          rows={6}
          className="input"
        />
      </Field>
      <label className="flex items-center gap-2 mb-4 text-sm">
        <input type="checkbox" checked={hasPool} onChange={(e) => setHasPool(e.target.checked)} />
        This property has a pool
      </label>
      <SaveButton
        saving={saving}
        onClick={() =>
          save({
            description,
            amenities: amenities
              .split("\n")
              .map((a) => a.trim())
              .filter(Boolean),
            hasPool
          })
        }
      />
    </Card>
  );
}

function MarketingTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [marketing, setMarketing] = useState(listing.marketing);

  const [valuePropsText, setValuePropsText] = useState(
    listing.marketing.valueProps.map((x) => `${x.title} | ${x.body}`).join("\n")
  );
  const [testimonialsText, setTestimonialsText] = useState(
    listing.marketing.testimonials.map((x) => `${x.name} | ${x.location} | ${x.quote}`).join("\n")
  );
  const [faqText, setFaqText] = useState(
    listing.marketing.faq.map((x) => `${x.question} | ${x.answer}`).join("\n")
  );

  return (
    <Card maxWidth="max-w-3xl">
      <h2 className="text-lg font-semibold mb-4">Homepage marketing sections</h2>

      <Field label="Hero badge">
        <input
          value={marketing.heroBadge}
          onChange={(e) => setMarketing({ ...marketing, heroBadge: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="Hero headline">
        <input
          value={marketing.heroHeadline}
          onChange={(e) => setMarketing({ ...marketing, heroHeadline: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="Hero intro">
        <textarea
          value={marketing.heroIntro}
          onChange={(e) => setMarketing({ ...marketing, heroIntro: e.target.value })}
          rows={3}
          className="input"
        />
      </Field>

      <Field label="Fourth highlight chip text">
        <input
          value={marketing.highlightWalkText}
          onChange={(e) => setMarketing({ ...marketing, highlightWalkText: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="WhatsApp number (country code + number, no spaces preferred)">
        <input
          value={marketing.whatsappNumber}
          onChange={(e) => setMarketing({ ...marketing, whatsappNumber: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="Call phone number (display format)">
        <input
          value={marketing.callNumber}
          onChange={(e) => setMarketing({ ...marketing, callNumber: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="Why book direct cards (one per line: title | body)">
        <textarea
          value={valuePropsText}
          onChange={(e) => setValuePropsText(e.target.value)}
          rows={4}
          className="input"
        />
      </Field>

      <Field label="Testimonials (one per line: name | location | quote)">
        <textarea
          value={testimonialsText}
          onChange={(e) => setTestimonialsText(e.target.value)}
          rows={5}
          className="input"
        />
      </Field>

      <Field label="FAQ entries (one per line: question | answer)">
        <textarea
          value={faqText}
          onChange={(e) => setFaqText(e.target.value)}
          rows={5}
          className="input"
        />
      </Field>

      <SaveButton
        saving={saving}
        onClick={() =>
          save({
            marketing: {
              ...marketing,
              valueProps: valuePropsText
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean)
                .map((line) => {
                  const [title, ...rest] = line.split("|");
                  return {
                    title: (title || "").trim(),
                    body: rest.join("|").trim()
                  };
                })
                .filter((x) => x.title && x.body),
              testimonials: testimonialsText
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean)
                .map((line) => {
                  const [name, location, ...rest] = line.split("|");
                  return {
                    name: (name || "").trim(),
                    location: (location || "").trim(),
                    quote: rest.join("|").trim()
                  };
                })
                .filter((x) => x.name && x.location && x.quote),
              faq: faqText
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean)
                .map((line) => {
                  const [question, ...rest] = line.split("|");
                  return {
                    question: (question || "").trim(),
                    answer: rest.join("|").trim()
                  };
                })
                .filter((x) => x.question && x.answer)
            }
          })
        }
      />
    </Card>
  );
}

function AccessTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [emailsText, setEmailsText] = useState(
    (listing.adminAccess?.allowedEmails || []).join("\n")
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userPasswordConfirm, setUserPasswordConfirm] = useState("");
  const [userPasswordSaving, setUserPasswordSaving] = useState(false);
  const [userPasswordMsg, setUserPasswordMsg] = useState("");

  function generateStrongPassword() {
    const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
    const bytes = new Uint32Array(16);
    crypto.getRandomValues(bytes);
    let result = "";
    for (let i = 0; i < bytes.length; i += 1) {
      result += charset[bytes[i] % charset.length];
    }
    setNewPassword(result);
    setConfirmPassword(result);
    setPasswordMsg("Generated a temporary password. Save it in your password manager.");
  }

  async function updatePassword() {
    if (newPassword.length < 10) {
      setPasswordMsg("New password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg("New password and confirmation do not match.");
      return;
    }

    setPasswordSaving(true);
    setPasswordMsg("");

    const res = await fetch("/api/admin/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword })
    });

    setPasswordSaving(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPasswordMsg(data?.error || "Could not update password");
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMsg("Password updated successfully.");
  }

  async function setPerAdminPassword() {
    if (!userEmail.trim()) {
      setUserPasswordMsg("Select an admin email first.");
      return;
    }
    if (userPassword.length < 10) {
      setUserPasswordMsg("Password must be at least 10 characters.");
      return;
    }
    if (userPassword !== userPasswordConfirm) {
      setUserPasswordMsg("Password and confirmation do not match.");
      return;
    }

    setUserPasswordSaving(true);
    setUserPasswordMsg("");

    const res = await fetch("/api/admin/users/password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userEmail, newPassword: userPassword })
    });

    setUserPasswordSaving(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setUserPasswordMsg(data?.error || "Could not set per-admin password.");
      return;
    }

    setUserPassword("");
    setUserPasswordConfirm("");
    setUserPasswordMsg(`Password updated for ${userEmail}.`);
  }

  return (
    <Card maxWidth="max-w-2xl">
      <h2 className="text-lg font-semibold mb-4">Admin access control</h2>
      <p className="text-sm text-brand-subtle mb-4">
        Only emails listed here can sign in and make changes. Enter one email per line.
      </p>

      <Field label="Allowed admin emails">
        <textarea
          value={emailsText}
          onChange={(e) => setEmailsText(e.target.value)}
          rows={6}
          className="input"
          placeholder="owner@example.com"
        />
      </Field>

      <div className="text-xs text-brand-subtle mb-4 rounded-lg bg-amber-50 p-3 border border-amber-200">
        Keep at least one valid email to avoid locking yourself out. Existing sessions remain valid until expiry.
      </div>

      <SaveButton
        saving={saving}
        onClick={() =>
          save({
            adminAccess: {
              ...(listing.adminAccess || {}),
              allowedEmails: emailsText
                .split("\n")
                .map((line) => line.trim().toLowerCase())
                .filter(Boolean)
            }
          })
        }
      />

      <div className="mt-8 border-t pt-6">
        <h3 className="text-base font-semibold mb-3">Reset admin password</h3>
        <p className="text-sm text-brand-subtle mb-4">
          This updates the shared admin password used at sign-in. Existing sessions stay active until they expire.
        </p>

        <Field label="Current password">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="input"
          />
        </Field>

        <Field label="New password (min 10 characters)">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Confirm new password">
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="input"
          />
        </Field>

        <div className="flex flex-wrap gap-3 items-center">
          <button
            onClick={updatePassword}
            disabled={passwordSaving}
            className="bg-brand hover:bg-brand-dark text-white font-medium rounded-lg px-5 py-2.5 transition disabled:opacity-60"
          >
            {passwordSaving ? "Updating..." : "Update password"}
          </button>
          <button
            onClick={generateStrongPassword}
            type="button"
            className="border rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Generate strong password
          </button>
        </div>

        {passwordMsg && <p className="text-sm mt-3 text-brand-subtle">{passwordMsg}</p>}
      </div>

      <div className="mt-8 border-t pt-6">
        <h3 className="text-base font-semibold mb-3">Per-admin passwords</h3>
        <p className="text-sm text-brand-subtle mb-4">
          Set individual passwords per allowed admin email. If not set, the shared password still works.
        </p>

        <Field label="Admin email">
          <select
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            className="input"
          >
            <option value="">Select admin email</option>
            {(listing.adminAccess?.allowedEmails || []).map((email) => (
              <option key={email} value={email}>
                {email}
              </option>
            ))}
          </select>
        </Field>

        <Field label="New per-admin password (min 10 characters)">
          <input
            type="password"
            value={userPassword}
            onChange={(e) => setUserPassword(e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Confirm per-admin password">
          <input
            type="password"
            value={userPasswordConfirm}
            onChange={(e) => setUserPasswordConfirm(e.target.value)}
            className="input"
          />
        </Field>

        <button
          type="button"
          onClick={setPerAdminPassword}
          disabled={userPasswordSaving}
          className="bg-brand hover:bg-brand-dark text-white font-medium rounded-lg px-5 py-2.5 transition disabled:opacity-60"
        >
          {userPasswordSaving ? "Saving..." : "Set per-admin password"}
        </button>

        {userPasswordMsg && <p className="text-sm mt-3 text-brand-subtle">{userPasswordMsg}</p>}
      </div>
    </Card>
  );
}

function PaymentsTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [payments, setPayments] = useState(listing.payments);
  const [validatingStripe, setValidatingStripe] = useState(false);
  const [stripeValidationMsg, setStripeValidationMsg] = useState("");
  const [configMsg, setConfigMsg] = useState("");
  const [paymentConfig, setPaymentConfig] = useState<{
    siteBaseUrl: string;
    siteBaseConfigured: boolean;
    successUrlDefault: string;
    cancelUrlDefault: string;
    webhookUrl: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/payments/config")
      .then((r) => r.json())
      .then((cfg) => {
        setPaymentConfig(cfg);

        setPayments((current) => {
          const next = { ...current };
          if (!current.successUrl || current.successUrl.includes("localhost")) {
            next.successUrl = cfg.successUrlDefault;
          }
          if (!current.cancelUrl || current.cancelUrl.includes("localhost")) {
            next.cancelUrl = cfg.cancelUrlDefault;
          }
          return next;
        });
      })
      .catch(() => {
        setConfigMsg("Could not load payment defaults.");
      });
  }, []);

  const latestInquiries = [...listing.inquiries]
    .slice()
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 15);

  async function validateStripe() {
    setValidatingStripe(true);
    setStripeValidationMsg("");

    const res = await fetch("/api/payments/validate", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setValidatingStripe(false);

    if (!res.ok || !data?.ok) {
      setStripeValidationMsg(data?.error || "Stripe validation failed");
      return;
    }

    const amount =
      typeof data.unitAmount === "number"
        ? `${(data.unitAmount / 100).toFixed(2)} ${String(data.currency || "").toUpperCase()}`
        : "n/a";
    const recurring = data.recurring ? "recurring" : "one-time";
    const webhookHint = data.webhookUrlHint ? ` | webhook: ${data.webhookUrlHint}` : "";

    setStripeValidationMsg(`Connected: ${data.productName} (${amount}, ${recurring})${webhookHint}`);
  }

  async function copyToClipboard(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setConfigMsg(`${label} copied.`);
    } catch {
      setConfigMsg(`Could not copy ${label.toLowerCase()}.`);
    }
  }

  function applySuggestedReturnUrls() {
    if (!paymentConfig) return;
    setPayments((current) => ({
      ...current,
      successUrl: paymentConfig.successUrlDefault,
      cancelUrl: paymentConfig.cancelUrlDefault
    }));
    setConfigMsg("Applied suggested success/cancel URLs.");
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Card maxWidth="max-w-2xl">
      <h2 className="text-lg font-semibold mb-4">Payments</h2>
      <p className="text-sm text-brand-subtle mb-4">
        Inquiry-only is the default for rental sites. Stripe adds a secure hosted card checkout button to the booking form.
      </p>

      <Field label="Payment mode">
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={payments.provider === "inquiry_only"}
              onChange={() => setPayments({ ...payments, provider: "inquiry_only" })}
            />
            Inquiry only
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={payments.provider === "stripe_checkout"}
              onChange={() => setPayments({ ...payments, provider: "stripe_checkout" })}
            />
            Stripe Checkout
          </label>
        </div>
      </Field>

      <label className="flex items-center gap-2 mb-4 text-sm">
        <input
          type="checkbox"
          checked={payments.enabled}
          onChange={(e) => setPayments({ ...payments, enabled: e.target.checked })}
        />
        Enable card checkout button on public booking form
      </label>

      <Field label="Checkout button label">
        <input
          value={payments.paymentLabel}
          onChange={(e) => setPayments({ ...payments, paymentLabel: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="Stripe Price ID (example: price_12345)">
        <input
          value={payments.stripePriceId}
          onChange={(e) => setPayments({ ...payments, stripePriceId: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="Success URL">
        <input
          value={payments.successUrl}
          onChange={(e) => setPayments({ ...payments, successUrl: e.target.value })}
          className="input"
        />
      </Field>

      <Field label="Cancel URL">
        <input
          value={payments.cancelUrl}
          onChange={(e) => setPayments({ ...payments, cancelUrl: e.target.value })}
          className="input"
        />
      </Field>

      <div className="text-xs text-brand-subtle mb-4 rounded-lg bg-gray-50 p-3 border">
        Also set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in your environment before enabling Stripe mode.
      </div>

      {paymentConfig && (
        <div className="text-xs text-brand-subtle mb-4 rounded-lg bg-blue-50 p-3 border border-blue-200 space-y-2">
          <p>
            Site base URL: {paymentConfig.siteBaseUrl}
            {!paymentConfig.siteBaseConfigured && " (derived from current request; set SITE_BASE_URL in production)"}
          </p>
          <p>Stripe webhook endpoint: {paymentConfig.webhookUrl}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyToClipboard(paymentConfig.webhookUrl, "Webhook URL")}
              className="border rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-white"
            >
              Copy webhook URL
            </button>
            <button
              type="button"
              onClick={applySuggestedReturnUrls}
              className="border rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-white"
            >
              Use suggested success/cancel URLs
            </button>
          </div>
        </div>
      )}

      {configMsg && <p className="text-xs text-brand-subtle mb-3">{configMsg}</p>}

      <div className="flex items-center gap-3 mb-4">
        <button
          type="button"
          onClick={validateStripe}
          disabled={validatingStripe}
          className="border rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
        >
          {validatingStripe ? "Validating..." : "Validate Stripe setup"}
        </button>
        {stripeValidationMsg && <p className="text-sm text-brand-subtle">{stripeValidationMsg}</p>}
      </div>

      <SaveButton saving={saving} onClick={() => save({ payments })} />
      </Card>

      <Card maxWidth="max-w-3xl">
        <h3 className="text-lg font-semibold mb-2">Recent inquiries and payments</h3>
        <p className="text-sm text-brand-subtle mb-4">
          Stripe payments are marked as paid when your Stripe webhook calls /api/payments/webhook.
        </p>
        <div className="space-y-3">
          {latestInquiries.length === 0 && (
            <p className="text-sm text-brand-subtle">No inquiries yet.</p>
          )}
          {latestInquiries.map((item, idx) => (
            <div key={item.id || `${item.email}-${item.date}-${idx}`} className="border rounded-lg p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-semibold">{item.name}</span>
                <span className="text-brand-subtle">{item.email}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 border">
                  {item.source === "stripe_checkout" ? "Stripe checkout" : "Form inquiry"}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border ${
                    item.paymentStatus === "paid"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : item.paymentStatus === "pending"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : item.paymentStatus === "failed"
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-gray-100 text-gray-700 border-gray-200"
                  }`}
                >
                  {item.paymentStatus}
                </span>
              </div>
              <p className="text-brand-subtle">{new Date(item.date).toLocaleString()}</p>
              {(item.checkIn || item.checkOut || typeof item.guests === "number") && (
                <p className="text-brand-subtle mt-1">
                  Stay: {item.checkIn || "n/a"} to {item.checkOut || "n/a"}
                  {typeof item.guests === "number" ? ` · ${item.guests} guests` : ""}
                </p>
              )}
              <p className="mt-1">{item.message}</p>
              {typeof item.paymentAmount === "number" && (
                <p className="text-brand-subtle mt-1">
                  Amount: ${(item.paymentAmount / 100).toFixed(2)}
                  {item.paidAt ? ` · Paid at ${new Date(item.paidAt).toLocaleString()}` : ""}
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function InquiriesTab({ listing }: { listing: Listing }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "none" | "pending" | "paid" | "failed">("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "form" | "stripe_checkout">("all");

  const allInquiries = [...listing.inquiries].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const filtered = allInquiries.filter((item) => {
    if (statusFilter !== "all" && item.paymentStatus !== statusFilter) return false;
    if (sourceFilter !== "all" && item.source !== sourceFilter) return false;

    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q)
    );
  });

  const totals = {
    total: allInquiries.length,
    paid: allInquiries.filter((x) => x.paymentStatus === "paid").length,
    pending: allInquiries.filter((x) => x.paymentStatus === "pending").length,
    failed: allInquiries.filter((x) => x.paymentStatus === "failed").length
  };

  function csvEscape(value: string) {
    return `"${value.replaceAll("\"", "\"\"")}"`;
  }

  function exportCsv() {
    const header = [
      "id",
      "date",
      "name",
      "email",
      "checkIn",
      "checkOut",
      "guests",
      "source",
      "paymentStatus",
      "paymentAmount",
      "paidAt",
      "message"
    ];

    const rows = filtered.map((item) => [
      item.id || "",
      item.date,
      item.name,
      item.email,
      item.checkIn || "",
      item.checkOut || "",
      typeof item.guests === "number" ? String(item.guests) : "",
      item.source,
      item.paymentStatus,
      typeof item.paymentAmount === "number" ? (item.paymentAmount / 100).toFixed(2) : "",
      item.paidAt || "",
      item.message
    ]);

    const csvText = [header, ...rows]
      .map((row) => row.map((cell) => csvEscape(String(cell))).join(","))
      .join("\n");

    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <Card maxWidth="max-w-5xl">
        <h2 className="text-lg font-semibold mb-4">Inquiries</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="rounded-lg border bg-gray-50 p-3">
            <p className="text-xs text-brand-subtle">Total</p>
            <p className="text-2xl font-semibold">{totals.total}</p>
          </div>
          <div className="rounded-lg border bg-emerald-50 p-3">
            <p className="text-xs text-emerald-700">Paid</p>
            <p className="text-2xl font-semibold text-emerald-700">{totals.paid}</p>
          </div>
          <div className="rounded-lg border bg-amber-50 p-3">
            <p className="text-xs text-amber-700">Pending</p>
            <p className="text-2xl font-semibold text-amber-700">{totals.pending}</p>
          </div>
          <div className="rounded-lg border bg-red-50 p-3">
            <p className="text-xs text-red-700">Failed</p>
            <p className="text-2xl font-semibold text-red-700">{totals.failed}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, message"
            className="input md:col-span-2"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="input"
          >
            <option value="all">All payment statuses</option>
            <option value="none">No payment</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)}
            className="input"
          >
            <option value="all">All sources</option>
            <option value="form">Form inquiry</option>
            <option value="stripe_checkout">Stripe checkout</option>
          </select>
        </div>

        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-brand-subtle">Showing {filtered.length} of {allInquiries.length} inquiries</p>
          <button
            onClick={exportCsv}
            className="border rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Export CSV
          </button>
        </div>

        <div className="space-y-3">
          {filtered.length === 0 && (
            <p className="text-sm text-brand-subtle">No inquiries match your filters.</p>
          )}
          {filtered.map((item, idx) => (
            <div key={item.id || `${item.email}-${item.date}-${idx}`} className="border rounded-lg p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-semibold">{item.name}</span>
                <span className="text-brand-subtle">{item.email}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 border">
                  {item.source === "stripe_checkout" ? "Stripe checkout" : "Form inquiry"}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border ${
                    item.paymentStatus === "paid"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : item.paymentStatus === "pending"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : item.paymentStatus === "failed"
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-gray-100 text-gray-700 border-gray-200"
                  }`}
                >
                  {item.paymentStatus}
                </span>
              </div>
              <p className="text-brand-subtle">{new Date(item.date).toLocaleString()}</p>
              {(item.checkIn || item.checkOut || typeof item.guests === "number") && (
                <p className="text-brand-subtle mt-1">
                  Stay: {item.checkIn || "n/a"} to {item.checkOut || "n/a"}
                  {typeof item.guests === "number" ? ` · ${item.guests} guests` : ""}
                </p>
              )}
              <p className="mt-1 whitespace-pre-line">{item.message}</p>
              {typeof item.paymentAmount === "number" && (
                <p className="text-brand-subtle mt-1">
                  Amount: ${(item.paymentAmount / 100).toFixed(2)}
                  {item.paidAt ? ` · Paid at ${new Date(item.paidAt).toLocaleString()}` : ""}
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function RatesTab({
  listing,
  save,
  saving
}: {
  listing: Listing;
  save: (p: Partial<Listing>) => void;
  saving: boolean;
}) {
  const [comps, setComps] = useState<Comp[]>(listing.comps);
  const [poolPremiumPct, setPoolPremiumPct] = useState(listing.poolPremiumPct);
  const [pricingMode, setPricingMode] = useState(listing.pricingMode);
  const [suggestion, setSuggestion] = useState<RateSuggestion | null>(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);

  async function getSuggestion() {
    setLoadingSuggestion(true);
    await save({ comps, poolPremiumPct, pricingMode });
    const res = await fetch("/api/pricing/suggest", { method: "POST" });
    setSuggestion(await res.json());
    setLoadingSuggestion(false);
  }

  function updateComp(i: number, patch: Partial<Comp>) {
    setComps(comps.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  }

  function addComp() {
    setComps([
      ...comps,
      {
        name: "New comp",
        area: "",
        price: 200,
        bedrooms: listing.bedrooms,
        baths: listing.baths,
        hasPool: false,
        distanceKm: 1
      }
    ]);
  }

  function removeComp(i: number) {
    setComps(comps.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Card>
        <h2 className="text-lg font-semibold mb-2">How rate suggestions work</h2>
        <p className="text-sm text-brand-subtle mb-4">
          We do not scrape Airbnb for competitor prices. Use manual comps now, or connect a licensed rate-intelligence API.
        </p>
        <div className="flex gap-3 mb-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={pricingMode === "manual"}
              onChange={() => setPricingMode("manual")}
            />
            Manual comps
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={pricingMode === "api"} onChange={() => setPricingMode("api")} />
            Connected API (PriceLabs / Beyond Pricing / AirDNA)
          </label>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold mb-4">Comparable listings</h2>
        <Field label="Pool discount % (applied to comps with a pool when this listing has none)">
          <input
            type="number"
            value={poolPremiumPct}
            onChange={(e) => setPoolPremiumPct(Number(e.target.value))}
            className="input w-32"
          />
        </Field>
        <div className="space-y-3 mb-4">
          {comps.map((c, i) => (
            <div key={i} className="border rounded-lg p-3 grid grid-cols-6 gap-2 items-center text-sm">
              <input
                value={c.name}
                onChange={(e) => updateComp(i, { name: e.target.value })}
                className="input col-span-2"
                placeholder="Name"
              />
              <input
                value={c.area}
                onChange={(e) => updateComp(i, { area: e.target.value })}
                className="input col-span-2"
                placeholder="Area"
              />
              <input
                type="number"
                value={c.price}
                onChange={(e) => updateComp(i, { price: Number(e.target.value) })}
                className="input"
                placeholder="$/night"
              />
              <input
                type="number"
                value={c.bedrooms}
                onChange={(e) => updateComp(i, { bedrooms: Number(e.target.value) })}
                className="input"
                placeholder="Beds"
              />
              <label className="flex items-center gap-1 col-span-2">
                <input
                  type="checkbox"
                  checked={c.hasPool}
                  onChange={(e) => updateComp(i, { hasPool: e.target.checked })}
                />
                Pool
              </label>
              <input
                type="number"
                value={c.distanceKm}
                onChange={(e) => updateComp(i, { distanceKm: Number(e.target.value) })}
                className="input"
                placeholder="km away"
              />
              <button onClick={() => removeComp(i)} className="text-red-600 text-xs hover:underline">
                Remove
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          <button onClick={addComp} className="border rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50">
            + Add comp
          </button>
          <SaveButton saving={saving} onClick={() => save({ comps, poolPremiumPct, pricingMode })} />
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold mb-4">Suggested rate</h2>
        <button
          onClick={getSuggestion}
          disabled={loadingSuggestion}
          className="bg-brand hover:bg-brand-dark text-white font-medium rounded-lg px-5 py-2.5 mb-4 disabled:opacity-60"
        >
          {loadingSuggestion ? "Calculating..." : "Get suggested rate"}
        </button>
        {suggestion && (
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-2xl font-semibold mb-2">${suggestion.suggestedPrice} / night</div>
            <ul className="text-sm text-brand-subtle list-disc pl-5 space-y-1">
              {suggestion.explanation.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-4">
      <span className="block text-sm font-medium mb-1">{label}</span>
      {children}
    </label>
  );
}
