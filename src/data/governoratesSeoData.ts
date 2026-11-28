import { JORDAN_GOVERNORATES, JORDAN_UTILITIES } from './jordanSolarData';
import { GOVERNORATE_SEO_PAGES } from './seoPages';
import type { Governorate } from '../utils/calculatorEngine';

export interface GovernorateSeoProfile {
  slug: Governorate;
  nameAr: string;
  utilityCompany: string;
  psh: number;
  optimalTiltDeg: number;
  seoTitle: string;
  seoDescription: string;
  heroHeading: string;
  localNote: string;
  highlights: string[];
  faqs: { question: string; answer: string }[];
}

export const GOVERNORATES_SEO: Record<Governorate, GovernorateSeoProfile> = Object.fromEntries(
  GOVERNORATE_SEO_PAGES.map((page) => {
    const gov =
      JORDAN_GOVERNORATES.find((g) => g.id === page.slug) ?? JORDAN_GOVERNORATES[0];
    const util = JORDAN_UTILITIES[gov.utilityId];

    const profile: GovernorateSeoProfile = {
      slug: gov.id as Governorate,
      nameAr: gov.nameAr,
      utilityCompany: `${util.nameAr} (${util.shortName})`,
      psh: gov.psh,
      optimalTiltDeg: gov.optimalTiltDeg,
      seoTitle: page.metaTitle,
      seoDescription: page.metaDescription,
      heroHeading: page.h1,
      localNote: page.localNote,
      highlights: page.highlights,
      faqs: page.faqs,
    };

    return [gov.id, profile];
  })
) as Record<Governorate, GovernorateSeoProfile>;
