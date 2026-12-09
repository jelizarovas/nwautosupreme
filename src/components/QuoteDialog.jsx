import * as React from "react";
import { Badge, Button, Field, Input, InputGroup, Select } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { useQuote } from "../lib/quote.jsx";
import { catalogue } from "../lib/catalogue.js";
import { resolveService } from "../lib/catalogue-format.js";
import { mailWith, smsWith } from "../lib/contact.js";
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

const EMPTY = { name: "", phone: "", vehicle: "", service: "", notes: "" };

export function buildSummary(form) {
  const item = catalogue.items.find(entry => entry.quoteLabel === form.service);
  return [
    `Name: ${form.name}`,
    `Phone: ${form.phone}`,
    `Vehicle: ${form.vehicle}`,
    `Service: ${form.service || "Not sure yet"}`,
    item ? `Price book: ${item.price.label}` : null,
    form.notes ? `Notes: ${form.notes}` : null,
  ].filter(Boolean).join("\n");
}

export function QuoteDialog() {
  const { request, closeQuote } = useQuote();
  const [form, setForm] = React.useState(EMPTY);
  const [errors, setErrors] = React.useState({});
  const [done, setDone] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  // A new request (from any "Quote this" button) starts fresh with its service and notes filled in.
  React.useEffect(() => {
    if (!request) return;
    setForm(previous => ({ ...previous, service: resolveService(request.service, catalogue) || request.service || previous.service, notes: request.notes || "" }));
    setErrors({});
    setDone(false);
    setCopied(false);
  }, [request]);

  const set = key => value => { setForm(previous => ({ ...previous, [key]: value })); setErrors(previous => ({ ...previous, [key]: undefined })); };
  const item = catalogue.items.find(entry => entry.quoteLabel === form.service);
  const summary = buildSummary(form);

  const submit = event => {
    event.preventDefault();
    const next = {
      name: form.name.trim() ? undefined : "Add your name",
      phone: form.phone.replace(/\D/g, "").length >= 10 ? undefined : "Add a 10-digit phone number",
      vehicle: form.vehicle.trim() ? undefined : "Year, make and model",
    };
    setErrors(next);
    const first = Object.keys(next).find(key => next[key]);
    if (first) { document.getElementById(`quote-${first}`)?.focus(); return; }
    setDone(true);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(summary); setCopied(true); } catch { setCopied(false); }
  };

  return (
    <OverlayDialog
      open={Boolean(request)}
      onOpenChange={open => { if (!open) closeQuote(); }}
      title={done ? "Ready to send" : "Get a quote"}
      description={done ? "Nothing is sent yet. Pick how to send your request." : "Prepare your request, then send it by text or email."}
      toolbar
      contentProps={{ style: { "--ov-width": "40rem", "--ov-radius": "1.75rem", "--ov-pad": "1.5rem" } }}
    >
      {!done ? (
        <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required error={errors.name} maxWidth="full">
            <Input className="w-full" id="quote-name" autoComplete="name" value={form.name} onValueChange={set("name")} />
          </Field>
          <Field label="Phone" required error={errors.phone} maxWidth="full">
            <Input className="w-full" id="quote-phone" format="phone" kind="phone" value={form.phone} onValueChange={set("phone")} />
          </Field>
          <Field label="Vehicle" required error={errors.vehicle} maxWidth="full" className="sm:col-span-2">
            <Input className="w-full" id="quote-vehicle" placeholder="2021 Toyota Tacoma" value={form.vehicle} onValueChange={set("vehicle")} />
          </Field>
          <Field label="Service" maxWidth="full" className="sm:col-span-2" labelAs="span">
            <Select label="Service" options={SERVICE_OPTIONS} value={form.service || null} onChange={set("service")} placeholder="Pick a service" searchable size="md" className="w-full justify-between" />
          </Field>
          {item && (
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Badge tone="accent" size="md">{item.price.label}</Badge>
              {item.unit && <Badge size="md">{item.unit}</Badge>}
              {item.warranty && <Badge tone="success" size="md" icon={WarrantyRibbonIcon}>{item.warranty}</Badge>}
            </div>
          )}
          <Field label="Notes" maxWidth="full" className="sm:col-span-2">
            {control => (
              <InputGroup size="md" multiline>
                <textarea {...control} className="w-full" rows={3} value={form.notes} placeholder="Shade, color, damage, timing" onChange={event => set("notes")(event.target.value)} />
              </InputGroup>
            )}
          </Field>
          <div className="flex flex-wrap gap-2 pt-2 sm:col-span-2">
            <Button type="submit" label="Prepare request" emphasis="solid" size="lg" className="rounded-full" />
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <pre className="m-0 whitespace-pre-wrap rounded-chip bg-surface-2 p-4 font-sans text-sm leading-relaxed">{summary}</pre>
          <div className="flex flex-wrap gap-2">
            <Button as="a" href={smsWith(summary)} label="Text it" emphasis="solid" size="lg" icon={MessageIcon} className="rounded-full" />
            <Button as="a" href={mailWith(`Quote request: ${form.service || form.vehicle}`, summary)} label="Email it" emphasis="soft" size="lg" icon={MailIcon} className="rounded-full" />
            <Button label={copied ? "Copied" : "Copy"} emphasis="quiet" showLabel size="lg" icon={copied ? CheckIcon : CopyIcon} className="rounded-full" onPress={copy} />
            <Button label="Edit" emphasis="quiet" showLabel size="lg" className="rounded-full" onPress={() => setDone(false)} />
          </div>
        </div>
      )}
    </OverlayDialog>
  );
}
