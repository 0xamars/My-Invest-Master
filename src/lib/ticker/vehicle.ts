export function isFundLikeProfile(profile: {
  isEtf: boolean | null;
  isFund: boolean | null;
}): boolean {
  return profile.isEtf === true || profile.isFund === true;
}

export const FUND_FIGURES_NOTE =
  "This is a fund. Company revenue, income, EPS, and margins do not apply.";
