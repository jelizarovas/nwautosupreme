import * as React from "react";
import { Button, ButtonGroup, Checkbox, CopyableText, Field, FileList, FilePicker, Input, InputGroup, Select } from "@jel/ui";
import { OverlayDialog } from "@jel/ui/overlays/overlays.jsx";
import { useQuote } from "../lib/quote.jsx";
import { useDialogHistory } from "../lib/router.jsx";
import { catalogue, catalogueStatus, categoryById, refreshCatalogue } from "../lib/catalogue.js";
import { linePrice, notesLimit, prepareRequest, quoteDetails, serviceOffer } from "../lib/quote-details.js";
import { BUSINESS } from "../lib/contact.js";
import { serviceVersion, submitWebsiteRequest, websiteEnabled } from "../lib/venpro.js";
import { MAX_INPUT_PHOTO_BYTES, MAX_PHOTOS, preparePhotoFile } from "../lib/quote-photos.js";
import {
  onlineReviewRows,
  prepareFallbackLinks,
  resolveRequestId,
  retryKey,
  safeErrorMessage,
  validateOnlineRequest,
} from "../lib/quote-request.js";
import { QuoteBreakdown } from "./QuoteBreakdown.jsx";
import { CATEGORY_ICONS, WorkImage, workPhotos } from "./Catalogue.jsx";
import {
  CalendarIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  MailIcon,
  MessageIcon,
  SunUvIcon,
} from "../icons/automotive-icons.jsx";
import "./QuoteDialog.css";

// Sending waits for an answer to the offer, so the reason is said and shown.
const OFFER_PROMPT = "Choose Yes or No to continue.";

// The shared Select handles arrow keys. Give the scrollable list itself a keyboard
// target as well, without putting every service into the tab order.
function enableMenuFocus(surface) {
  const menu = surface?.querySelector('[role="menu"]');
  if (menu) menu.tabIndex = 0;
}

function openMessage(href) {
  window.location.assign(href);
}

function NotesField({ label, name, placeholder, value, onChange, maxLength, error, disabled = false }) {
  return (
    <Field id={`quote-${name}`} label={label} error={error} helperWrap maxWidth="full">
      {control => (
        <InputGroup size="md" multiline disabled={disabled}>
          <textarea {...control} name={name} className="w-full" rows={2} value={value} maxLength={maxLength} disabled={disabled}
            placeholder={placeholder} onChange={event => onChange(event.target.value)} />
        </InputGroup>
      )}
    </Field>
  );
}

