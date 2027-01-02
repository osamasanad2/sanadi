"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, DemoNotice, PageHeading } from "@/components/ui";
import { Icon } from "@/components/icon";
import { BrandMark } from "@/components/brand-mark";
import { useLocale } from "@/i18n/locale-context";
import {
  ONBOARDING_EVENT, ONBOARDING_STORAGE_KEY, countries, modules, parseProfile,
  recommendedModules, sectors,
  type CountryId, type ModuleId, type OnboardingProfile, type SectorId, type SizeId
} from "./onboarding-logic";

const sizes: { id: SizeId; ar: string; en: string }[] = [
  { id: "solo", ar: "فردي", en: "Solo" },
  { id: "small", ar: "صغير", en: "Small" },
  { id: "medium", ar: "متوسط", en: "Medium" },
  { id: "large", ar: "كبير", en: "Large" }
];

export function OnboardingWizard() {
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [step, setStep] = useState(0);
  const [country, setCountry] = useState<CountryId>("saudi");
  const [sector, setSector] = useState<SectorId>("saudi-office");
  const [size, setSize] = useState<SizeId>("small");
  const [branches, setBranches] = useState(1);
  const [employees, setEmployees] = useState(5);
  const [selected, setSelected] = useState<ModuleId[]>(() => recommendedModules("saudi-office", "saudi"));
  const [saved, setSaved] = useState<OnboardingProfile | null>(() =>
    typeof window === "undefined" ? null : parseProfile(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)));
  const [notice, setNotice] = useState("");
  const [hydratedFromSaved, setHydratedFromSaved] = useState(false);
  if (saved && !hydratedFromSaved) {
    setHydratedFromSaved(true);
    setCountry(saved.country); setSector(saved.sector); setSize(saved.size);
    setBranches(saved.branches); setEmployees(saved.employees); setSelected(saved.modules);
  }

  const steps = ar
    ? ["الدولة", "نوع النشاط", "الحجم", "الوحدات", "مساحتك"]
    : ["Country", "Activity", "Size", "Modules", "Your workspace"];
  const countryInfo = countries.find((c) => c.id === country);
  const sectorInfo = sectors.find((s) => s.id === sector);
  const hiddenModules = useMemo(() => modules.filter((m) => !selected.includes(m.id)), [selected]);

  const chooseSector = (next: SectorId) => {
    setSector(next);
    setSelected(recommendedModules(next, country));
  };
  const chooseCountry = (next: CountryId) => {
    setCountry(next);
    setSelected(recommendedModules(sector, next));
  };
  const toggleModule = (id: ModuleId) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));

  const save = () => {
    const profile: OnboardingProfile = {
      country, sector, size,
      branches: Math.max(1, branches), employees: Math.max(1, employees),
      modules: selected, savedAt: new Date().toISOString()
    };
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new Event(ONBOARDING_EVENT));
    setSaved(profile);
    setNotice(ar
      ? "تم حفظ إعداد مساحتك محلياً في هذا المتصفح. القائمة الجانبية تعرض الآن وحدات نشاطك فقط، وتقدر تعدّلها هنا في أي وقت."
      : "Your workspace setup is saved locally in this browser. The sidebar now shows only your activity modules; edit them here any time.");
  };

  const reset = () => {
    window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    window.dispatchEvent(new Event(ONBOARDING_EVENT));
    setSaved(null); setStep(0);
    setNotice(ar ? "تمت إعادة الإعداد. تظهر كل الأقسام من جديد." : "Setup reset. All sections are visible again.");
  };

  return (
    <div className="page-stack">
      <div className="onboarding-brand" aria-label={ar ? "سندي" : "SANDI"}>
        <BrandMark size={54} />
        <span>{ar ? <strong className="onboarding-brand-ar">سندي</strong> : <strong>SANDI</strong>}</span>
      </div>
      <PageHeading
        eyebrow={ar ? "إعداد مساحة العمل" : "WORKSPACE SETUP"}
        title={ar ? "جهّز سندي على مقاس نشاطك" : "Set up SANDI for your activity"}
        description={ar
          ? "اختر دولتك ونوع نشاطك وحجمك والوحدات التي تحتاجها، وتبني لك سندي مساحة عمل بشاشات نشاطك وتخفي ما لا تحتاجه."
          : "Pick your country, activity, size and modules, and SANDI builds a workspace with your activity screens and hides the rest."}
      />
      <DemoNotice>
        {ar
          ? "بيانات تجريبية: الإعداد يُحفظ محلياً في متصفحك فقط. لا حساب فعلي ولا خادم ولا اتصال ZATCA أو أي جهة حكومية في هذه المعاينة."
          : "Synthetic preview: setup is saved only in your browser. No real account, backend, or ZATCA/government connection in this preview."}
      </DemoNotice>
      {notice && <div className="wave-note" role="status">{notice}</div>}
      {saved && step === 0 && (
        <div className="wave-note" role="status">
          {ar
            ? `إعداد محفوظ: ${sectors.find((s) => s.id === saved.sector)?.ar} — ${countries.find((c) => c.id === saved.country)?.ar}. عدّله بالخطوات التالية أو أعد البدء.`
            : `Saved setup: ${sectors.find((s) => s.id === saved.sector)?.en} — ${countries.find((c) => c.id === saved.country)?.en}. Edit it below or start over.`}
        </div>
      )}

      <ol className="onboarding-steps" aria-label={ar ? "خطوات الإعداد" : "Setup steps"}>
        {steps.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              className={index === step ? "onboarding-step-active" : index < step ? "onboarding-step-done" : ""}
              aria-current={index === step ? "step" : undefined}
              onClick={() => setStep(index)}
            >
              <span>{index < step ? "✓" : index + 1}</span>{label}
            </button>
          </li>
        ))}
      </ol>
      <div className="wave-progress" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step + 1} aria-label={steps[step]}>
        <span style={{ width: `${((step + 1) / 5) * 100}%` }} />
      </div>

      <section className="panel wave-panel onboarding-panel" aria-live="polite">
        {step === 0 && (
          <>
            <h2>{ar ? "في أي دولة نشاطك؟" : "Which country is your activity in?"}</h2>
            <p className="onboarding-hint">{ar ? "الدولة تحدد حزمة الضرائب والفوترة والعملة لاحقاً." : "Country sets the tax, invoicing and currency pack later."}</p>
            <div className="onboarding-grid" role="radiogroup" aria-label={ar ? "الدولة" : "Country"}>
              {countries.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={country === c.id}
                  className={`onboarding-card ${country === c.id ? "onboarding-card-active" : ""}`}
                  onClick={() => chooseCountry(c.id)}>
                  <Icon name="globe" size={20} />
                  <strong>{ar ? c.ar : c.en}</strong>
                  <small>{c.currency}</small>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2>{ar ? "ما نوع نشاطك؟" : "What is your activity?"}</h2>
            <p className="onboarding-hint">{ar ? "نقترح الوحدات المناسبة لقطاعك، وتقدر تعدّلها في الخطوة التالية." : "We suggest modules for your sector; adjust them in the next step."}</p>
            <div className="onboarding-grid" role="radiogroup" aria-label={ar ? "نوع النشاط" : "Activity type"}>
              {sectors.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={sector === s.id}
                  className={`onboarding-card ${sector === s.id ? "onboarding-card-active" : ""}`}
                  onClick={() => chooseSector(s.id)}>
                  <Icon name="building" size={20} />
                  <strong>{ar ? s.ar : s.en}</strong>
                  <small>{ar ? s.arHint : s.enHint}</small>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2>{ar ? "ما حجم نشاطك؟" : "How big is your activity?"}</h2>
            <div className="onboarding-grid onboarding-grid-small" role="radiogroup" aria-label={ar ? "الحجم" : "Size"}>
              {sizes.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={size === s.id}
                  className={`onboarding-card ${size === s.id ? "onboarding-card-active" : ""}`}
                  onClick={() => setSize(s.id)}>
                  <strong>{ar ? s.ar : s.en}</strong>
                </button>
              ))}
            </div>
            <div className="onboarding-numbers">
              <label>{ar ? "عدد الفروع" : "Branches"}
                <input type="number" min={1} max={999} value={branches}
                  onChange={(e) => setBranches(Math.max(1, Number(e.target.value) || 1))} />
              </label>
              <label>{ar ? "عدد الموظفين" : "Employees"}
                <input type="number" min={1} max={99999} value={employees}
                  onChange={(e) => setEmployees(Math.max(1, Number(e.target.value) || 1))} />
              </label>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2>{ar ? "ما الوحدات التي تحتاجها؟" : "Which modules do you need?"}</h2>
            <p className="onboarding-hint">{ar ? "المقترحة لقطاعك مفعّلة. فعّل أو أوقف أي وحدة، وتقدر تضيف لاحقاً." : "Sector suggestions are on. Toggle any module; add more later."}</p>
            <div className="onboarding-grid">
              {modules.map((m) => {
                const on = selected.includes(m.id);
                return (
                  <button key={m.id} type="button" aria-pressed={on}
                    className={`onboarding-card ${on ? "onboarding-card-active" : ""}`}
                    onClick={() => toggleModule(m.id)}>
                    <span className="onboarding-check">{on ? "✓" : "+"}</span>
                    <strong>{ar ? m.ar : m.en}</strong>
                    <small>{ar ? m.arHint : m.enHint}</small>
                  </button>
                );
              })}
            </div>
            {selected.length === 0 && (
              <p className="onboarding-hint" role="status">{ar ? "اختر وحدة واحدة على الأقل لتبني مساحتك." : "Pick at least one module to build your workspace."}</p>
            )}
          </>
        )}

        {step === 4 && (
          <>
            <h2>{ar ? "مساحة عملك جاهزة للمعاينة" : "Your workspace preview"}</h2>
            <div className="onboarding-summary">
              <span><small>{ar ? "الدولة" : "Country"}</small><strong>{ar ? countryInfo?.ar : countryInfo?.en} · {countryInfo?.currency}</strong></span>
              <span><small>{ar ? "النشاط" : "Activity"}</small><strong>{ar ? sectorInfo?.ar : sectorInfo?.en}</strong></span>
              <span><small>{ar ? "الحجم" : "Size"}</small><strong>{branches} {ar ? "فرع" : "branches"} · {employees} {ar ? "موظف" : "employees"}</strong></span>
            </div>
            <h3 className="wave-subheading">{ar ? "الوحدات الظاهرة في مساحتك" : "Modules shown in your workspace"}</h3>
            <div className="onboarding-module-links">
              {modules.filter((m) => selected.includes(m.id)).map((m) => (
                <Link key={m.id} href={m.href}><Icon name="check" size={15} />{ar ? m.ar : m.en}</Link>
              ))}
            </div>
            {hiddenModules.length > 0 && (
              <p className="onboarding-hint">
                {ar ? "مخفية الآن وتقدر تفعّلها لاحقاً: " : "Hidden for now, enable any time: "}
                {hiddenModules.map((m) => (ar ? m.ar : m.en)).join(" · ")}
              </p>
            )}
            <div className="onboarding-actions">
              <Button icon="check" onClick={save}>{ar ? "اعتماد الإعداد وحفظه محلياً" : "Approve and save setup locally"}</Button>
              <Button kind="secondary" href="/">{ar ? "فتح لوحة التحكم" : "Open dashboard"}</Button>
              {saved && <button type="button" className="wave-small-button wave-small-muted" onClick={reset}>{ar ? "إعادة الإعداد من الصفر" : "Reset setup"}</button>}
            </div>
          </>
        )}

        <div className="onboarding-nav">
          <button type="button" className="wave-small-button wave-small-muted" disabled={step === 0}
            onClick={() => setStep(Math.max(0, step - 1))}>
            {ar ? "السابق" : "Back"}
          </button>
          {step < 4 && (
            <Button icon="arrow" onClick={() => setStep(step + 1)}>
              {step === 3 ? (ar ? "معاينة مساحتي" : "Preview my workspace") : (ar ? "التالي" : "Next")}
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
