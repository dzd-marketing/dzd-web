import { PhoneNumber, getCountries, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength } from "libphonenumber-js/core";
import metadata from "libphonenumber-js/metadata.max.json";

export const countries = getCountries(metadata);
export const callingCode = country => getCountryCallingCode(country, metadata);
export function countryFlag(country) {
  return country.toUpperCase().replace(/./g, letter => String.fromCodePoint(127397 + letter.charCodeAt(0)));
}

// Validate against the selected country's numbering plan, including national prefixes.
export function validateWhatsAppNumber(value, country) {
  const input = value.trim();
  if (!input) return { error: "Enter your WhatsApp number." };
  if (!countries.includes(country) || !/^\+?[\d\s().-]+$/.test(input))
    return { error: "Enter a valid phone number using digits only." };
  const parsed = parsePhoneNumberFromString(input, { defaultCountry: country, extract: false }, metadata);
  if (parsed && parsed.countryCallingCode !== callingCode(country))
    return { error: "This number belongs to a different country. Check the country selection." };
  // Shared calling codes can be attributed to a neighboring territory by the
  // parser. Validate the national digits against the selected numbering plan.
  if (parsed && new PhoneNumber(country, parsed.nationalNumber, metadata).isValid())
    return { number: parsed.number };
  const lengthError = validatePhoneNumberLength(input, country, metadata);
  if (lengthError === "TOO_SHORT") return { error: "This number is too short for the selected country." };
  if (lengthError === "TOO_LONG") return { error: "This number is too long for the selected country." };
  return { error: "Enter a valid number for the selected country." };
}

export function validateContact({ name, email, phone, country }) {
  const errors = {};
  if (!name.trim()) errors.name = "Enter your full name.";
  else if (name.trim().length > 100) errors.name = "Name must be 100 characters or fewer.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Enter a valid email address.";
  const result = validateWhatsAppNumber(phone, country);
  if (result.error) errors.phone = result.error;
  return { errors, number: result.number };
}
