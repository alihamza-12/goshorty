import "server-only";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { isVehicleDetails, LookupError, type VehicleDetails } from "./types";

function text(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value).trim().slice(0, 200);
  if (value && typeof value === "object" && "CurrentTextValue" in value) return text((value as { CurrentTextValue: unknown }).CurrentTextValue);
  return "";
}
function findVehicleJson(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  for (const [key, child] of Object.entries(value)) {
    if (key.split(":").pop() === "vehicleJson" && typeof child === "string") return child;
    const nested = findVehicleJson(child);
    if (nested) return nested;
  }
  return undefined;
}
function fuelType(value: unknown): VehicleDetails["fuelType"] | undefined {
  const fuel = text(value).toUpperCase();
  if (fuel.includes("HYBRID") || (fuel.includes("ELECTRIC") && (fuel.includes("PETROL") || fuel.includes("DIESEL")))) return "HYBRID";
  if (fuel.includes("ELECTRIC")) return "ELECTRIC";
  if (fuel.includes("DIESEL")) return "DIESEL";
  if (fuel.includes("PETROL")) return "PETROL";
  return undefined;
}

export function parseRegCheckResponse(xml: string, registration: string): VehicleDetails {
  if (xml.length > 1_000_000 || /<!DOCTYPE/i.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new LookupError("The vehicle service returned an invalid response.", 502, "PROVIDER_RESPONSE_INVALID");
  }
  let raw: Record<string, unknown>;
  try {
    const parsed = new XMLParser({ ignoreAttributes: false, parseTagValue: false }).parse(xml);
    const vehicleJson = findVehicleJson(parsed);
    if (!vehicleJson) throw new Error("Missing vehicle data");
    raw = JSON.parse(vehicleJson);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid vehicle data");
  } catch {
    throw new LookupError("Vehicle details were not found or could not be verified.", 502, "PROVIDER_RESPONSE_INVALID");
  }
  const capacity = Number(text(raw.EngineSize));
  const optionalNumber = (value: unknown) => {
    const normalized = text(value);
    if (!normalized) return undefined;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  const vehicle = {
    registration,
    make: text(raw.CarMake) || text(raw.MakeDescription),
    model: text(raw.CarModel) || text(raw.ModelDescription),
    year: Number(text(raw.RegistrationYear)),
    fuelType: fuelType(raw.FuelType),
    colour: text(raw.Colour) || undefined,
    description: text(raw.Description) || undefined,
    bodyStyle: text(raw.BodyStyle) || undefined,
    transmission: text(raw.Transmission) || undefined,
    engineCapacityCC: Number.isFinite(capacity) && capacity > 0 ? capacity : undefined,
    variant: text(raw.Variant) || undefined,
    numberOfDoors: optionalNumber(raw.NumberOfDoors),
    numberOfSeats: optionalNumber(raw.NumberOfSeats),
    vehicleInsuranceGroup: optionalNumber(raw.VehicleInsuranceGroup),
    vehicleInsuranceGroupOutOf: optionalNumber(raw.VehicleInsuranceGroupOutOf),
    immobiliser: text(raw.Immobiliser) || undefined,
    indicativeValue: optionalNumber(raw.IndicativeValue),
    driverSide: text(raw.DriverSide) || undefined,
    imageUrl: text(raw.ImageUrl) || undefined,
    abiCode: text(raw.ABICode).toUpperCase() || undefined,
    vehicleIdentificationNumber: text(raw.VehicleIdentificationNumber).toUpperCase() || undefined,
    engineCode: text(raw.EngineCode).toUpperCase() || undefined,
    engineNumber: text(raw.EngineNumber).toUpperCase() || undefined,
    // Preserve the same provider payload Cuvva stores; never expose it to the browser.
    regCheckData: raw,
  };
  if (!isVehicleDetails(vehicle, registration)) {
    throw new LookupError("Vehicle details were incomplete and could not be verified.", 502, "PROVIDER_RESPONSE_INCOMPLETE");
  }
  return vehicle;
}

/** Server-only account list. Fallbacks must be explicitly configured by the owner. */
function configuredUsernames(): string[] {
  const values = [process.env.REGCHECK_USERNAME || "", ...(process.env.REGCHECK_USERNAMES || "").split(",")];
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].slice(0, 4);
}

