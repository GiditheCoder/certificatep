/**
 * Hides most of an email address for display, e.g. on OTP screens:
 * "johndoe@gmail.com" → "jo•••e@g•••l.com". Short parts keep only their first letter.
 */
export const maskEmail = (value: string): string => {
  const email = value.trim();
  const at = email.lastIndexOf("@");
  if (at < 1) return email ? "•••" : "";

  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : "";

  const maskPart = (part: string, keepStart: number) =>
    part.length <= keepStart + 1
      ? `${part.charAt(0)}•••`
      : `${part.slice(0, keepStart)}•••${part.slice(-1)}`;

  return `${maskPart(local, local.length > 4 ? 2 : 1)}@${maskPart(host, 1)}${tld}`;
};
