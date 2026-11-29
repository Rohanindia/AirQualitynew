import {
  DEFAULT_TIME_BUDGET,
  EXPOSURE_SCHEDULE,
  MICROENVIRONMENT_FACTORS,
  type TimeBudget,
} from './constants';
import { clamp, meanOf, roundTo } from './math';

/** Inputs for the what-if exposure estimate. */
export interface ExposureConfig {
  /** Hourly PM2.5 values (index 0 = midnight; ≥ 30 points covers the night). */
  hourlyPm25: ReadonlyArray<number | null>;
  /** Wear a well-fitted N95 outdoors and while commuting. */
  useN95: boolean;
  /** Run a HEPA purifier indoors. */
  usePurifier: boolean;
  /** Move outdoor time to the cleanest daytime window. */
  shiftToCleanWindow: boolean;
  /** Series index where the cleanest window starts, if known. */
  bestWindowStart: number | null;
  /** Optional overrides for the default daily time budget (hours). */
  timeBudget?: Partial<TimeBudget>;
}

/** Result of {@link estimateExposure}. Doses are in µg/m³·h. */
export interface ExposureEstimate {
  baselineDose: number;
  modifiedDose: number;
  reductionPercent: number;
}

/** Mean PM2.5 over `hours` hours starting at `startIndex`, falling back to the whole-series mean. */
function averagePm25(
  hourly: ReadonlyArray<number | null>,
  startIndex: number,
  hours: number,
): number {
  return meanOf(hourly.slice(startIndex, startIndex + hours)) ?? meanOf(hourly) ?? 0;
}

interface ActivityConcentrations {
  sleep: number;
  otherIndoors: number;
  commute: number;
  outdoors: number;
}

function typicalDayConcentrations(hourly: ReadonlyArray<number | null>): ActivityConcentrations {
  const { sleep, otherIndoors, morningCommuteHour, eveningCommuteHour, outdoors } =
    EXPOSURE_SCHEDULE;
  return {
    sleep: averagePm25(hourly, sleep.startHour, sleep.hours),
    otherIndoors: averagePm25(hourly, otherIndoors.startHour, otherIndoors.hours),
    commute:
      (averagePm25(hourly, morningCommuteHour, 1) + averagePm25(hourly, eveningCommuteHour, 1)) / 2,
    outdoors: averagePm25(hourly, outdoors.startHour, outdoors.hours),
  };
}

function dailyDose(
  budget: TimeBudget,
  pm25: ActivityConcentrations,
  indoorFactor: number,
  outdoorFactor: number,
): number {
  return (
    (budget.sleepIndoors * pm25.sleep + budget.otherIndoors * pm25.otherIndoors) * indoorFactor +
    (budget.commute * pm25.commute + budget.outdoors * pm25.outdoors) * outdoorFactor
  );
}

/**
 * Estimates daily PM2.5 exposure dose: Σ hours × PM2.5 × microenvironment factor.
 *
 * @remarks
 * An illustrative educational estimate, not a precise exposure assessment.
 * Activity level, breathing rate, mask fit, purifier sizing and room sealing
 * are not modelled.
 */
export function estimateExposure(config: ExposureConfig): ExposureEstimate {
  const budget: TimeBudget = { ...DEFAULT_TIME_BUDGET, ...config.timeBudget };
  const typical = typicalDayConcentrations(config.hourlyPm25);

  const baselineDose = dailyDose(
    budget,
    typical,
    MICROENVIRONMENT_FACTORS.indoorsNaturalVentilation,
    MICROENVIRONMENT_FACTORS.outdoors,
  );

  const shifted =
    config.shiftToCleanWindow && config.bestWindowStart != null
      ? {
          ...typical,
          outdoors: averagePm25(
            config.hourlyPm25,
            config.bestWindowStart,
            EXPOSURE_SCHEDULE.outdoors.hours,
          ),
        }
      : typical;

  const modifiedDose = dailyDose(
    budget,
    shifted,
    config.usePurifier
      ? MICROENVIRONMENT_FACTORS.indoorsWithPurifier
      : MICROENVIRONMENT_FACTORS.indoorsNaturalVentilation,
    config.useN95 ? MICROENVIRONMENT_FACTORS.outdoorsWithN95 : MICROENVIRONMENT_FACTORS.outdoors,
  );

  const reductionPercent =
    baselineDose > 0 ? Math.round(((baselineDose - modifiedDose) / baselineDose) * 100) : 0;

  return {
    baselineDose: roundTo(baselineDose, 1),
    modifiedDose: roundTo(modifiedDose, 1),
    reductionPercent: clamp(reductionPercent, 0, 100),
  };
}
