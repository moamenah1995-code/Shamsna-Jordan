# Return an Estimate of Hours of Sunshine per Year on a Building Roof

## Overview

The Solar API's `buildingInsights:findClosest` endpoint provides insights about
the location, dimensions, and solar potential of the building closest to a given
coordinate. You can use this endpoint to estimate the hours of sunshine per year
on the roof of a building, including:

-   The maximum number of sunshine hours received per year by any point on the
    roof (`maxSunshineHoursPerYear`).
-   Sunshine quantiles across the entire roof
    (`wholeRoofStats.sunshineQuantiles`), the entire building
    (`buildingStats.sunshineQuantiles`), and individual roof segments
    (`roofSegmentStats[].stats.sunshineQuantiles`).

## Endpoint & Authentication

### HTTP Request

Send an HTTP `GET` request to:

```http
https://solar.googleapis.com/v1/buildingInsights:findClosest
```

### Query Parameters

Parameter            | Type     | Required                 | Description
:------------------- | :------- | :----------------------- | :----------
`location.latitude`  | `number` | Yes                      | The latitude coordinate of the target location.
`location.longitude` | `number` | Yes                      | The longitude coordinate of the target location.
`requiredQuality`    | `string` | No                       | The minimum required imagery quality level (`HIGH`, `MEDIUM`, or `BASE`). The API always returns the highest quality data available at the location that meets or exceeds this threshold. Note: `IMAGERY_QUALITY_UNSPECIFIED` is not a valid input.
`additionalInsights` | `string` | No                       | Set to `DETECTED_ARRAYS` to include information about existing rooftop solar installations detected via satellite imagery.
`key`                | `string` | Yes (if not using OAuth) | Your Google Cloud API key.

### Headers

Include the usage attribution header in all standard REST requests:

-   `X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1`
-   If authenticating via OAuth (testing environments):
    -   `Authorization: Bearer YOUR_ACCESS_TOKEN`
    -   `X-Goog-User-Project: PROJECT_NUMBER_OR_ID`

--------------------------------------------------------------------------------

## Code Examples

### cURL (API Key)

```bash
curl -X GET "https://solar.googleapis.com/v1/buildingInsights:findClosest?location.latitude=37.4450&location.longitude=-122.1390&requiredQuality=HIGH&key=YOUR_API_KEY" \
  -H "X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1"
```

### cURL (OAuth Token)

```bash
curl -X GET "https://solar.googleapis.com/v1/buildingInsights:findClosest?location.latitude=37.4450&location.longitude=-122.1390" \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "X-Goog-User-Project: PROJECT_NUMBER_OR_ID" \
  -H "X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1"
```

### TypeScript / JavaScript