function ReviewList({ rows }) {
  return (
    <dl className="quote-review-list">
      {rows.map(row => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// A single service needs only one price. Keep itemized totals for combined requests.
function EstimateSummary({ lines }) {
  if (lines.length !== 1) return <QuoteBreakdown details={quoteDetails({ lines })} />;
  const [line] = lines;
  const photo = workPhotos.find(entry => entry.id === line.item);
  const Icon = line.item === "item-15" ? SunUvIcon : CATEGORY_ICONS[line.category];
  return (
    <div className="quote-single">
      <span className="quote-thumb" aria-hidden="true">
        {photo ? <WorkImage photo={photo} thumbnail /> : Icon && <Icon size={30} />}
      </span>
      <div>
        <strong>{line.label}</strong>
        <span className="quote-amount">{linePrice(line)}</span>
      </div>
    </div>
  );
}

function SuccessView({ submitted, headingRef, onDone, onNewRequest }) {
  const preferredLabel = submitted.contact.preferred === "email" ? "email" : "phone";
  const { rows } = onlineReviewRows({
    lines: submitted.lines,
    draft: {
      vehicle: submitted.vehicle,
      notes: submitted.notes,
      windowNotes: submitted.windowNotes,
      requestAppointment: submitted.requestAppointment,
    },
    category: submitted.category,
    contact: submitted.contact,
    photoCount: submitted.photoCount,
    includeServices: submitted.lines.length === 0,
  });

  return (
    <div className="quote-success">
      <div className="quote-success-body">
        <div className="quote-success-head" ref={headingRef} tabIndex={-1}>
          <span className="quote-success-badge" aria-hidden="true">
            <CheckIcon size={20} />
          </span>
          <div>
            <h3>Request sent to Carlos</h3>
            <p>Carlos will confirm pricing by {preferredLabel}.</p>
          </div>
        </div>

        <div className="quote-reference-box" role="status" aria-live="polite">
          <span className="quote-reference-label">Reference number</span>
          <CopyableText value={submitted.reference} label="reference number" className="quote-reference-value">
            <span className="inline-flex items-center gap-2">{submitted.reference}<CopyIcon size={16} aria-hidden="true" /></span>
          </CopyableText>
        </div>

        <div className="quote-pending-note">
          <CalendarIcon size={18} aria-hidden="true" />
          <p>
            <strong>{submitted.requestAppointment ? "Appointment pending confirmation" : "By appointment only"}</strong>
            {submitted.requestAppointment
              ? "Carlos will suggest a time. Wait for confirmation before visiting."
              : "Ask Carlos for an available time before visiting."}
          </p>
        </div>

        {submitted.lines.length > 0 && <EstimateSummary lines={submitted.lines} />}
        <details className="quote-more">
          <summary>Submitted details <ChevronRightIcon size={18} aria-hidden="true" /></summary>
          <ReviewList rows={rows} />
        </details>
      </div>

      <div className="quote-footer">
        <div className="quote-actions">
          <Button type="button" label="Done" emphasis="solid" showLabel size="lg" className="flex-1 rounded-full" onPress={onDone} />
          <Button type="button" label="New request" emphasis="quiet" showLabel size="lg" className="rounded-full" onPress={onNewRequest} />
        </div>
      </div>
    </div>
  );
}

export function QuoteDialog() {
  // Services, details and photos belong to the provider. This form only keeps what is about the
  // visit itself, so closing it never loses a draft and clearing it cannot leave anything behind.
  const {
    request, closeQuote, draft, setDraft, lines, inquiryLines, options, add, remove, ask, clear,
    photos, setPhotos, clearCount, clearMark,
  } = useQuote();
  const connected = websiteEnabled();
  const status = catalogueStatus();

  const [sendMode, setSendMode] = React.useState(() => connected ? "online" : draft.channel);
  const [showChannels, setShowChannels] = React.useState(!connected || status === "unavailable");
  const [processingPhotos, setProcessingPhotos] = React.useState(false);
  const [photoError, setPhotoError] = React.useState("");

  const [attempted, setAttempted] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [copied, setCopied] = React.useState("");
  const [previewMode, setPreviewMode] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState(null);
  const [submitted, setSubmitted] = React.useState(null);
  const [declined, setDeclined] = React.useState(null);
  const [offerPrompt, setOfferPrompt] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [focusAfter, setFocusAfter] = React.useState(null);

  const form = React.useRef(null);
  const extras = React.useRef(null);
  const preview = React.useRef(null);
  const errorRef = React.useRef(null);
  const successRef = React.useRef(null);
  const submittingRef = React.useRef(false);
  useDialogHistory(Boolean(request), () => {
    if (submittingRef.current) return false;
    closeQuote();
  });
  // Photo work and the retry key both remember which request they belong to. Once that request
  // is cleared, from here or from the page, they no longer count.
  const photoWorkRef = React.useRef(null);
  const requestKeyRef = React.useRef(null);
  const mountedRef = React.useRef(true);
  const preparingPhotos = () => photoWorkRef.current !== null && photoWorkRef.current === clearMark();

  React.useEffect(() => {
    // The retry fingerprint includes the contact details and encoded photos.
    // Release it on reset or successful delivery, even if the form stays closed.
    requestKeyRef.current = retryKey(requestKeyRef.current, clearCount);
  }, [clearCount]);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  React.useEffect(() => {
    if (request && catalogueStatus() === "unavailable") void refreshCatalogue();
  }, [request]);

  // Keep the original card and category available during the dialog's exit.
  const [source, setSource] = React.useState(request);
  if (request && request !== source) {
    setSource(request);
    setShowChannels(!connected || status === "unavailable");
    setEditing(false);
    setAttempted(false);
    setCopied("");
    setPreviewMode(null);
    setSubmitError(null);
    setPhotoError("");
    setSubmitted(null);
    setDeclined(null);
    setOfferPrompt(false);
    setNotice("");
    if (connected) setSendMode("online");
  }

  const [clearSeen, setClearSeen] = React.useState(clearCount);
  if (clearCount !== clearSeen) {
    setClearSeen(clearCount);
    if (connected) setSendMode("online");
    setShowChannels(!connected || status === "unavailable");
    setEditing(false);
    setAttempted(false);
    setCopied("");
    setPreviewMode(null);
    setSubmitError(null);
    setPhotoError("");
    setProcessingPhotos(false);
    setDeclined(null);
  }

  React.useEffect(() => {
    if (extras.current) extras.current.open = false;
  }, [request, clearCount]);

  React.useEffect(() => {
    if (status === "unavailable") setShowChannels(true);
  }, [status]);

  React.useEffect(() => {
    if (!previewMode || !preview.current) return;
    const target = previewMode === "copy" ? preview.current.querySelector("pre") : preview.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  }, [previewMode]);

  React.useEffect(() => {
    if (!submitError || !errorRef.current) return;
    errorRef.current.focus();
    errorRef.current.scrollIntoView({ block: "nearest" });
  }, [submitError, status]);

  React.useEffect(() => {
    if (!submitted || !successRef.current) return;
    successRef.current.focus();
  }, [submitted]);

  // A control that answers a question or clears the form disappears with it. Send focus on.
  React.useEffect(() => {
    if (!focusAfter) return;
    const target = form.current?.querySelector(focusAfter.target);
    const details = target?.closest("details");
    if (details) details.open = true;
    target?.focus({ preventScroll: true });
    if (target === form.current?.querySelector(".quote-start")) target.scrollTop = 0;
    (target?.closest("[data-ui-generic-field]") ?? target)?.scrollIntoView({ block: "nearest" });
  }, [focusAfter]);

  React.useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const activeMode = connected ? sendMode : draft.channel;
  const isOnline = activeMode === "online";
  const email = activeMode === "email";

  const category = categoryById(source?.category);
  const requested = [...lines, ...inquiryLines];
  const offer = submitted ? null : serviceOffer({ category, lines: requested, options, declined });
  if (!offer && offerPrompt) setOfferPrompt(false);
  // An empty request is about the page it was opened from, unless the customer just declined that.
  const topic = category && declined === category.id ? undefined : category;
  const firstGroup = category ?? categoryById(requested[0]?.category);
  const groups = firstGroup ? [firstGroup, ...catalogue.categories.filter(group => group !== firstGroup)] : catalogue.categories;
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

  const legacy = prepareRequest(draft, requested, topic, catalogue);
  const online = validateOnlineRequest({ draft, lines: requested });
  const fallback = isOnline
    ? prepareFallbackLinks({ lines: requested, draft, category: topic, catalogue, contact: online.contact, photoCount: photos.length })
    : null;
  const review = isOnline && previewMode
    ? onlineReviewRows({ lines: requested, draft, category: topic, contact: online.contact, photoCount: photos.length, includeServices: !requested.length })
    : null;

  const building = isOnline ? online.building : legacy.building;
  const hasWindows = isOnline ? online.hasWindows : legacy.hasWindows;
  const errors = isOnline ? online.errors : legacy.errors;
  const copyText = isOnline ? fallback.summary : legacy.summary;
  const byPhone = draft.preferredReply === "phone";
  const hasServices = requested.length > 0;
  const extraContact = isOnline ? (byPhone ? draft.email : draft.phone) : email && draft.phone;
  const added = [
    isOnline && photos.length > 0 && `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`,
    draft.name.trim() && "name",
    hasServices && !building && draft.notes.trim() && "notes",
    extraContact && (isOnline && byPhone ? "email" : "phone"),
  ].filter(Boolean);

  const set = key => value => setDraft(previous => ({ ...previous, [key]: value }));

  const switchMode = next => {
    if (submittingRef.current) return;
    setAttempted(false);
    setSubmitError(null);
    setCopied("");
    setPreviewMode(null);
    setSendMode(next);
    if (next === "text" || next === "email") set("channel")(next);
  };

  const validate = () => {
    if (offer) {
      setOfferPrompt(true);
      setNotice(OFFER_PROMPT);
      form.current?.querySelector(".quote-offer")?.focus();
      return false;
    }
    setAttempted(true);
    // Follow visual order and reveal any optional field that needs correcting.
    const fields = Object.keys(errors);
    if (!fields.length) return true;
    const first = [...form.current.querySelectorAll("input, textarea")].find(node => fields.includes(node.name));
    setPreviewMode(null);
    setFocusAfter({ target: `#quote-${first?.name ?? fields[0]}` });
    return false;
  };

  const handlePhotoFiles = async incoming => {
    if (submittingRef.current || preparingPhotos() || !incoming?.length) return;
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setPhotoError(`Up to ${MAX_PHOTOS} photos can be attached. Remove one to add another.`);
      return;
    }

    const batch = Array.from(incoming).slice(0, remaining);
    const mark = clearMark();
    photoWorkRef.current = mark;
    setPhotoError("");
    setProcessingPhotos(true);

    const added = [];
    let firstError = "";
    try {
      for (const file of batch) {
        try {
          const prepared = await preparePhotoFile(file);
          if (!mountedRef.current || clearMark() !== mark) return;
          added.push(prepared);
        } catch (error) {
          if (!firstError) firstError = safeErrorMessage(error);
        }
      }
      if (!mountedRef.current || clearMark() !== mark) return;
      if (added.length) {
        setPhotos(current => [...current, ...added].slice(0, MAX_PHOTOS));
      }
      if (firstError) {
        if (extras.current) extras.current.open = true;
        setPhotoError(firstError);
      }
    } finally {
      if (photoWorkRef.current === mark) photoWorkRef.current = null;
      if (mountedRef.current && clearMark() === mark) setProcessingPhotos(false);
    }
  };

  const removePhoto = item => {
    if (submittingRef.current) return;
    setPhotos(current => current.filter(photo => photo.id !== item.id));
    setPhotoError("");
  };

  const submitOnline = async () => {
    if (submittingRef.current || preparingPhotos() || catalogueStatus() !== "ready") return;
    if (!validate()) return;

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    const photoPayloads = photos.map(photo => photo.base64);
    const payload = {
      lines: requested.map(line => ({ ...line, version: serviceVersion(line.id) })),
      draft,
      category: topic,
      contact: online.contact,
      photos: photoPayloads,
    };

    try {
      const mark = clearMark();
      const { fingerprint, requestId } = resolveRequestId(retryKey(requestKeyRef.current, mark), payload);
      requestKeyRef.current = { mark, fingerprint, requestId };

      const result = await submitWebsiteRequest({
        requestId,
        lines: requested,
        draft,
        category: topic,
        contact: online.contact,
        photos: photoPayloads,
      });

      const reference = String(result?.reference ?? "").trim();
      if (!reference) {
        throw new Error("Your request could not be confirmed. Please try again, or use text or email below.");
      }

      if (!mountedRef.current) return;

      const snapshot = {
        reference,
        contact: online.contact,
        lines: [...requested],
        building: online.building,
        hasWindows: online.hasWindows,
        vehicle: online.vehicle,
        notes: online.building ? "" : draft.notes.trim(),
        windowNotes: online.hasWindows ? draft.windowNotes.trim() : "",
        requestAppointment: Boolean(draft.requestAppointment),
        photoCount: photoPayloads.length,
        category: topic,
      };

      clear();
      setSubmitted(snapshot);
    } catch (error) {
      if (!mountedRef.current) return;
      const reviewPrices = error?.code === "failed-precondition";
      if (reviewPrices) void refreshCatalogue();
      setSubmitError({ message: safeErrorMessage(error), reviewPrices });
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const handleSubmit = event => {
    event.preventDefault();
    if (isOnline) {
      void submitOnline();
      return;
    }
    if (validate()) openMessage(legacy.href);
  };

  const copySummary = async ({ skipValidation = false } = {}) => {
    if (!skipValidation && !validate()) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(copyText);
      if (previewMode === "copy") setPreviewMode("preview");
    } catch {
      setCopied("");
      setPreviewMode("copy");
    }
  };

  const reset = () => {
    if (submittingRef.current) return;
    clear();
    setSubmitted(null);
    setNotice("Estimate cleared.");
    setFocusAfter({ target: ".quote-start" });
  };

  const acceptOffer = () => {
    if (!offer || submittingRef.current) return;
    if (offer.option) add([{ id: offer.option.id }]);
    else ask(offer.category.id);
    setNotice(offer.option
      ? `${offer.option.label} added to your estimate.`
      : `${offer.category.label} added. Carlos will quote it separately.`);
    setFocusAfter({ target: ".quote-selection" });
  };

  const declineOffer = () => {
    if (!offer) return;
    setDeclined(offer.category.id);
    setNotice("Your estimate stays as it is.");
    setFocusAfter({ target: ".quote-selection" });
  };

  const hasClearableInput = Boolean(
    requested.length > 0
    || draft.vehicle
    || draft.name
    || draft.phone
    || draft.email
    || draft.preferredReply !== "phone"
    || draft.notes
    || draft.windowNotes
    || draft.requestAppointment
    || photos.length > 0,
  );

  const dialogTitle = submitted ? "Confirmation" : previewMode ? (isOnline ? "Review request" : "Preview message") : "My estimate";
  const submitLabel = !isOnline ? (email ? "Open email app" : "Open text app")
    : submitting ? "Sending request..."
    : processingPhotos ? "Preparing photos..."
    : status === "checking" ? "Checking prices..."
    : submitError && !submitError.reviewPrices ? "Try again"
    : "Send to Carlos";
  const dialogDescription = submitted
    ? "Your quote request was sent to Carlos."
    : connected
      ? "Send a quote request directly to Carlos without an account, or switch to text or email."
      : "Prepare a quote request for Carlos. You send the message from your own app.";

  const phoneField = (required) => (
    <Field
      key="phone"
      label={required ? "Phone number" : "Callback number (optional)"}
      required={required}
      error={attempted ? errors.phone : undefined}
      helperWrap
      maxWidth="full"
    >
      <Input
        className="w-full"
        id="quote-phone"
        name="phone"
        autoComplete="tel"
        inputMode="tel"
        format="phone"
        kind="phone"
        required={required}
        disabled={submitting}
        value={draft.phone}
        onValueChange={set("phone")}
      />
    </Field>
  );

  const emailField = (required) => (
    <Field
      key="email"
      label={required ? "Email address" : "Email (optional)"}
      required={required}
      error={attempted ? errors.email : undefined}
      helperWrap
      maxWidth="full"
    >
      <Input
        className="w-full"
        id="quote-email"
        maxLength={254}
        name="email"
        type="email"
        inputMode="email"
        kind="email"
        autoComplete="email"
        required={required}
        disabled={submitting}
        placeholder="you@example.com"
        value={draft.email}
        onValueChange={set("email")}
      />
    </Field>
  );

  return (
    <OverlayDialog
      open={Boolean(request)}
      onOpenChange={open => { if (!open && !submittingRef.current) closeQuote(); }}
      dismissOnScrim={!submitting}
      returnFocus={source?.returnFocus}
      title={dialogTitle}
      description={dialogDescription}
      toolbar
      className="quote-dialog"
      bodyClassName="quote-body"
      contentProps={{ initialFocus: surface => (surface.querySelector(".quote-offer") || surface.querySelector(".quote-start") || surface).focus() }}
    >
      {submitted ? (
        <SuccessView
          submitted={submitted}
          headingRef={successRef}
          onDone={closeQuote}
          onNewRequest={() => { setSubmitted(null); setFocusAfter({ target: ".quote-start" }); }}
        />
      ) : (
        <form ref={form} aria-label="Quote request" aria-busy={submitting || undefined} noValidate onSubmit={handleSubmit}>
          <div className="quote-fields quote-start" tabIndex={-1}>
            {isOnline && status === "checking" && (
              <p role="status" className="quote-photos-status">Checking current prices. You can keep filling out your request.</p>
            )}
            {isOnline && status === "unavailable" && (
              <div className="quote-alert" role="alert" ref={errorRef} tabIndex={-1}>
                <p className="quote-alert-message">We couldn’t check current prices. Your details are still here. Retry or send by text or email.</p>
                <Button type="button" label="Refresh prices" emphasis="outline" showLabel size="sm"
                  className="rounded-full" onPress={() => void refreshCatalogue()} />
              </div>
            )}
            {isOnline && status === "ready" && submitError?.reviewPrices && (
              <div className="quote-alert quote-price-review" role="alert" ref={errorRef} tabIndex={-1}>
                <p className="quote-alert-message">{submitError.message}</p>
              </div>
            )}

            {offer && (
              <div className="quote-offer" role="group" aria-labelledby="quote-offer-title" aria-describedby="quote-offer-text"
                data-unanswered={offerPrompt || undefined} tabIndex={-1}>
                <strong id="quote-offer-title">Add {offer.category.label.toLowerCase()} to this request?</strong>
                <p id="quote-offer-text">
                  {offer.option
                    ? `${offer.option.label} (${linePrice(offer.option)})`
                    : "Carlos can price this separately. Your current total stays the same."}
                </p>
                <div className="quote-offer-actions">
                  <Button
                    type="button"
                    label={offer.option ? "Yes, add it" : "Yes, ask Carlos"}
                    emphasis="soft"
                    tone="primary"
                    showLabel
                    size="md"
                    disabled={submitting}
                    className="rounded-full"
                    aria-describedby="quote-offer-title"
                    onPress={acceptOffer}
                  />
                  <Button
                    type="button"
                    label="No, keep my estimate"
                    emphasis="quiet"
                    showLabel
                    size="md"
                    disabled={submitting}
                    className="rounded-full"
                    aria-describedby="quote-offer-title"
                    onPress={declineOffer}
                  />
                </div>
                {offerPrompt && <p className="quote-offer-prompt">{OFFER_PROMPT}</p>}
              </div>
            )}

            <div className="quote-inputs" hidden={Boolean(previewMode)}>
              <section className="quote-selection" aria-label="Services in this request" tabIndex={-1}>
                {hasServices ? (
                  <>
                    {!editing && <EstimateSummary lines={requested} />}
                    <button type="button" className="quote-edit" disabled={submitting}
                      aria-label={editing ? "Done editing" : "Edit services"}
                      aria-expanded={editing} aria-controls="quote-editor" onClick={() => setEditing(!editing)}>
                      {editing ? "Done editing" : "Edit"}
                      <ChevronRightIcon size={16} aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <strong>{topic?.label ?? "What can we help with?"}</strong>
                )}
                <div id="quote-editor" hidden={hasServices && !editing}>
                  {editing && hasServices && (
                    <QuoteBreakdown details={quoteDetails({ lines: requested })} onRemove={submitting ? undefined : id => {
                      remove(id);
                      if (requested.length === 1) setEditing(false);
                      setFocusAfter({ target: ".quote-selection" });
                    }} />
                  )}
                  <div className="quote-tools">
                    <Select
                      label="Services"
                      options={choices}
                      value={null}
                      disabled={submitting}
                      onChange={id => {
                        if (!id) return;
                        add([{ id }]);
                        setEditing(false);
                        setFocusAfter({ target: ".quote-selection" });
                      }}
                      searchable
                      size="md"
                      menuProps={{ className: "quote-options", role: "region", "aria-label": "Choose a service", onSurface: enableMenuFocus }}
                      placeholder={hasServices ? "Add or change a service" : "Choose a service (optional)"}
                      className="w-full justify-between"
                    />
                    {hasClearableInput && (
                      <button type="button" className="quote-clear" disabled={submitting} onClick={reset}>
                        Clear all
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {!building && (
                <Field label="Year, make and model" required error={attempted ? errors.vehicle : undefined} helperWrap maxWidth="full">
                  <Input
                    className="w-full"
                    id="quote-vehicle"
                    maxLength={isOnline ? 150 : undefined}
                    name="vehicle"
                    required
                    disabled={submitting}
                    placeholder="e.g. 2022 Honda Accord"
                    value={draft.vehicle}
                    onValueChange={set("vehicle")}
                  />
                </Field>
              )}

              {hasWindows && (
                <NotesField
                  label="Window details (optional)"
                  name="windowNotes"
                  error={isOnline && attempted ? errors.windowNotes : undefined}
                  maxLength={isOnline ? 1000 : undefined}
                  value={draft.windowNotes}
                  disabled={submitting}
                  onChange={set("windowNotes")}
                  placeholder="Home or business, window count and rough sizes"
                />
              )}
              {!hasServices && (
                <NotesField
                  label="What would you like done? (optional)"
                  name="notes"
                  error={isOnline && attempted ? errors.notes : undefined}
                  maxLength={isOnline ? notesLimit(requested) : undefined}
                  value={draft.notes}
                  disabled={submitting}
                  onChange={set("notes")}
                  placeholder="Describe the project or ask a question"
                />
              )}

              {isOnline && (
                <div className="quote-contact">
                  <div className="quote-reply-row">
                    <strong>Reply by</strong>
                    <ButtonGroup
                      label="Preferred reply method"
                      options={[{ value: "phone", label: "Phone" }, { value: "email", label: "Email" }]}
                      value={draft.preferredReply}
                      onChange={value => { setAttempted(false); set("preferredReply")(value); }}
                      disabled={submitting}
                      shape="round"
                      size="md"
                      collapse="segments"
                    />
                  </div>
                  {byPhone ? phoneField(true) : emailField(true)}
                </div>
              )}

              <details ref={extras} className="quote-more">
                <summary>
                  <span>
                    {isOnline ? (hasServices && !building ? "Photos, notes & name" : "Photos & contact details") : "More details"}
                    {" "}<span className="quote-optional">(optional)</span>
                    {added.length > 0 && <small>Includes {added.join(", ")}</small>}
                  </span>
                  <ChevronRightIcon size={18} aria-hidden="true" />
                </summary>
                <div className="quote-extras">
                  {isOnline && (
                    <div className="quote-photos">
                      <FilePicker
                        variant="drop"
                        label="Photos (optional)"
                        accept="image/*"
                        multiple
                        camera
                        maxFiles={MAX_PHOTOS}
                        maxSize={MAX_INPUT_PHOTO_BYTES}
                        files={photos}
                        onFiles={handlePhotoFiles}
                        onReject={() => setPhotoError("")}
                        disabled={submitting || processingPhotos || photos.length >= MAX_PHOTOS}
                        placeholder={photos.length >= MAX_PHOTOS ? "3 attached" : "Add photos"}
                        helper={photos.length >= MAX_PHOTOS
                          ? "Remove a photo below to add another."
                          : "Up to 3 photos, 20 MB each. Resized on your device."}
                        helperWrap
                        error={photoError || undefined}
                        maxWidth="full"
                      />
                      {processingPhotos && (
                        <p className="quote-photos-status" role="status" aria-live="polite">
                          Preparing photos...
                        </p>
                      )}
                      <FileList
                        files={photos}
                        onRemove={removePhoto}
                        label="Attached photos"
                        disabled={submitting}
                      />
                    </div>
                  )}
                  {hasServices && !building && (
                    <NotesField
                      label={hasWindows ? "Vehicle details (optional)" : "Project details (optional)"}
                      name="notes"
                      error={isOnline && attempted ? errors.notes : undefined}
                      maxLength={isOnline ? notesLimit(requested) : undefined}
                      value={draft.notes}
                      disabled={submitting}
                      onChange={set("notes")}
                      placeholder="A color, a repair or a date you have in mind"
                    />
                  )}
                  <Field label="Your name (optional)" error={attempted ? errors.name : undefined} helperWrap maxWidth="full">
                    <Input className="w-full" id="quote-name" name="name" autoComplete="name" maxLength={100}
                      disabled={submitting} value={draft.name} onValueChange={set("name")} />
                  </Field>
                  {isOnline ? (byPhone ? emailField(false) : phoneField(false)) : email && phoneField(false)}
                </div>
              </details>

              <div className="quote-appointment">
                <Checkbox
                  className="-ms-2 w-fit"
                  label="Request an appointment"
                  disabled={submitting}
                  checked={draft.requestAppointment}
                  onCheckedChange={set("requestAppointment")}
                />
                {draft.requestAppointment && <p>Carlos will confirm a date with you before you visit.</p>}
              </div>

              <details className="quote-channel" open={showChannels} onToggle={event => setShowChannels(event.currentTarget.open)}>
                <summary>
                  {isOnline ? "Text or email Carlos instead" : email ? "Sending with my email app" : "Sending with my text app"}
                  <ChevronRightIcon size={16} aria-hidden="true" />
                </summary>
                <div className="quote-channel-bar">
                  <ButtonGroup
                    label="Contact method"
                    options={connected
                      ? [{ value: "online", label: "Online" }, { value: "text", label: "Text" }, { value: "email", label: "Email" }]
                      : [{ value: "text", label: "Text" }, { value: "email", label: "Email" }]}
                    value={activeMode}
                    onChange={switchMode}
                    disabled={submitting}
                    shape="round"
                    size="md"
                    collapse="segments"
                  />
                </div>
              </details>
            </div>

            <div hidden={!previewMode} ref={preview} id="quote-message" className="quote-review" tabIndex={-1}
              role="region" aria-label={isOnline ? "Review request details" : "Preview message"}>
              <div className="quote-review-head">
                <strong>{isOnline ? "To Carlos" : email ? "Email to Carlos" : "Text to Carlos"}</strong>
                <Button
                  type="button"
                  label={copied === copyText ? "Copied" : "Copy"}
                  emphasis="quiet"
                  showLabel
                  size="sm"
                  icon={copied === copyText ? CheckIcon : CopyIcon}
                  disabled={submitting}
                  className="rounded-full"
                  onPress={() => void copySummary()}
                />
              </div>
              {previewMode && (isOnline && previewMode !== "copy" ? (
                <>
                  {hasServices && <EstimateSummary lines={requested} />}
                  <ReviewList rows={review.rows} />
                </>
              ) : (
                <>
                  <pre className="quote-preview" tabIndex={-1}>{copyText}</pre>
                  {previewMode === "copy" && <p role="status">Select the message above to copy it manually.</p>}
                </>
              ))}
            </div>

            {isOnline ? (
              <p className="quote-policy-note">Carlos can view your contact details, notes and photos in VenPro for 30 days.</p>
            ) : (
              <p className="quote-policy-note">To Carlos at {email ? BUSINESS.email : BUSINESS.phone}. Attach photos and send in your app.</p>
            )}

            {isOnline && submitError && !submitError.reviewPrices && status === "ready" && (
              <div className="quote-alert" role="alert" ref={errorRef} tabIndex={-1}>
                <p className="quote-alert-message">{submitError.message}</p>
                <div className="quote-alert-actions">
                  <Button
                    type="button"
                    label="Open text app"
                    emphasis="quiet"
                    showLabel
                    size="sm"
                    icon={MessageIcon}
                    disabled={submitting}
                    className="rounded-full"
                    onPress={() => openMessage(fallback.smsHref)}
                  />
                  <Button
                    type="button"
                    label="Open email app"
                    emphasis="quiet"
                    showLabel
                    size="sm"
                    icon={MailIcon}
                    disabled={submitting}
                    className="rounded-full"
                    onPress={() => openMessage(fallback.mailHref)}
                  />
                  <Button
                    type="button"
                    label={copied === copyText ? "Copied" : "Copy"}
                    emphasis="quiet"
                    showLabel
                    size="sm"
                    icon={copied === copyText ? CheckIcon : CopyIcon}
                    disabled={submitting}
                    className="rounded-full"
                    onPress={() => void copySummary({ skipValidation: true })}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="quote-footer">
            {isOnline && (
              <p className="quote-attached">
                {draft.requestAppointment ? "Appointment requested" : "Quote only"}
                {" · "}{byPhone ? "Phone reply" : "Email reply"}
                {photos.length > 0 && ` · ${photos.length} ${photos.length === 1 ? "photo" : "photos"} attached`}
              </p>
            )}
            <div className="quote-actions">
              <Button
                type="submit"
                label={submitLabel}
                emphasis="solid"
                showLabel
                size="lg"
                icon={isOnline ? undefined : email ? MailIcon : MessageIcon}
                disabled={submitting || (isOnline && (processingPhotos || status !== "ready"))}
                className="rounded-full"
              />
              <button
                type="button"
                className="quote-preview-toggle"
                aria-controls="quote-message"
                aria-expanded={Boolean(previewMode)}
                disabled={submitting || (isOnline && processingPhotos)}
                onClick={() => {
                  if (previewMode) setFocusAfter({ target: ".quote-start" });
                  setPreviewMode(previewMode ? null : "preview");
                }}
              >
                {previewMode ? "Edit" : isOnline ? "Review" : "Preview"} <ChevronRightIcon size={16} aria-hidden="true" />
              </button>
            </div>
            <span role="status" className="sr-only">
              {submitting ? "Sending quote request" : copied === copyText ? "Message copied" : notice}
            </span>
          </div>
        </form>
      )}
    </OverlayDialog>
  );
}
