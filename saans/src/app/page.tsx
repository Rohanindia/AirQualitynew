'use client';

import { lazy, Suspense, useCallback, useState } from 'react';
import AqiCard from '@/components/dashboard/AqiCard';
import HourlyChart from '@/components/dashboard/HourlyChart';
import { Hero } from '@/components/layout/Hero';
import LocationSearch from '@/components/location/LocationSearch';
import type { SelectedLocation } from '@/components/location/types';
import { PLAN_HEADING_ID } from '@/components/plan/ids';
import ProfileForm from '@/components/profile/ProfileForm';
import { StepCard } from '@/components/ui/Card';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { LoadingStatus } from '@/components/ui/Spinner';
import { useLatestRequest } from '@/hooks/useLatestRequest';
import { fetchAirQualityData, requestPlan } from '@/lib/apiClient';
import { findCurrentHourIndex, getAqiCategory, resolveCurrentAqi } from '@/lib/aqi';
import type { Profile } from '@/lib/schemas';

// Below-the-fold views load on demand to keep the initial bundle small.
const PlanView = lazy(() => import('@/components/plan/PlanView'));
const ImpactSimulator = lazy(() => import('@/components/impact/ImpactSimulator'));
const CommuteCalculator = lazy(() => import('@/components/impact/CommuteCalculator'));

/**
 * Main flow: 1) choose a location → live AQI dashboard, 2) describe the
 * household → personalised plan plus exposure and commute impact tools.
 */
export default function HomePage() {
  const [location, setLocation] = useState<SelectedLocation | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const air = useLatestRequest(fetchAirQualityData, 'Failed to load air quality data.');
  const plan = useLatestRequest(requestPlan, 'Could not generate plan. Please try again.');
  const { run: loadAir } = air;
  const { run: loadPlan, reset: resetPlan } = plan;

  const handleLocationSelect = useCallback(
    (selected: SelectedLocation) => {
      setLocation(selected);
      resetPlan();
      void loadAir(selected);
    },
    [loadAir, resetPlan],
  );

  const handleGeneratePlan = useCallback(
    (place: SelectedLocation, nextProfile: Profile) => {
      setProfile(nextProfile);
      void loadPlan({
        lat: place.lat,
        lon: place.lon,
        locationName: place.name,
        profile: nextProfile,
      });
    },
    [loadPlan],
  );

  // The plan response carries a fresher server-side AQI reading.
  const aqiData = plan.data?.aqi ?? air.data;
  const currentAqi = aqiData ? resolveCurrentAqi(aqiData) : null;

  return (
    <div className="space-y-8">
      <Hero />

      <StepCard step={1} title="Choose your location">
        <LocationSearch onSelect={handleLocationSelect} />
      </StepCard>

      <p role="status" className="sr-only">
        {location && currentAqi != null
          ? `Air quality for ${location.name}: AQI ${currentAqi}, ${getAqiCategory(currentAqi).label}.`
          : ''}
      </p>

      {air.isLoading && <LoadingStatus label="Loading air quality data…" />}
      {air.error && <ErrorAlert message={air.error} />}

      {aqiData && location && (
        <>
          <AqiCard data={aqiData} locationName={location.name} />
          <HourlyChart
            hourlyAqi={aqiData.hourly.us_aqi}
            currentIndex={findCurrentHourIndex(aqiData.hourly.time, aqiData.current.time)}
          />
          <StepCard
            step={2}
            title="Tell us about your household"
            description="All fields are optional. Your answers are saved on this device and only sent to generate your plan."
          >
            <ProfileForm
              onSubmit={nextProfile => handleGeneratePlan(location, nextProfile)}
              isLoading={plan.isLoading}
            />
          </StepCard>
        </>
      )}

      {plan.isLoading && <LoadingStatus label="Generating your personalized plan…" />}
      {plan.error && <ErrorAlert message={plan.error} />}

      {plan.data && profile && location && currentAqi != null && (
        <Suspense fallback={<LoadingStatus label="Loading plan…" />}>
          <section
            aria-labelledby={PLAN_HEADING_ID}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6"
          >
            <PlanView
              plan={plan.data.plan}
              aqi={currentAqi}
              source={plan.data.source}
              locationName={location.name}
              language={profile.language}
              note={plan.data.note}
            />
          </section>
          <div className="space-y-6">
            <ImpactSimulator hourlyPm25={plan.data.aqi.hourly.pm2_5} />
            <CommuteCalculator profile={profile} />
          </div>
        </Suspense>
      )}
    </div>
  );
}
