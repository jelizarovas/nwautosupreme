import { Button } from "@jel/ui";
import { useQuote, useServiceRequest } from "../lib/quote.jsx";
import { APPOINTMENT_EMAIL, APPOINTMENT_SMS, BUSINESS, MAILTO, TEL } from "../lib/contact.js";
import { Link } from "../lib/router.jsx";
import { SectionHead, IconBubble } from "../components/ui.jsx";
import { Faq, Warranties } from "../components/Blocks.jsx";
import { BodyLine } from "../components/Dividers.jsx";
import { ArrowRightIcon, CalendarIcon, MailIcon, MessageIcon, PhoneIcon } from "../icons/automotive-icons.jsx";

const WAYS = [
  { icon: PhoneIcon, title: "Call", body: "Talk through options and scheduling with our team.", href: TEL, action: BUSINESS.phone },
  { icon: MailIcon, title: "Email", body: "Good for several services or a fleet.", href: MAILTO, action: BUSINESS.email },
];

export function Contact() {
  const { openQuote, lines, inquiryLines } = useQuote();
  const { photoLink, building } = useServiceRequest();
  const photo = {
    icon: MessageIcon, title: "Text a photo", href: photoLink, action: "Text Carlos",
    body: building ? "Include the number of windows and their approximate sizes." : "Show Carlos the seats, glass or paint you want to change.",
  };
  return (
    <>
      <section aria-labelledby="contact-title" className="wrap pb-16 pt-8 lg:pb-16 lg:pt-14">
        <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-5">
            <SectionHead as="h1" id="contact-title" title={`Contact our ${BUSINESS.city} shop`}
              lede={`Tell ${BUSINESS.owner} about your project. He can help you choose a finish, check pricing and plan the work.`} />
            <Button label={lines.length || inquiryLines.length ? "My estimate" : "Build my estimate"} emphasis="solid" size="lg" className="w-fit rounded-full" onPress={() => openQuote()} />
          </div>
          <section className="visit-info tile" aria-labelledby="visit-title">
            <h2 id="visit-title"><CalendarIcon size={22} />{BUSINESS.visitPolicy}</h2>
            <p>Tell Carlos what you need and which days work for you. Wait for him to confirm your appointment before you visit.</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Button as="a" href={APPOINTMENT_SMS} label="Text to schedule" icon={MessageIcon} emphasis="soft" showLabel size="lg" className="rounded-full" />
              <a className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-ink hover:underline" href={APPOINTMENT_EMAIL}>Email instead</a>
            </div>
          </section>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {[photo, ...WAYS].map(way => (
            <div key={way.title} className="tile-tonal flex flex-col gap-3 p-6">
              <IconBubble icon={way.icon} />
              <h2 className="m-0 text-xl font-bold">{way.title}</h2>
              <p className="m-0 text-muted-foreground">{way.body}</p>
              <Button as="a" href={way.href} label={way.action} icon={way.icon} emphasis="soft" tone="neutral" size="md" className="mt-auto w-fit max-w-full rounded-full" />
            </div>
          ))}
        </div>
      </section>
      <div className="wrap pb-6"><Warranties /></div>
      <BodyLine />
      <Faq topic="contact" />
      <BodyLine />
    </>
  );
}

export function NotFound() {
  return (
    <section aria-labelledby="nf-title" className="wrap flex min-h-[50dvh] flex-col justify-center gap-6 py-24">
      <SectionHead as="h1" id="nf-title" title="Page not found" />
      <div className="flex flex-wrap gap-3">
        <Button as={Link} to="/price-book" label="Open the price book" emphasis="solid" size="lg" icon={ArrowRightIcon} className="rounded-full" />
        <Button as={Link} to="/" label="Home" emphasis="soft" size="lg" className="rounded-full" />
      </div>
    </section>
  );
}
