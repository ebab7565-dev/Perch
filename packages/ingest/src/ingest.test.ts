import { describe, expect, it } from "vitest";
import { parseCsv, parsePastedText, parseReaxml } from "./index";
describe("ingest", () => {
  it("paste preview is private capture", () => {
    const r = parsePastedText("Room in Clayton $250/week bills included furnished");
    expect(r.rightsStatus).toBe("private_capture");
    expect(r.preview.rentPerWeek).toBe(250);
    expect(r.preview.suburb).toBe("Clayton");
  });
  it("csv importer", () => expect(parseCsv("title,suburb\nRoom,Clayton")).toEqual([{title:"Room",suburb:"Clayton"}]));
  it("reaxml stub is honest", () => expect(parseReaxml("<rental/>").ok).toBe(false));
});
