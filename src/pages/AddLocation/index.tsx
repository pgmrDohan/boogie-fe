import {useQuery} from "@tanstack/react-query";
import {useEffect, useState} from "react";
import {useLocation, useNavigate} from "react-router";

import {IconSearch, IconX} from "@/assets/icons";
import {Header, Spinner} from "@/components";
import {useDebouncedValue, useWriteDraft} from "@/hooks";
import {backToWrite} from "@/utils";

import styles from "./index.module.scss";
import {
  autocompletePlaces,
  type Coords,
  type Place,
  searchNearby,
} from "./places";

const MIN_QUERY_LENGTH = 2;

// /write/location
export default function AddLocation() {
  const navigate = useNavigate();
  const location = useLocation();
  const [, update] = useWriteDraft();
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState<Coords | null>(null);
  const [isLocating, setIsLocating] = useState(true);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setIsLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({coords: {latitude, longitude}}) => {
        setCoords({latitude, longitude});
        setIsLocating(false);
      },
      // 위치 권한 거부 또는 실패 시 조용히 무시
      () => setIsLocating(false),
      {enableHighAccuracy: false},
    );
  }, []);

  const nearby = useQuery({
    queryKey: ["places", "nearby", coords],
    queryFn: () => searchNearby(coords as Coords),
    enabled: !!coords,
    staleTime: 1000 * 60 * 5,
  });

  const searchTerm = useDebouncedValue(query.trim(), 200);
  const canSearch = searchTerm.length >= MIN_QUERY_LENGTH;
  const search = useQuery({
    queryKey: ["places", "autocomplete", searchTerm, coords],
    queryFn: () => autocompletePlaces(searchTerm, coords),
    enabled: canSearch,
  });

  const select = (place: Place) => {
    update({
      location: {
        name: place.name,
        address: place.address,
        googlePlaceId: place.id,
      },
    });
    backToWrite(navigate, location);
  };

  const isEmptyQuery = query.length === 0;
  const isLoading =
    (canSearch && search.isFetching) ||
    (isEmptyQuery && (isLocating || nearby.isFetching));
  const places = isEmptyQuery
    ? (nearby.data ?? [])
    : canSearch
      ? (search.data ?? [])
      : [];

  return (
    <>
      <Header title="장소" />
      <main className={styles.content}>
        <form
          role="search"
          className={styles.searchBar}
          onSubmit={(event) => {
            event.preventDefault();
            (document.activeElement as HTMLElement | null)?.blur();
          }}
        >
          <IconSearch className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            type="search"
            enterKeyHint="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="검색어 입력"
            aria-label="장소 검색"
          />
          {query.length > 0 && (
            <button
              type="button"
              className={styles.clear}
              aria-label="검색어 지우기"
              onClick={() => setQuery("")}
            >
              <IconX />
            </button>
          )}
        </form>

        {isLoading ? (
          <div className={styles.loading}>
            <Spinner size="sm" tone="brand" />
          </div>
        ) : (
          <>
            {isEmptyQuery && places.length > 0 && (
              <h2 className={styles.sectionHeader}>내 주변</h2>
            )}
            <ul>
              {places.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    className={styles.place}
                    onClick={() => select(place)}
                  >
                    <span className={styles.placeName}>{place.name}</span>
                    <span className={styles.address}>{place.address}</span>
                  </button>
                </li>
              ))}
            </ul>
            {!isEmptyQuery &&
              canSearch &&
              search.isSuccess &&
              places.length === 0 && (
                <p className={styles.empty}>검색 결과가 없습니다.</p>
              )}
          </>
        )}
      </main>
    </>
  );
}
