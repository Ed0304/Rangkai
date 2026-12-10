// Shared prediction shape. Mock and real clients both return this so the
// Studio UI never needs to know which one produced the result.
export interface Prediction {
  label: string;
  /** 0–1 confidence score. */
  confidence: number;
  /** True for clearly labelled mock data, false for real model inference. */
  mocked: boolean;
}

// Future real API client. The Studio currently calls predictMock() from
// src/mocks/prediction.ts instead. When Express integration lands, this
// function will accept the recorded/uploaded video Blob, POST it to Express,
// and return the real result — while the mock stays available for UI work.
export async function predictViaApi(): Promise<Prediction> {
  throw new Error(
    "predictViaApi is not implemented yet — Express integration lands in a later phase.",
  );
}
