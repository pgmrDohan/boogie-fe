// Google Places API (New). The legacy nearbysearch/autocomplete JSON
// endpoints have no CORS support; these POST endpoints do.
const PLACES_URL = "https://places.googleapis.com/v1/places";
// The legacy rankby=distance search had no radius; 50 km is the API maximum.
const NEARBY_RADIUS_METERS = 50000;
// Same bias the app used for autocomplete.
const AUTOCOMPLETE_BIAS_METERS = 5000;

export type Coords = {latitude: number; longitude: number};

export type Place = {id: string; name: string; address: string};

type NearbyResponse = {
  places?: {
    id: string;
    displayName?: {text: string};
    shortFormattedAddress?: string;
    formattedAddress?: string;
  }[];
};

type AutocompleteResponse = {
  suggestions?: {
    placePrediction?: {
      placeId: string;
      text?: {text: string};
      structuredFormat?: {
        mainText?: {text: string};
        secondaryText?: {text: string};
      };
    };
  }[];
};

const post = async <T>(
  path: string,
  fieldMask: string,
  body: unknown,
): Promise<T> => {
  const response = await fetch(`${PLACES_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": import.meta.env.VITE_GOOGLE_PLACES_API_KEY ?? "",
      "X-Goog-FieldMask": fieldMask,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Places API ${response.status}`);
  return (await response.json()) as T;
};

export const searchNearby = async ({
  latitude,
  longitude,
}: Coords): Promise<Place[]> => {
  const data = await post<NearbyResponse>(
    ":searchNearby",
    "places.id,places.displayName,places.shortFormattedAddress,places.formattedAddress",
    {
      languageCode: "ko",
      rankPreference: "DISTANCE",
      maxResultCount: 20,
      locationRestriction: {
        circle: {center: {latitude, longitude}, radius: NEARBY_RADIUS_METERS},
      },
    },
  );
  return (data.places ?? []).map((place) => ({
    id: place.id,
    name: place.displayName?.text ?? "",
    address: place.shortFormattedAddress ?? place.formattedAddress ?? "",
  }));
};

export const autocompletePlaces = async (
  input: string,
  coords: Coords | null,
): Promise<Place[]> => {
  const data = await post<AutocompleteResponse>(
    ":autocomplete",
    "suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat",
    {
      input,
      languageCode: "ko",
      ...(coords && {
        locationBias: {
          circle: {center: coords, radius: AUTOCOMPLETE_BIAS_METERS},
        },
      }),
    },
  );
  return (data.suggestions ?? []).flatMap(({placePrediction: prediction}) =>
    prediction
      ? [
          {
            id: prediction.placeId,
            name:
              prediction.structuredFormat?.mainText?.text ??
              prediction.text?.text ??
              "",
            address:
              prediction.structuredFormat?.secondaryText?.text ??
              prediction.text?.text ??
              "",
          },
        ]
      : [],
  );
};
