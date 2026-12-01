import { describe, expect, it } from "vitest";
import { parseVoiceWorkout } from "./voice";

describe("parseVoiceWorkout", () => {
  it("parses an activity with minutes", () => {
    expect(parseVoiceWorkout("Work out 5 minutes")).toEqual({
      activity: "Workout",
      unit: "min",
      amount: 5,
    });
    expect(parseVoiceWorkout("Stretching 5 minutes")).toEqual({
      activity: "Stretching",
      unit: "min",
      amount: 5,
    });
  });

  it("uses the activity's natural unit when none is spoken", () => {
    expect(parseVoiceWorkout("Push ups 10")).toEqual({
      activity: "Push-ups",
      unit: "reps",
      amount: 10,
    });
    expect(parseVoiceWorkout("push-ups, 10.")).toMatchObject({ activity: "Push-ups", amount: 10 });
  });

  it("lets a spoken unit override the default", () => {
    expect(parseVoiceWorkout("Push ups 2 minutes")).toMatchObject({ unit: "min", amount: 2 });
    expect(parseVoiceWorkout("walking 20 reps")).toMatchObject({ unit: "reps", amount: 20 });
  });

  it("parses weights lifted as reps", () => {
    expect(parseVoiceWorkout("1.5 kg 10")).toEqual({
      activity: "1.5 kg",
      unit: "reps",
      amount: 10,
    });
    expect(parseVoiceWorkout("1.5 kilograms 10 times")).toMatchObject({
      activity: "1.5 kg",
      amount: 10,
    });
    expect(parseVoiceWorkout("2kg 12")).toMatchObject({ activity: "2 kg", amount: 12 });
  });

  it("understands number words", () => {
    expect(parseVoiceWorkout("stretching five minutes")).toMatchObject({ amount: 5 });
    expect(parseVoiceWorkout("one point five kg ten")).toMatchObject({
      activity: "1.5 kg",
      amount: 10,
    });
    expect(parseVoiceWorkout("yoga twenty five minutes")).toMatchObject({ amount: 25 });
  });

  it("keeps unknown activities as typed, capitalised", () => {
    expect(parseVoiceWorkout("badminton 30 minutes")).toEqual({
      activity: "Badminton",
      unit: "min",
      amount: 30,
    });
  });

  it("returns null when it cannot find an activity and an amount", () => {
    expect(parseVoiceWorkout("")).toBeNull();
    expect(parseVoiceWorkout("stretching")).toBeNull();
    expect(parseVoiceWorkout("10")).toBeNull();
    expect(parseVoiceWorkout("1.5 kg")).toBeNull();
    expect(parseVoiceWorkout("yoga 0 minutes")).toBeNull();
    expect(parseVoiceWorkout("yoga 1000 minutes")).toBeNull();
  });
});
