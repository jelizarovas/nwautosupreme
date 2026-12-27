import { Button } from "@jel/ui";
import { useQuote } from "../lib/quote.jsx";
import { BUSINESS, MAILTO, SMS, TEL } from "../lib/contact.js";
import { Link } from "../lib/router.jsx";
import { SectionHead, IconBubble } from "../components/ui.jsx";
import { Faq, Promises } from "../components/Blocks.jsx";
import { BodyLine } from "../components/Dividers.jsx";
import { ArrowRightIcon, MailIcon, MessageIcon, PhoneIcon } from "../icons/automotive-icons.jsx";

const WAYS = [
  { icon: MessageIcon, title: "Text a photo", body: "Send the seats, glass or paint with your year, make and model.", href: SMS, action: "Text a photo" },
  { icon: PhoneIcon, title: "Call", body: "Talk through options and scheduling with our team.", href: TEL, action: BUSINESS.phone },
  { icon: MailIcon, title: "Email", body: "Good for several services or a fleet.", href: MAILTO, action: BUSINESS.email },
];

export function Contact() {
  const { openQuote } = useQuote();
  return (
    <>
      <section aria-labelledby="contact-title" className="wrap pb-16 pt-8 lg:pb-16 lg:pt-14">
        <div className="flex flex-col gap-6">
          <SectionHead as="h1" id="contact-title" title={`Contact our ${BUSINESS.city} shop`} lede={`Tell ${BUSINESS.owner} what you’d like to change. Include your vehicle’s year, make and model so he can check the fit.`} />
          <div className="visit-info">
            <h2>Planning a visit to {BUSINESS.city}, {BUSINESS.region}?</h2>
            <p><a href={TEL} className="underline">Call</a> or <a href={SMS} className="underline">text Carlos</a> for directions, current hours and a drop-off time. Ask when your vehicle will be ready.</p>
          </div>
          <div className="flex flex-col gap-2">
            <Button label="Build my estimate" emphasis="solid" size="lg" className="w-fit rounded-full" onPress={() => openQuote()} />
            <p className="m-0 text-sm text-muted-foreground">Prepare a request to send by text or email.</p>
          </div>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {WAYS.map(way => (
            <div key={way.title} className="tile-tonal flex flex-col gap-3 p-6">
              <IconBubble icon={way.icon} />
              <h2 className="m-0 text-xl font-bold">{way.title}</h2>
              <p className="m-0 text-muted-foreground">{way.body}</p>
              <Button as="a" href={way.href} label={way.action} icon={way.icon} emphasis="soft" tone="neutral" size="md" className="mt-auto w-fit max-w-full rounded-full" />
            </div>
          ))}
        </div>
      </section>
      <section aria-label="Warranties" className="wrap pb-6"><Promises /></section>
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