async function creditStatus(username: string): Promise<"zero" | "available" | "unknown"> {
  try {
    const params = new URLSearchParams({ username });
    const res = await fetch(`https://www.regcheck.org.uk/ajax/getcredits.aspx?${params}`, {
      cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    if (!res.ok || Number(res.headers.get("content-length")) > 1024) return "unknown";
    const value = (await res.text()).trim();
    if (!/^-?\d+(?:\.\d+)?$/.test(value)) return "unknown";
    const number = Number(value);
    if (!Number.isFinite(number)) return "unknown";
    return number <= 0 ? "zero" : "available";
  } catch {
    return "unknown";
  }
}

export async function fetchRegCheck(registration: string): Promise<VehicleDetails> {
  const usernames = configuredUsernames();
  if (!usernames.length) throw new LookupError("Vehicle lookup is not configured. Please contact support.", 503, "PROVIDER_NOT_CONFIGURED");
  let exhaustedAccounts = 0;
  let rejectedAccounts = 0;
  let limitedAccounts = 0;
  for (const username of usernames) {
    const params = new URLSearchParams({ RegistrationNumber: registration, username });
    let response: Response;
    try {
      response = await fetch(`https://www.regcheck.org.uk/api/reg.asmx/Check?${params}`, {
        headers: { Accept: "application/xml, text/xml, */*" }, cache: "no-store", signal: AbortSignal.timeout(10000),
      });
    } catch {
      // Do not automatically retry a network failure; the provider might have
      // processed the request before the connection failed.
      throw new LookupError("The vehicle service is temporarily unavailable. Please try again.", 502, "PROVIDER_UNAVAILABLE");
    }
    if (response.ok) {
      const length = Number(response.headers.get("content-length"));
      if (length > 1_000_000) throw new LookupError("The vehicle service returned an invalid response.", 502, "PROVIDER_RESPONSE_INVALID");
      const xml = await response.text();
      return parseRegCheckResponse(xml, registration);
    }

    let balance: "zero" | "available" | "unknown" = "unknown";
    if (response.status >= 500) balance = await creditStatus(username);
    // Fixed-value diagnostics only: never output account names, registrations,
    // request URLs, response bodies, or credentials.
    console.warn(`[regcheck] httpStatus=${response.status} creditStatus=${balance}`);

    if (balance === "zero") { exhaustedAccounts++; continue; }
    if (response.status === 401 || response.status === 403) { rejectedAccounts++; continue; }
    if (response.status === 429) { limitedAccounts++; continue; }
    // An HTTP 500 can mean an unknown vehicle OR a provider/account problem.
    // Never assert a particular cause or burn credits on unnecessary retries.
    throw new LookupError("The vehicle service could not complete the lookup. Please try again or contact support.", 502, "PROVIDER_REQUEST_FAILED");
  }
  if (exhaustedAccounts === usernames.length) throw new LookupError("The vehicle lookup account has no credits available. Please contact support.", 503, "PROVIDER_CREDITS_EXHAUSTED");
  if (rejectedAccounts === usernames.length) throw new LookupError("The vehicle lookup account was not accepted. Please contact support.", 503, "PROVIDER_ACCOUNT_REJECTED");
  if (limitedAccounts === usernames.length) throw new LookupError("The vehicle lookup service is busy. Please try again later.", 503, "PROVIDER_RATE_LIMITED");
  throw new LookupError("The configured vehicle lookup accounts are unavailable. Please contact support.", 503, "PROVIDER_ACCOUNTS_UNAVAILABLE");
}
