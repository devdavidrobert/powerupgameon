export class SpinSegmentMismatchError extends Error {
  readonly prizeId: string;
  readonly wheelIds: string[];

  constructor(prizeId: string, wheelIds: string[]) {
    super(`Spin prize id "${prizeId}" not found on wheel. Available: ${wheelIds.join(", ")}`);
    this.name = "SpinSegmentMismatchError";
    this.prizeId = prizeId;
    this.wheelIds = wheelIds;
  }
}

export class SpinCampaignMismatchError extends Error {
  constructor(expected: string, received: string) {
    super(`Campaign mismatch: expected "${expected}", received "${received}"`);
    this.name = "SpinCampaignMismatchError";
  }
}

export const SPIN_SEGMENT_MISMATCH_MESSAGE =
  "Wheel configuration error. Please refresh the page.";
