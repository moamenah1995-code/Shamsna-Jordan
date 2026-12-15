# Return a 30-day history of the air pollutants and relative concentrations that affected a specified geographic location.

## Overview

The Air Quality API `history:lookup` endpoint provides historical hourly air
quality information for a specific geographic location over a given time range,
up to a maximum of 30 days in the past. You can request data for a single hour,
a specific number of past hours, or a defined `startTime` and `endTime` period.
Furthermore, you can configure the request to return specific Air Quality
Indexes (AQIs), pollutant concentration levels, and health recommendations.

## Endpoint

Send an HTTP `POST` request to the following URL, passing your API key as a
query parameter:

```
https://airquality.googleapis.com/v1/history:lookup?key=YOUR_API_KEY
```

### Required Headers

Include the standard `Content-Type` header and the Google Maps Platform usage
attribution header in all REST calls:

*   `Content-Type: application/json`
*   `X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1`

--------------------------------------------------------------------------------

## Request Parameters

Include your request options in the JSON request body:

*   **`location`** (Required): An object containing the `latitude` and
    `longitude` coordinates of the target location.
*   **Time Specification** (Required - choose one of the following methods,
    ensuring the timeframe is within the past 30 days):
    *   `dateTime`: An RFC 3339 timestamp string (e.g.,
        `"2023-06-26T15:01:23Z"`) to query a single hour.
    *   `hours`: An integer specifying the number of hours back from the current
        time to retrieve (up to 720 hours / 30 days).
    *   `period`: An object containing `startTime` and `endTime` RFC 3339
        timestamp strings.
*   **`pageSize`** (Optional): The maximum number of hourly records to return
    per page.
*   **`pageToken`** (Optional): The token retrieved from a previous response's
    `nextPageToken` field to fetch the subsequent page of results.
*   **`extraComputations`** (Optional): An array of strings to request
    additional information such as pollutant concentrations
    (`"POLLUTANT_CONCENTRATION"`), additional details
    (`"POLLUTANT_ADDITIONAL_INFO"`), local AQIs (`"LOCAL_AQI"`), or health
    recommendations (`"HEALTH_RECOMMENDATIONS"`).

--------------------------------------------------------------------------------

## Implementation Examples

### 1. Single Hour Request

To retrieve air quality history for a single past hour, specify the `dateTime`
and `location` in the request body:

```bash
curl -X POST -d '{
  "dateTime": "2023-06-26T15:01:23Z",
  "location": {
    "latitude": 37.419734,
    "longitude": -122.0827784
  }
}' \
-H 'Content-Type: application/json' \
-H 'X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1' \
'https://airquality.googleapis.com/v1/history:lookup?key=YOUR_API_KEY'
```

#### Single Hour Response

By default, the response includes the Universal AQI (`uaqi`) with basic AQI
information and the dominant pollutant:

```json
{
    "hoursInfo": [
        {
            "dateTime": "2023-06-26T15:00:00Z",
            "indexes": [
                {
                    "code": "uaqi",
                    "displayName": "Universal AQI",
                    "aqi": 73,
                    "aqiDisplay": "73",
                    "color": {
                        "red": 118,
                        "green": 202,
                        "blue": 51,
                        "alpha": 255
                    },
                    "category": "Good air quality",
                    "dominantPollutant": "pm10"
                }
            ]
        }
    ],
    "regionCode": "us"
}
```

*(Note: If a `color` channel value is `0`, that specific field is omitted from
the response).*

--------------------------------------------------------------------------------

### 2. Time Range Requests & Pagination

Results for multiple hours are returned in pages, with the most recent results
returned first.

#### Option A: Requesting by Number of Hours (`hours`)

The following request asks for 4 hours of history, with 2 records per page
(`pageSize: 2`):

```bash
curl -X POST -d '{
  "hours": 4,
  "pageSize": 2,
  "pageToken": "",
  "location": {
    "latitude": 37.419734,
    "longitude": -122.0827784
  }
}' \
-H 'Content-Type: application/json' \
-H 'X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1' \
'https://airquality.googleapis.com/v1/history:lookup?key=YOUR_API_KEY'
```

#### Option B: Requesting by Start and End Timestamps (`period`)

Alternatively, pass an explicit `period` object containing `startTime` and
`endTime`:

```bash
curl -X POST -d '{
  "period": {
      "startTime": "2023-06-15T08:00:00Z",
      "endTime": "2023-06-15T12:00:00Z"
  },
  "pageSize": 2,
  "pageToken": "",
  "location": {
    "latitude": 37.419734,
    "longitude": -122.0827784
  }
}' \
-H 'Content-Type: application/json' \
-H 'X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1' \
'https://airquality.googleapis.com/v1/history:lookup?key=YOUR_API_KEY'
```

#### Paginated Response

Because `pageSize` was set to `2` for a 4-hour query, the response returns the
most recent two hours along with a `nextPageToken`:

```json
{
    "hoursInfo": [
        {
            "dateTime": "2023-06-15T11:00:00Z",
            "indexes": [
                {
                    "code": "uaqi",
                    "displayName": "Universal AQI",
                    "aqi": 83,
                    "aqiDisplay": "83",
                    "color": {
                        "red": 74,
                        "green": 185,
                        "blue": 54,
                        "alpha": 255
                    },
                    "category": "Excellent air quality",
                    "dominantPollutant": "o3"
                }
            ]
        },
        {
            "dateTime": "2023-06-15T10:00:00Z",
            "indexes": [
                {
                    "code": "uaqi",
                    "displayName": "Universal AQI",
                    "aqi": 89,
                    "aqiDisplay": "89",
                    "color": {
                        "red": 48,
                        "green": 175,
                        "blue": 55,
                        "alpha": 255
                    },
                    "category": "Excellent air quality",
                    "dominantPollutant": "o3"
                }
            ]
        }
    ],
    "regionCode": "us",
    "nextPageToken": "ChYaEgl3gv3XubVCQBEsNMY9TTdUMTE6MDA6MDA"
}
```

#### Fetching the Next Page

To retrieve the remaining hours, send another request with `pageToken` set to
the `nextPageToken` value from the previous response.

> **Important:** When passing a `pageToken`, all other request parameters
> (`hours`/`period`, `pageSize`, `location`, etc.) must strictly match the
> original call that generated the token.

```bash
curl -X POST -d '{
  "hours": 4,
  "pageSize": 2,
  "pageToken": "ChYaEgl3gv3XubVCQBEsNMY9TTdUMTE6MDA6MDA",
  "location": {
    "latitude": 37.419734,
    "longitude": -122.0827784
  }
}' \
-H 'Content-Type: application/json' \
-H 'X-Goog-Maps-Solution-ID: gmp_git_agentskills_v1' \
'https://airquality.googleapis.com/v1/history:lookup?key=YOUR_API_KEY'
```
