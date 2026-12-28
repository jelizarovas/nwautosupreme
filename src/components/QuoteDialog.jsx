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
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  MailIcon,
  MessageIcon,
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
            <p>We received your estimate details. Carlos will follow up by {preferredLabel}.</p>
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
              ? `No time is booked yet. Carlos will review your request and reach out by ${preferredLabel} to confirm pricing and an available date.`
              : `No appointment is scheduled yet. Carlos will confirm pricing and share available dates by ${preferredLabel} when you are ready.`}
          </p>
        </div>

        <section className="quote-success-summary" aria-label="Submitted details">
          <h4>Submitted details</h4>
          {submitted.lines.length > 0 && <QuoteBreakdown details={quoteDetails({ lines: submitted.lines })} />}
          <ReviewList rows={rows} />
        </section>
      </div>

      <div className="quote-footer">
        <div className="quote-actions">
          <Button type="button" label="Done" emphasis="solid" showLabel size="lg" className="flex-1 rounded-full" onPress={onDone} />
          <Button type="button" label="New request" emphasis="quiet" showLabel size="lg" className="rounded-full" onPress={onNewRequest} />
        </div>
        <p>Keep your reference number in case you follow up with Carlos.</p>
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
  const [processingPhotos, setProcessingPhotos] = React.useState(false);
  const [photoError, setPhotoError] = React.useState("");

  const [attempted, setAttempted] = React.useState(false);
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
    setAttempted(false);
    setCopied("");
    setPreviewMode(null);
    setSubmitError(null);
    setPhotoError("");
    setProcessingPhotos(false);
    setDeclined(null);
  }

  React.useEffect(() => {
    if (!previewMode || !preview.current) return;
    if (previewMode === "copy") preview.current.querySelector("pre")?.focus();
    preview.current.scrollIntoView({ block: "nearest" });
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
    if (focusAfter) form.current?.querySelector(focusAfter.target)?.focus();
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

  const legacy = prepareRequest(draft, requested, topic, catalogue);
  const online = validateOnlineRequest({ draft, lines: requested });
  const fallback = isOnline
    ? prepareFallbackLinks({ lines: requested, draft, category: topic, catalogue, contact: online.contact, photoCount: photos.length })
    : null;
  const review = isOnline
    ? onlineReviewRows({ lines: requested, draft, category: topic, contact: online.contact, photoCount: photos.length })
    : null;

  const building = isOnline ? online.building : legacy.building;
  const hasWindows = isOnline ? online.hasWindows : legacy.hasWindows;
  const errors = isOnline ? online.errors : legacy.errors;
  const copyText = isOnline ? fallback.summary : legacy.summary;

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
    const field = Object.keys(errors)[0];
    if (field) document.getElementById(`quote-${field}`)?.focus();
    return !field;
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
      if (firstError) setPhotoError(firstError);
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
    setFocusAfter({ target: ".request-channel" });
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
    setFocusAfter({ target: ".request-channel" });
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

  const dialogTitle = submitted ? "Request sent" : "My estimate";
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
      contentProps={{ initialFocus: surface => (surface.querySelector(".quote-offer") || surface.querySelector(".request-channel") || surface).focus() }}
    >
      {submitted ? (
        <SuccessView
          submitted={submitted}
          headingRef={successRef}
          onDone={closeQuote}
          onNewRequest={() => setSubmitted(null)}
        />
      ) : (
        <form ref={form} aria-label="Quote request" aria-busy={submitting || undefined} noValidate onSubmit={handleSubmit}>
          <div className="quote-fields grid gap-3 sm:gap-4">
            <div className={connected ? "request-channel quote-channel-bar" : "request-channel"} tabIndex={-1}>
              <strong>Contact Carlos by</strong>
              <ButtonGroup
                label="Contact method"
                options={connected
                  ? [{ value: "online", label: "Online" }, { value: "text", label: "Text" }, { value: "email", label: "Email" }]
                  : [{ value: "text", label: "Text" }, { value: "email", label: "Email" }]}
                value={activeMode}
                onChange={switchMode}
                disabled={submitting}
                shape="round"
                size={connected ? "md" : "lg"}
                collapse="segments"
              />
            </div>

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
                    ? `${offer.option.label} (${linePrice(offer.option)}) is not in your estimate yet.`
                    : "It is not in your estimate yet. Choose a service below for a price, or ask Carlos to quote it."}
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

            {requested.length > 0 && (
              <section className="quote-selection" aria-label="Selected services" tabIndex={-1}>
                <QuoteBreakdown details={quoteDetails({ lines: requested })} onRemove={submitting ? undefined : remove} />
                <p>{building ? "Pricing depends on the film and window sizes." : "Carlos will confirm the final price with you."}</p>
              </section>
            )}

            <div className="quote-tools">
              <Select
                label="Services"
                options={choices}
                value={null}
                disabled={submitting}
                onChange={id => { if (id) add([{ id }]); }}
                searchable
                size="md"
                menuProps={{ className: "quote-options", onSurface: enableMenuFocus }}
                placeholder={requested.length ? "Add or change a service" : category ? `Choose a service in ${category.label}` : "Choose a service (optional)"}
                className="w-full justify-between"
              />
              {hasClearableInput && (
                <button type="button" className="text-sm font-semibold underline" disabled={submitting} onClick={reset}>
                  Clear all
                </button>
              )}
            </div>

            {!building && (
              <Field label="Year, make and model" required error={attempted ? errors.vehicle : undefined} helperWrap maxWidth="full">
                <Input
                  className="w-full"
                  id="quote-vehicle"
                  maxLength={isOnline ? 150 : undefined}
                  name="vehicle"
                  required
                  disabled={submitting}
                  placeholder="2021 Toyota Tacoma"
                  value={draft.vehicle}
                  onValueChange={set("vehicle")}
                />
              </Field>
            )}

            {isOnline ? (
              <>
                <div className="quote-reply-row">
                  <strong>Preferred reply</strong>
                  <ButtonGroup
                    label="Preferred reply method"
                    options={[{ value: "phone", label: "Phone" }, { value: "email", label: "Email" }]}
                    value={draft.preferredReply}
                    onChange={set("preferredReply")}
                    disabled={submitting}
                    shape="round"
                    size="md"
                    collapse="segments"
                  />
                </div>
                <Field label="Your name (optional)" error={attempted ? errors.name : undefined} helperWrap maxWidth="full">
                  <Input
                    className="w-full"
                    id="quote-name"
                    maxLength={100}
                    name="name"
                    autoComplete="name"
                    disabled={submitting}
                    value={draft.name}
                    onValueChange={set("name")}
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  {draft.preferredReply === "phone" ? (
                    <>
                      {phoneField(true)}
                      {emailField(false)}
                    </>
                  ) : (
                    <>
                      {emailField(true)}
                      {phoneField(false)}
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className={email ? "grid gap-3 sm:grid-cols-2" : ""}>
                <Field label="Your name (optional)" maxWidth="full">
                  <Input className="w-full" id="quote-name" name="name" autoComplete="name" value={draft.name} onValueChange={set("name")} />
                </Field>
                {email && (
                  <Field label="Callback number (optional)" error={attempted ? errors.phone : undefined} helperWrap maxWidth="full">
                    <Input className="w-full" id="quote-phone" name="phone" autoComplete="tel" format="phone" kind="phone" value={draft.phone} onValueChange={set("phone")} />
                  </Field>
                )}
              </div>
            )}

            {!building && (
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

            <div className="quote-message" ref={preview}>
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <Checkbox
                  className="-ms-2 w-fit"
                  label="Request an appointment"
                  disabled={submitting}
                  checked={draft.requestAppointment}
                  onCheckedChange={set("requestAppointment")}
                />
                <button
                  type="button"
                  className="quote-preview-toggle"
                  aria-label={isOnline ? "Review request details" : "Preview message"}
                  aria-controls="quote-message"
                  aria-expanded={Boolean(previewMode)}
                  onClick={() => setPreviewMode(previewMode ? null : "preview")}
                >
                  {isOnline ? "Review" : "Preview"} <ChevronRightIcon size={16} aria-hidden="true" />
                </button>
              </div>
              {isOnline && (
                <p className="quote-policy-note">By appointment only. Carlos confirms final pricing and dates.</p>
              )}
              <div hidden={!previewMode} id="quote-message">
                {isOnline && previewMode !== "copy" ? (
                  <div className="quote-review">
                    <ReviewList rows={review.rows} />
                  </div>
                ) : (
                  <>
                    <pre className="quote-preview rounded-chip bg-surface-2 p-4 font-sans text-sm leading-relaxed" tabIndex={-1}>
                      {copyText}
                    </pre>
                    {previewMode === "copy" && <p role="status" className="mt-2 text-sm">Select the message above to copy it manually.</p>}
                  </>
                )}
              </div>
            </div>

            {isOnline && submitError && !submitError.reviewPrices && status === "ready" && (
              <div className="quote-alert" role="alert" ref={errorRef} tabIndex={-1}>
                <p className="quote-alert-message">{submitError.message}</p>
                <div className="quote-alert-actions">
                  <Button
                    type="button"
                    label="Try again"
                    emphasis="outline"
                    showLabel
                    size="sm"
                    disabled={submitting || processingPhotos}
                    className="rounded-full"
                    onPress={() => void submitOnline()}
                  />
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
            {isOnline ? (
              <>
                <p className="quote-attached">
                  {draft.requestAppointment ? "Appointment requested" : "Quote only"}
                  {" · "}{draft.preferredReply === "email" ? "Email reply" : "Phone reply"}
                  {photos.length > 0 && ` · ${photos.length} ${photos.length === 1 ? "photo" : "photos"} attached`}
                </p>
                <div className="quote-actions">
                  <Button
                    type="submit"
                    label={submitting ? "Sending request..." : processingPhotos ? "Preparing photos..." : status === "checking" ? "Checking prices..." : "Send request"}
                    emphasis="solid"
                    showLabel
                    size="lg"
                    icon={ArrowRightIcon}
                    disabled={submitting || processingPhotos || status !== "ready"}
                    className="rounded-full"
                  />
                  <Button
                    type="button"
                    label={copied === copyText ? "Copied" : "Copy"}
                    emphasis="quiet"
                    showLabel
                    size="lg"
                    icon={copied === copyText ? CheckIcon : CopyIcon}
                    disabled={submitting}
                    className="rounded-full"
                    onPress={() => void copySummary()}
                  />
                </div>
                <p>Carlos uses VenPro to review requests. Contact details, notes and photos are available for 30 days.</p>
              </>
            ) : (
              <>
                <div className="quote-actions">
                  <Button
                    type="submit"
                    label={email ? "Open email app" : "Open text app"}
                    emphasis="solid"
                    showLabel
                    size="lg"
                    icon={email ? MailIcon : MessageIcon}
                    className="rounded-full"
                  />
                  <Button
                    type="button"
                    label={copied === copyText ? "Copied" : "Copy"}
                    emphasis="quiet"
                    showLabel
                    size="lg"
                    icon={copied === copyText ? CheckIcon : CopyIcon}
                    className="rounded-full"
                    onPress={() => void copySummary()}
                  />
                </div>
                <p>To Carlos at <span>{email ? BUSINESS.email : BUSINESS.phone}</span>. Attach photos and send in your app.</p>
              </>
            )}
            <span role="status" className="sr-only">
              {submitting ? "Sending quote request" : copied === copyText ? "Message copied" : notice}
            </span>
          </div>
        </form>
      )}
    </OverlayDialog>
  );
}
