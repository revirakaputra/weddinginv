import { expect, it } from "vitest";
import { buildMessage } from "@/lib/smtpSocket";

it("builds a multipart message with encoded non-ASCII headers", () => {
  const { body, id } = buildMessage(
    { user: "toko@gmail.com", fromName: "Undangan Ayu & Bima", to: "tamu@example.test", subject: "Akses dashboard — undangan", html: "<p>Halo</p>", text: "Halo" },
    new Date("2027-01-01T00:00:00Z"), "abc-123",
  );
  expect(id).toBe("<abc-123@gmail.com>");
  expect(body).toContain('From: "Undangan Ayu & Bima" <toko@gmail.com>');
  expect(body).toContain("Subject: =?UTF-8?B?");
  expect(body).toContain("Content-Type: text/html; charset=UTF-8");
  expect(body.split("\r\n").every((line) => line.length <= 998)).toBe(true);
  const html = body.split("text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n")[1].split("\r\n")[0];
  expect(Buffer.from(html, "base64").toString()).toBe("<p>Halo</p>");
});
