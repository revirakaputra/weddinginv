import { afterEach, describe, expect, it } from "vitest";
import { emailProvider } from "@/lib/email";

const KEYS = ["SMTP_USER", "SMTP_PASS", "RESEND_API_KEY", "EMAIL_FROM"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } });
const set = (v: Partial<Record<(typeof KEYS)[number], string>>) => { for (const k of KEYS) delete process.env[k]; Object.assign(process.env, v); };

describe("pilihan pengirim email", () => {
  it("Gmail dipakai bila diisi, bahkan bila Resend juga ada", () => {
    set({ SMTP_USER: "toko@gmail.com", SMTP_PASS: "abcd efgh ijkl mnop", RESEND_API_KEY: "re_x", EMAIL_FROM: "A <a@b.c>" });
    expect(emailProvider()).toBe("gmail");
  });
  it("Resend butuh kunci dan alamat pengirim", () => {
    set({ RESEND_API_KEY: "re_x" });
    expect(emailProvider()).toBeNull();
    set({ RESEND_API_KEY: "re_x", EMAIL_FROM: "A <a@b.c>" });
    expect(emailProvider()).toBe("resend");
  });
  it("Gmail butuh user dan App Password", () => {
    set({ SMTP_USER: "toko@gmail.com" });
    expect(emailProvider()).toBeNull();
  });
});
