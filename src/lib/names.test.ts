import { describe, expect, it } from "vitest";
import { displayName, fixName, greetingName } from "./names";

describe("names", () => {
  it("adds (Mridula) to Abhay Krishna", () => {
    expect(fixName("Abhay Krishna")).toBe("Abhay Krishna (Mridula)");
    expect(fixName("abhay krishna")).toBe("Abhay Krishna (Mridula)");
  });

  it("is idempotent", () => {
    expect(fixName("Abhay Krishna (Mridula)")).toBe("Abhay Krishna (Mridula)");
    expect(fixName(fixName("Abhay Krishna"))).toBe("Abhay Krishna (Mridula)");
  });

  it("leaves other names alone", () => {
    expect(fixName("Babu Duraiswamy")).toBe("Babu Duraiswamy");
    expect(fixName("Abhay Krishnan")).toBe("Abhay Krishnan");
  });

  it("displayName fixes the name and falls back to the email", () => {
    expect(displayName("Abhay Krishna", "a@x.com")).toBe("Abhay Krishna (Mridula)");
    expect(displayName(null, "babu@techjays.com")).toBe("babu");
    expect(displayName("  ", "")).toBe("Someone");
  });

  it("greetingName keeps a bracketed name whole", () => {
    expect(greetingName("Babu Duraiswamy")).toBe("Babu");
    expect(greetingName("Abhay Krishna (Mridula)")).toBe("Abhay Krishna (Mridula)");
  });
});
