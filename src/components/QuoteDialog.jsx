import * as React from "react";
import { Button, ButtonGroup, Field, Input, InputGroup, Select } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { useQuote } from "../lib/quote.jsx";
import { catalogue, categoryById } from "../lib/catalogue.js";
import { linePrice, quoteDetails, quoteSummary } from "../lib/quote-details.js";
import { mailWith, smsWith } from "../lib/contact.js";
import { QuoteBreakdown } from "./QuoteBreakdown.jsx";
import { CheckIcon, CopyIcon, MailIcon, MessageIcon } from "../icons/automotive-icons.jsx";

// The shared Select handles arrow keys. Give the scrollable list itself a keyboard
// target as well, without putting every service into the tab order.
function enableMenuFocus(surface) {
  const menu = surface?.querySelector('[role="menu"]');
  if (menu) menu.tabIndex = 0;
}

function QuoteReview({ form, edit }) {
  const [copyStatus, setCopyStatus] = React.useState("");
  const summary = quoteSummary(form, catalogue);
  const texting = form.channel === "text";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Select the request above to copy it manually.");
    }
  };
  return (
    <div className="grid gap-4">
      <p tabIndex={-1} data-quote-start="" className="font-semibold">Your message to Carlos</p>
      <pre className="quote-preview rounded-chip bg-surface-2 p-4 font-sans text-sm leading-relaxed">{summary}</pre>
      <p className="text-sm text-ink-soft">Nothing has been sent. Send the message from your {texting ? "text" : "email"} app. You can attach photos there.</p>
      <div className="quote-actions">
        <Button as="a" href={texting ? smsWith(summary) : mailWith(`Quote request: ${form.vehicle}`, summary)}
          label={texting ? "Open text app" : "Open email app"} emphasis="solid" size="lg" icon={texting ? MessageIcon : MailIcon} className="rounded-full" />
        <Button label="Copy" emphasis="quiet" showLabel size="lg" icon={copyStatus === "Copied" ? CheckIcon : CopyIcon} className="rounded-full" onPress={copy} />
        <Button label="Edit" emphasis="quiet" showLabel size="lg" className="rounded-full" onPress={edit} />
      </div>
      <p role="status" className="text-sm empty:hidden">{copyStatus}</p>
    </div>
  );
}

export function QuoteDialog() {
  const { request, closeQuote, draft, setDraft, lines, options, add, remove, clear } = useQuote();
  const [errors, setErrors] = React.useState({});
  const [done, setDone] = React.useState(false);
  const [source, setSource] = React.useState(request);
  if (request && request !== source) {
    setSource(request);
    setDone(false);
    setErrors({});
  }
  const category = categoryById(source?.category);
  const groups = category ? [category, ...catalogue.categories.filter(group => group !== category)] : catalogue.categories;
  const choices = groups.flatMap(group => {
    const available = options.filter(option => option.category === group.id && !lines.some(line => line.id === option.id));
    return available.length ? [
      { heading: group.label },
      ...available.map(option => {
        const replaces = option.group && lines.some(line => line.group === option.group);
        return { value: option.id, label: `${replaces ? "Switch to " : ""}${option.label} · ${linePrice(option)}`, keywords: [group.label] };
      }),
    ] : [];
  });
  const details = quoteDetails({ lines });
  const email = draft.channel === "email";
  const form = { ...draft, ...details, phone: email ? draft.phone : "", service: lines.length ? "" : category?.label || "" };
  const set = key => value => {
    setDraft(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: undefined }));
  };
  const changeStep = next => {
    setDone(next);
    requestAnimationFrame(() => document.querySelector(".quote-dialog [data-quote-start]")?.focus());
  };
  const submit = event => {
    event.preventDefault();
    const next = {
      vehicle: draft.vehicle.trim() ? undefined : "Add the year, make and model",
      phone: email && draft.phone.trim() && draft.phone.replace(/\D/g, "").length < 10 ? "Add a 10-digit number or leave it blank" : undefined,
    };
    setErrors(next);
    const first = Object.keys(next).find(key => next[key]);
    if (first) document.getElementById(`quote-${first}`)?.focus();
    else changeStep(true);
  };

  return (
    <OverlayDialog
      open={Boolean(request)}
      onOpenChange={open => { if (!open) closeQuote(); }}
      title={done ? "Review request" : "My estimate"}
      description="Prepare a request, then send it by text or email."
      toolbar
      className="quote-dialog"
      contentProps={{ initialFocus: surface => (surface.querySelector("[data-quote-start]") || surface).focus() }}
    >
      {done ? <QuoteReview form={form} edit={() => changeStep(false)} /> : (
        <form aria-label="Quote request" noValidate onSubmit={submit} className="grid gap-3 sm:gap-4">
          <div className="request-channel" tabIndex={-1} data-quote-start="">
            <strong>Contact Carlos by</strong>
            <ButtonGroup label="Contact method" options={[{ value: "text", label: "Text" }, { value: "email", label: "Email" }]}
              value={draft.channel} onChange={set("channel")} shape="round" size="lg" collapse="segments" />
          </div>
          {lines.length > 0 && (
            <section className="quote-selection" aria-label="Selected services">
              <QuoteBreakdown details={details} onRemove={remove} />
              <p>Final pricing depends on your vehicle.</p>
            </section>
          )}
          <Select label={lines.length ? "Add or change a service" : "Choose a service"} options={choices} value={null}
            onChange={id => { if (id) add([{ id }]); }} searchable size="md" menuProps={{ className: "quote-options", onSurface: enableMenuFocus }}
            placeholder={lines.length ? "Add or change a service" : category ? `Choose a service in ${category.label}` : "Choose a service (optional)"}
            className="w-full justify-between" />
          <Field label="Year, make and model" required error={errors.vehicle} helperWrap maxWidth="full">
            <Input className="w-full" id="quote-vehicle" name="vehicle" required placeholder="2021 Toyota Tacoma" value={draft.vehicle} onValueChange={set("vehicle")} />
          </Field>
          <div className={email ? "grid gap-3 sm:grid-cols-2" : ""}>
            <Field label="Your name (optional)" maxWidth="full">
              <Input className="w-full" id="quote-name" name="name" autoComplete="name" value={draft.name} onValueChange={set("name")} />
            </Field>
            {email && <Field label="Callback number (optional)" error={errors.phone} helperWrap maxWidth="full">
              <Input className="w-full" id="quote-phone" name="phone" autoComplete="tel" format="phone" kind="phone" value={draft.phone} onValueChange={set("phone")} />
            </Field>}
          </div>
          <Field label="Project details (optional)" maxWidth="full">
            {control => (
              <InputGroup size="md" multiline>
                <textarea {...control} name="notes" className="w-full" rows={2} value={draft.notes} placeholder="A color, a repair or a date you have in mind" onChange={event => set("notes")(event.target.value)} />
              </InputGroup>
            )}
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="submit" label="Review request" emphasis="solid" size="lg" className="rounded-full" />
            {(lines.length > 0 || draft.vehicle || draft.name || draft.phone || draft.notes) && (
              <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => { clear(); setErrors({}); }}>Clear all</button>
            )}
          </div>
        </form>
      )}
    </OverlayDialog>
  );
}
