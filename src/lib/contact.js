// One source for the shop's contact details.
export const BUSINESS = {
  name: "NW Auto Supreme",
  owner: "Carlos Linares",
  phone: "(425) 919-9472",
  phoneE164: "+14259199472",
  phoneLd: "+1-425-919-9472",
  email: "nwautosupreme@gmail.com",
  city: "Renton",
  region: "WA",
  visitPolicy: "By appointment only",
  area: "Renton and Greater Seattle",
};

export const TEL = "tel:" + BUSINESS.phoneE164;
export const SMS = "sms:" + BUSINESS.phoneE164;
export const MAILTO = "mailto:" + BUSINESS.email;

export const smsWith = body => `${SMS}?body=${encodeURIComponent(body)}`;
export const mailWith = (subject, body) => `${MAILTO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

// A scheduling request starts a conversation. Carlos confirms the appointment.
const appointment = `Hi Carlos, I'd like to schedule an appointment at ${BUSINESS.name}. What dates do you have available?`;
export const APPOINTMENT_SMS = smsWith(appointment);
export const APPOINTMENT_EMAIL = mailWith("Appointment request", appointment);