```typescript
export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface SizeAndSunshineStats {
  areaMeters2: number;
  sunshineQuantiles: number[];
  groundAreaMeters2: number;
}

export interface RoofSegmentSizeAndSunshineStats {
  pitchDegrees: number;
  azimuthDegrees: number;
  stats: SizeAndSunshineStats;
  center: LatLng;
  planeHeightAtCenterMeters: number;
}

export interface SolarPotential {
  maxArrayPanelsCount: number;
  maxArrayAreaMeters2: number;
  maxSunshineHoursPerYear: number;
  carbonOffsetFactorKgPerMwh: number;
  wholeRoofStats: SizeAndSunshineStats;
  buildingStats: SizeAndSunshineStats;
  roofSegmentStats: RoofSegmentSizeAndSunshineStats[];
}

export interface BuildingInsightsResponse {
  name: string;
  center: LatLng;
  solarPotential: SolarPotential;
  imageryQuality: 'HIGH' | 'MEDIUM' | 'BASE';
}

/**
 * Fetches building insights and extracts annual sunshine estimates for a location.
 *
 * @param latitude  Target latitude coordinate.
 * @param longitude Target longitude coordinate.
 * @param apiKey    Google Cloud API key.
 */
export async function getBuildingSunshineEstimate(
  latitude: number,
  longitude: number,
  apiKey: string,
): Promise<BuildingInsightsResponse> {
  const params = new URLSearchParams({
    'location.latitude': latitude.toFixed(5),
    'location.longitude': longitude.toFixed(5),
    requiredQuality: 'BASE',
    key: apiKey,
  });

  const response = await fetch(
    `https://solar.googleapis.com/v1/buildingInsights:findClosest?${params.toString()}`,
    {
      method: 'GET',
      headers: {
        'X-Goog-Maps-Solution-ID': 'gmp_git_agentskills_v1',
      },
    },
  );

  const content = await response.json();
  if (!response.ok) {
    console.error('Error fetching buildingInsights:', content);
    throw content;
  }

  console.log(
    'Max Sunshine Hours Per Year:',
    content.solarPotential.maxSunshineHoursPerYear,
  );
  console.log(
    'Whole Roof Sunshine Quantiles:',
    content.solarPotential.wholeRoofStats.sunshineQuantiles,
  );

  return content as BuildingInsightsResponse;
}
```

--------------------------------------------------------------------------------

## Interpreting the Response

The response returns a JSON object containing `solarPotential`. Key fields for
estimating annual sunshine hours include:

1.  **`solarPotential.maxSunshineHoursPerYear`**: The maximum number of sunshine
    hours received per year by any point on the roof.
2.  **`solarPotential.wholeRoofStats.sunshineQuantiles`**: An array of 11
    numbers representing the deciles (from 0th to 100th percentile) of annual
    sunshine hours across the entire roof area.
3.  **`solarPotential.roofSegmentStats`**: An array of individual roof segments,
    each containing:
    -   `pitchDegrees`: Angle of the roof segment relative to horizontal.
    -   `azimuthDegrees`: Compass direction the roof segment faces (e.g.,
        between `90` and `270` indicates a south-facing roof segment).
    -   `stats.sunshineQuantiles`: Annual sunshine hour quantiles specifically
        for that roof segment.

### Sample Response Excerpt

```json
{
  "name": "buildings/ChIJh0CMPQW7j4ARLrRiVvmg6Vs",
  "center": {
    "latitude": 37.4449439,
    "longitude": -122.13914659999998
  },
  "solarPotential": {
    "maxArrayPanelsCount": 1163,
    "maxArrayAreaMeters2": 1903.5983,
    "maxSunshineHoursPerYear": 1802,
    "carbonOffsetFactorKgPerMwh": 428.9201,
    "wholeRoofStats": {
      "areaMeters2": 2399.3958,
      "sunshineQuantiles": [
        351, 1396, 1474, 1527, 1555, 1596, 1621, 1640, 1664, 1759, 1864
      ],
      "groundAreaMeters2": 2279.71
    },
    "roofSegmentStats": [
      {
        "pitchDegrees": 11.350553,
        "azimuthDegrees": 269.6291,
        "stats": {
          "areaMeters2": 452.00052,
          "sunshineQuantiles": [
            408, 1475, 1546, 1575, 1595, 1606, 1616, 1626, 1635, 1643, 1761
          ],
          "groundAreaMeters2": 443.16
        },
        "center": {
          "latitude": 37.444972799999995,
          "longitude": -122.13936369999999
        },
        "planeHeightAtCenterMeters": 10.7835045
      }
    ]
  },
  "imageryQuality": "HIGH"
}
```

--------------------------------------------------------------------------------

## Error Handling & Edge Cases

-   **`404 NOT_FOUND` due to Imagery Quality**: If a location does not have
    imagery that meets the requested `requiredQuality`, the Solar API returns a
    `404` status code (`NOT_FOUND`). To maximize coverage, set
    `requiredQuality=BASE`—the API will still automatically return `HIGH` or
    `MEDIUM` quality data if available at that location.
-   **Single Building Resolution**: `buildingInsights:findClosest` always
    returns data for a single building. If two buildings are equidistant from
    the requested coordinates, the API arbitrarily selects one. Inspect the
    `boundingBox` field in the response to verify which building was returned.
-   **Discrepancies with Geocoding API**: The Solar API uses Google's
    proprietary building footprint data rather than address points, so center
    coordinates may differ slightly from Geocoding API results.
-   **European Economic Area (EEA) Restrictions**: If your billing address is in
    the EEA, the Google Maps Platform EEA Terms of Service apply, and certain
    content from the Solar API may not be returned.
