import * as React from "react";
import { Button, ButtonGroup, Checkbox, Field, Input, InputGroup, Select } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { useQuote } from "../lib/quote.jsx";
import { catalogue, categoryById } from "../lib/catalogue.js";
import { linePrice, prepareRequest, quoteDetails } from "../lib/quote-details.js";
import { BUSINESS } from "../lib/contact.js";
import { QuoteBreakdown } from "./QuoteBreakdown.jsx";
import { CheckIcon, ChevronRightIcon, CopyIcon, MailIcon, MessageIcon } from "../icons/automotive-icons.jsx";

// The shared Select handles arrow keys. Give the scrollable list itself a keyboard
// target as well, without putting every service into the tab order.
function enableMenuFocus(surface) {
  const menu = surface?.querySelector('[role="menu"]');
  if (menu) menu.tabIndex = 0;
}

function NotesField({ label, name, placeholder, value, onChange }) {
  return (
    <Field label={label} maxWidth="full">
      {control => (
        <InputGroup size="md" multiline>
          <textarea {...control} name={name} className="w-full" rows={2} value={value}
            placeholder={placeholder} onChange={event => onChange(event.target.value)} />
        </InputGroup>
      )}
    </Field>
  );
}

export function QuoteDialog() {
  const { request, closeQuote, draft, setDraft, lines, options, add, remove, clear } = useQuote();
  const [attempted, setAttempted] = React.useState(false);
  const [copied, setCopied] = React.useState("");
  const [previewMode, setPreviewMode] = React.useState(null);
  const preview = React.useRef(null);
  // Keep the original card and category available during the dialog's exit.
  const [source, setSource] = React.useState(request);
  if (request && request !== source) {
    setSource(request);
    setAttempted(false);
    setCopied("");
    setPreviewMode(null);
  }
  React.useEffect(() => {
    if (!previewMode || !preview.current) return;
    if (previewMode === "copy") preview.current.querySelector("pre").focus();
    preview.current.scrollIntoView({ block: "nearest" });
  }, [previewMode]);
  const category = categoryById(source?.category);
  const groups = category ? [category, ...catalogue.categories.filter(group => group !== category)] : catalogue.categories;
  const choices = groups.flatMap(group => {
    const available = options.filter(option => option.category === group.id && !lines.some(line => line.id === option.id));
    return available.length ? [
      { heading: group.label },
      ...available.map(option => {
        const replaces = option.group && lines.some(line => line.group === option.group);
        return { value: option.id, label: `${replaces ? "Switch to " : ""}${option.label} · ${linePrice(option)}`, keywords: [group.label, option.variant] };
      }),
    ] : [];
  });
  const email = draft.channel === "email";
  const { building, hasWindows, summary, href, errors } = prepareRequest(draft, lines, category, catalogue);
  const set = key => value => setDraft(previous => ({ ...previous, [key]: value }));
  const validate = () => {
    setAttempted(true);
    const field = Object.keys(errors)[0];
    if (field) document.getElementById(`quote-${field}`)?.focus();
    return !field;
  };
  const compose = event => {
    event.preventDefault();
    if (validate()) window.location.assign(href);
  };
  const copy = async () => {
    if (!validate()) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(summary);
      if (previewMode === "copy") setPreviewMode("preview");
    } catch {
      setCopied("");
      setPreviewMode("copy");
    }
  };
  const reset = () => {
    clear();
    setAttempted(false);
    setCopied("");
    setPreviewMode(null);
  };

  return (
    <OverlayDialog
      open={Boolean(request)}
      onOpenChange={open => { if (!open) closeQuote(); }}
      returnFocus={source?.returnFocus}
      title="My estimate"
      description="Prepare a quote request for Carlos. You send the message from your own app."
      toolbar
      className="quote-dialog"
      bodyClassName="quote-body"
      contentProps={{ initialFocus: surface => (surface.querySelector(".request-channel") || surface).focus() }}
    >
      <form aria-label="Quote request" noValidate onSubmit={compose}>
        <div className="quote-fields grid gap-3 sm:gap-4">
          <div className="request-channel" tabIndex={-1}>
            <strong>Contact Carlos by</strong>
            <ButtonGroup label="Contact method" options={[{ value: "text", label: "Text" }, { value: "email", label: "Email" }]}
              value={draft.channel} onChange={set("channel")} shape="round" size="lg" collapse="segments" />
          </div>
          {lines.length > 0 && (
            <section className="quote-selection" aria-label="Selected services">
              <QuoteBreakdown details={quoteDetails({ lines })} onRemove={remove} />
              <p>{building ? "Pricing depends on the film and window sizes." : "Carlos will confirm the final price with you."}</p>
            </section>
          )}
          <div className="quote-tools">
            <Select label={lines.length ? "Add or change a service" : "Choose a service"} options={choices} value={null}
              onChange={id => { if (id) add([{ id }]); }} searchable size="md" menuProps={{ className: "quote-options", onSurface: enableMenuFocus }}
              placeholder={lines.length ? "Add or change a service" : category ? `Choose a service in ${category.label}` : "Choose a service (optional)"}
              className="w-full justify-between" />
            {(lines.length > 0 || draft.vehicle || draft.name || draft.phone || draft.notes || draft.windowNotes || draft.requestAppointment) && (
              <button type="button" className="text-sm font-semibold underline" onClick={reset}>Clear all</button>
            )}
          </div>
          {!building && (
            <Field label="Year, make and model" required error={attempted ? errors.vehicle : undefined} helperWrap maxWidth="full">
              <Input className="w-full" id="quote-vehicle" name="vehicle" required placeholder="2021 Toyota Tacoma" value={draft.vehicle} onValueChange={set("vehicle")} />
            </Field>
          )}
          <div className={email ? "grid gap-3 sm:grid-cols-2" : ""}>
            <Field label="Your name (optional)" maxWidth="full">
              <Input className="w-full" id="quote-name" name="name" autoComplete="name" value={draft.name} onValueChange={set("name")} />
            </Field>
            {email && <Field label="Callback number (optional)" error={attempted ? errors.phone : undefined} helperWrap maxWidth="full">
              <Input className="w-full" id="quote-phone" name="phone" autoComplete="tel" format="phone" kind="phone" value={draft.phone} onValueChange={set("phone")} />
            </Field>}
          </div>
          {!building && <NotesField label={hasWindows ? "Vehicle details (optional)" : "Project details (optional)"}
            name="notes" value={draft.notes} onChange={set("notes")} placeholder="A color, a repair or a date you have in mind" />}
          {hasWindows && <NotesField label="Window details (optional)" name="windowNotes" value={draft.windowNotes}
            onChange={set("windowNotes")} placeholder="Home or business, window count and rough sizes" />}
          <div className="quote-message" ref={preview}>
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <Checkbox className="-ms-2 w-fit" label="Request an appointment" checked={draft.requestAppointment} onCheckedChange={set("requestAppointment")} />
              <button type="button" className="quote-preview-toggle" aria-label="Preview message" aria-controls="quote-message"
                aria-expanded={Boolean(previewMode)} onClick={() => setPreviewMode(previewMode ? null : "preview")}>
                Preview <ChevronRightIcon size={16} aria-hidden="true" />
              </button>
            </div>
            <div hidden={!previewMode} id="quote-message">
              <pre className="quote-preview rounded-chip bg-surface-2 p-4 font-sans text-sm leading-relaxed" tabIndex={-1}>{summary}</pre>
              {previewMode === "copy" && <p role="status" className="mt-2 text-sm">Select the message above to copy it manually.</p>}
            </div>
          </div>
        </div>
        <div className="quote-footer">
          <div className="quote-actions">
            <Button type="submit" label={email ? "Open email app" : "Open text app"} emphasis="solid" showLabel size="lg"
              icon={email ? MailIcon : MessageIcon} className="rounded-full" />
            <Button type="button" label={copied === summary ? "Copied" : "Copy"} emphasis="quiet" showLabel size="lg"
              icon={copied === summary ? CheckIcon : CopyIcon} className="rounded-full" onPress={copy} />
          </div>
          <p>To Carlos at <span>{email ? BUSINESS.email : BUSINESS.phone}</span>. Attach photos and send in your app.</p>
          <span role="status" className="sr-only">{copied === summary ? "Message copied" : ""}</span>
        </div>
      </form>
    </OverlayDialog>
  );
}
