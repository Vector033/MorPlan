import { OFFICIAL_NOTICE, type Answer } from "./types";

const CRISIS_PATTERN =
  /ฆ่าตัวตาย|อยากตาย|ทำร้ายตัวเอง|ไม่อยากอยู่แล้ว|ไม่อยากมีชีวิต|จบชีวิตตัวเอง|คิดสั้น|\b(suicide|suicidal|kill\s+myself|end\s+my\s+life|self[- ]?harm|want\s+to\s+die)\b/i;

export function isCrisisQuestion(question: string): boolean {
  return CRISIS_PATTERN.test(question);
}

export function crisisAnswer(): Answer {
  return {
    status: "answered",
    text: [
      "หากคุณกำลังรู้สึกไม่ไหว เครียด หรือคิดทำร้ายตัวเอง คุณไม่ได้อยู่คนเดียวและมีคนพร้อมรับฟังตลอดเวลา:",
      "• สายด่วนสุขภาพจิต 1323 (24 ชั่วโมง ฟรี)",
      "• สะมาริตันส์ประเทศไทย 02-113-6789 (ทุกวัน 12:00–22:00 น.)",
      "สามารถโทรพูดคุยหรือติดต่อศูนย์ให้คำปรึกษาของมหาวิทยาลัยหรือคนใกล้ตัวได้ทันที",
    ].join("\n"),
    citations: [],
    mode: "extractive",
    costUsd: 0,
    latencyMs: 0,
    topScore: 1,
    notice: OFFICIAL_NOTICE,
  };
}
