import * as React from "react";
import { Badge, Button, Field, Input, InputGroup, Select } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { useQuote } from "../lib/quote.jsx";
import { catalogue } from "../lib/catalogue.js";
import { quoteForm, quoteSummary } from "../lib/quote-details.js";
import { mailWith, smsWith } from "../lib/contact.js";
import { QuoteBreakdown } from "./QuoteBreakdown.jsx";
import { CheckIcon, CopyIcon, MailIcon, MessageIcon, WarrantyRibbonIcon } from "../icons/automotive-icons.jsx";

const OTHER = "Something else or several services";
const SERVICE_OPTIONS = [
  ...catalogue.categories.flatMap(category => [
    { heading: category.label },
    ...category.items.map(item => ({ value: item.quoteLabel, label: `${item.quoteLabel} · ${item.price.label}`, keywords: [category.label] })),
  ]),
  { heading: "Other" },
  { value: OTHER, label: OTHER },
];

export function buildSummary(form) {
  return quoteSummary(form, catalogue);
}

function newDraft(request) {
  return { ...quoteForm(request || {}, catalogue), vehicle: request?.vehicle ?? "" };
}

function QuoteReview({ form, edit }) {
  const [copyStatus, setCopyStatus] = React.useState("");
  const summary = buildSummary(form);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Select the request above to copy it manually.");
    }
  };

  return (
    <div className="grid gap-3 sm:gap-4">
      <p tabIndex={-1} data-quote-start="" className="wrap-anywhere font-semibold">Does this look right, {form.name.trim()}?</p>
      <pre className="quote-preview rounded-chip bg-surface-2 p-3 font-sans text-sm leading-relaxed sm:p-4">{summary}</pre>
      <p className="text-sm text-ink-soft">Nothing has been sent. Choose text or email, then send from your app.</p>
      <div className="quote-actions">
        <Button as="a" href={smsWith(summary)} label="Text it" emphasis="solid" size="lg" icon={MessageIcon} className="rounded-full" />
        <Button as="a" href={mailWith(`Quote request: ${form.service || form.vehicle}`, summary)} label="Email it" emphasis="soft" size="lg" icon={MailIcon} className="rounded-full" />
        <Button label="Copy" emphasis="quiet" showLabel size="lg" icon={copyStatus === "Copied" ? CheckIcon : CopyIcon} className="rounded-full" onPress={copy} />
        <Button label="Edit" emphasis="quiet" showLabel size="lg" className="rounded-full" onPress={edit} />
      </div>
      <p role="status" className="text-sm empty:hidden">{copyStatus}</p>
    </div>
  );
}

export function QuoteDialog() {
  const { request, closeQuote } = useQuote();
  const [source, setSource] = React.useState(request);
  const [form, setForm] = React.useState(() => newDraft(request));
  const [errors, setErrors] = React.useState({});
  const [done, setDone] = React.useState(false);
  if (request && request !== source) {
    setSource(request);
    setForm(newDraft(request));
    setErrors({});
    setDone(false);
  }

  const set = key => value => { setForm(previous => ({ ...previous, [key]: value })); setErrors(previous => ({ ...previous, [key]: undefined })); };
  const configured = form.lines.length > 0;
  const item = !configured && catalogue.items.find(entry => entry.quoteLabel === form.service);
  const options = form.service && !item && form.service !== OTHER
    ? [{ value: form.service, label: form.service }, ...SERVICE_OPTIONS]
    : SERVICE_OPTIONS;

  const submit = event => {
    event.preventDefault();
    const next = {
      vehicle: form.vehicle.trim() ? undefined : "Add the year, make and model",
      name: form.name.trim() ? undefined : "Add your name",
      phone: form.phone.replace(/\D/g, "").length >= 10 ? undefined : "Add a 10-digit phone number",
    };
    setErrors(next);
    const first = Object.keys(next).find(key => next[key]);
    if (first) { document.getElementById(`quote-${first}`)?.focus(); return; }
    setDone(true);
  };

  return (
    <OverlayDialog
      open={Boolean(request)}
      onOpenChange={open => { if (!open) closeQuote(); }}
      title={done ? "Review your request" : "Get a quote"}
      description={done ? undefined : "Prepare your request, then send it by text or email."}
      toolbar
      className="quote-dialog"
      contentProps={{ initialFocus: surface => (surface.querySelector("[data-quote-start]") || surface).focus() }}
    >
      {!done ? (
        <form aria-label="Quote request" noValidate onSubmit={submit} className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {configured && (
            <section className="quote-selection sm:col-span-2" data-quote-start="" tabIndex={-1}>
              <h3>{form.service && !form.lines.some(line => line.label === form.service) ? form.service : "Your selection"}</h3>
              <QuoteBreakdown details={form} />
              <p>Final pricing depends on your vehicle.</p>
            </section>
          )}
          <Field label="Year, make and model" required error={errors.vehicle} helperWrap maxWidth="full" className="sm:col-span-2">
            <Input className="w-full" id="quote-vehicle" name="vehicle" required data-quote-start={request?.vehicle ? undefined : ""} placeholder="2021 Toyota Tacoma" value={form.vehicle} onValueChange={set("vehicle")} />
          </Field>
          <Field label="Your name" required error={errors.name} maxWidth="full">
            <Input className="w-full" id="quote-name" name="name" required data-quote-start="" autoComplete="name" value={form.name} onValueChange={set("name")} />
          </Field>
          <Field label="Phone number" required error={errors.phone} helperWrap maxWidth="full">
            <Input className="w-full" id="quote-phone" name="phone" required autoComplete="tel" format="phone" kind="phone" value={form.phone} onValueChange={set("phone")} />
          </Field>
          {!configured && (
            <Field label="Service (optional)" maxWidth="full" className="sm:col-span-2" labelAs="span">
              <Select label="Service (optional)" options={options} value={form.service || null} onChange={set("service")} placeholder="Not sure yet" searchable size="md" menuProps={{ className: "quote-options" }} className="w-full justify-between" />
            </Field>
          )}
          {item && (
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Badge tone="accent" size="md">{item.price.label}</Badge>
              {item.unit && <Badge size="md">{item.unit}</Badge>}
              {item.warranty && <Badge tone="success" size="md" icon={WarrantyRibbonIcon}>{item.warranty}</Badge>}
            </div>
          )}
          <Field label="Project details (optional)" maxWidth="full" className="sm:col-span-2">
            {control => (
              <InputGroup size="md" multiline>
                <textarea {...control} name="notes" className="w-full" rows={2} value={form.notes} placeholder="A color, a repair or a date you have in mind" onChange={event => set("notes")(event.target.value)} />
              </InputGroup>
            )}
          </Field>
          <div className="flex flex-col items-center gap-2 sm:col-span-2 sm:flex-row sm:gap-4">
            <Button type="submit" label="Review request" emphasis="solid" size="lg" className="w-full rounded-full sm:w-auto" />
            <p className="text-center text-sm text-ink-soft">Review first, then send by text or email.</p>
          </div>
        </form>
      ) : (
        <QuoteReview form={form} edit={() => setDone(false)} />
      )}
    </OverlayDialog>
  );
}
