export type VehicleDetails = {
  registration: string;
  make: string;
  model: string;
  year: number;
  fuelType: "PETROL" | "DIESEL" | "ELECTRIC" | "HYBRID";
  colour?: string;
  description?: string;
  bodyStyle?: string;
  transmission?: string;
  engineCapacityCC?: number;
  variant?: string;
  numberOfDoors?: number;
  numberOfSeats?: number;
  vehicleInsuranceGroup?: number;
  vehicleInsuranceGroupOutOf?: number;
  immobiliser?: string;
  indicativeValue?: number;
  driverSide?: string;
  imageUrl?: string;
  abiCode?: string;
  vehicleIdentificationNumber?: string;
  engineCode?: string;
  engineNumber?: string;
  regCheckData?: Record<string, unknown>;
};

export type VerifiedLookup = {
  verified: true;
  provider: "regcheck";
  verifiedAt: Date;
  vehicle: VehicleDetails;
};

export class LookupError extends Error {
  constructor(message: string, public status: number, public code: string) {
    super(message);
    this.name = "LookupError";
  }
}

export function normalizeRegistration(value: unknown): string {
  if (typeof value !== "string" || !/^[a-z0-9\s]{1,20}$/i.test(value)) {
    throw new LookupError("Enter a valid vehicle registration.", 400, "INVALID_REGISTRATION");
  }
  const registration = value.replace(/\s+/g, "").toUpperCase();
  if (registration.length < 1 || registration.length > 10) {
    throw new LookupError("Enter a valid vehicle registration.", 400, "INVALID_REGISTRATION");
  }
  return registration;
}

export function isVehicleDetails(value: unknown, registration: string): value is VehicleDetails {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v.registration === registration && typeof v.make === "string" && !!v.make.trim() &&
    typeof v.model === "string" && !!v.model.trim() && typeof v.year === "number" &&
    Number.isInteger(v.year) && v.year >= 1886 && v.year <= new Date().getUTCFullYear() + 1 &&
    typeof v.fuelType === "string" && ["PETROL", "DIESEL", "ELECTRIC", "HYBRID"].includes(v.fuelType);
}
