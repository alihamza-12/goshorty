// Used only by spawned isolated integration tests via NODE_OPTIONS.
if (process.env.GOSHORTY_TEST_MOCK_REGCHECK === "1") {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async function(input, options) {
    const url = String(input);
    if (url.startsWith("https://www.regcheck.org.uk/api/reg.asmx/Check?")) {
      const registration = new URL(url).searchParams.get("RegistrationNumber");
      if (!registration) throw new Error("Expected registration");
      console.log("MOCK_REGCHECK_REQUEST");
      const raw = { CarMake: { CurrentTextValue: "Ford" }, CarModel: { CurrentTextValue: "Fiesta" }, RegistrationYear: "2018", FuelType: { CurrentTextValue: "Petrol" }, Colour: "Blue" };
      return new Response(`<Vehicle><vehicleJson>${JSON.stringify(raw)}</vehicleJson></Vehicle>`, { status: 200, headers: { "content-type": "application/xml" } });
    }
    return originalFetch(input, options);
  };
}
