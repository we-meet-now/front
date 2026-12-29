import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { type MapSearchResult, type MapSearchScope, searchMapLocations } from '@/api/map/search';
import { useUnreadHomeNotificationCount } from '@/api/query/home/notifications';
import BellIcon from '@/assets/icons/bell.svg?react';
import LocateIcon from '@/assets/icons/locate.svg?react';
import { MapSearchSheet, type MapSearchStatus } from '@/ui/map-search-sheet/map-search-sheet';
import { PlaceInfoCard } from '@/ui/place-info-card/place-info-card';
import { Toast } from '@/ui/toast/toast';
import { cx } from '@/ui/utils';
import {
  type Kakao,
  type KakaoLatLng,
  type KakaoMap,
  type KakaoMarker,
  loadKakao,
} from '@/utils/kakao';

import { type MarkerImages, createMarkerImages } from './marker-image';

import * as styles from './page.css';

// 현재 위치를 받지 못했을 때(권한 거부·미지원·시간 초과) 보여줄 위치: 강남역
const DEFAULT_CENTER = { lat: 37.4979, lng: 127.0276 };
// 지도 중심만 옮기면 되므로 고정밀 GPS는 켜지 않는다 (더 빠르고 배터리 절약)
const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 8000,
  maximumAge: 5 * 60 * 1000,
};
// '내 위치로 이동'을 누르면 지금 위치를 새로 받는다 (5분 전 위치를 쓰지 않도록)
const LOCATE_BUTTON_OPTIONS: PositionOptions = { ...GEOLOCATION_OPTIONS, maximumAge: 0 };
// 카카오 지도 level은 작을수록 확대된다
const DEFAULT_LEVEL = 4;
// 검색 결과로 이동했을 때의 확대 수준 (건물·역 단위가 보이는 정도)
const SEARCH_RESULT_LEVEL = 3;

/** 브라우저 위치 API를 Promise로 감싼다. 미지원 브라우저는 null로 거부한다 */
const getCurrentCoords = (options: PositionOptions) =>
  new Promise<GeolocationCoordinates>((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), reject, options);
  });

/** '내 위치로 이동' 실패 안내 */
const getLocateErrorToast = (error: unknown) => {
  if (error === null) {
    return { title: '이 브라우저에서는 위치를 확인할 수 없어요' };
  }
  if (error instanceof GeolocationPositionError && error.code === error.PERMISSION_DENIED) {
    return {
      title: '위치 권한이 꺼져 있어요',
      description: '브라우저 설정에서 위치 권한을 허용해 주세요',
    };
  }
  return { title: '현재 위치를 가져오지 못했어요', description: '잠시 후 다시 시도해 주세요' };
};

/** 내 위치 마커를 처음이면 만들고, 이미 있으면 옮긴다 (검색 결과 마커와 따로 관리한다) */
const placeMyLocationMarker = (
  kakao: Kakao,
  map: KakaoMap,
  markerRef: { current: KakaoMarker | null },
  position: KakaoLatLng,
) => {
  if (markerRef.current) markerRef.current.setPosition(position);
  else markerRef.current = new kakao.maps.Marker({ position, map });
};

export const HomePage = () => {
  const navigate = useNavigate();
  const { data: unreadCount = 0 } = useUnreadHomeNotificationCount();
  const mapRef = useRef<HTMLDivElement>(null);
  const kakaoRef = useRef<Kakao | null>(null);
  const mapInstanceRef = useRef<KakaoMap | null>(null);
  // 검색 결과마다 하나씩
  const markersRef = useRef<KakaoMarker[]>([]);
  // 내 위치 마커. 위치를 받았을 때만 보이며 검색해도 지우지 않는다
  const myLocationMarkerRef = useRef<KakaoMarker | null>(null);
  // 검색 결과 id → 마커. 선택된 가게의 마커만 강조하는 데 쓴다
  const markerByIdRef = useRef(new Map<string, KakaoMarker>());
  const markerImagesRef = useRef<MarkerImages | null>(null);
  // 빠르게 여러 번 검색했을 때 느린 응답이 최신 결과를 덮어쓰지 않도록
  const reqId = useRef(0);
  // 현재 위치를 받기 전에 사용자가 지도를 직접 옮기거나 검색했으면 지도를 다시 옮기지 않는다
  const hasUserMovedRef = useRef(false);

  const [keyword, setKeyword] = useState('');
  const [searchStatus, setSearchStatus] = useState<MapSearchStatus | 'idle'>('idle');
  const [results, setResults] = useState<MapSearchResult[]>([]);
  const [scope, setScope] = useState<MapSearchScope>('nearby');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<MapSearchResult | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [toast, setToast] = useState<{ title: string; description?: string } | null>(null);

  useEffect(() => {
    // SDK 로드 중에 페이지를 떠나면 지도를 만들지 않는다
    let cancelled = false;
    // Map 객체 자체는 바뀌지 않으므로 cleanup에서 쓸 참조를 미리 잡아둔다
    const markerById = markerByIdRef.current;

    loadKakao()
      .then((kakao) => {
        if (cancelled || !mapRef.current) return;

        const center = new kakao.maps.LatLng(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng);
        const map = new kakao.maps.Map(mapRef.current, { center, level: DEFAULT_LEVEL });
        // 세로로 가운데(RIGHT)에 두면 키가 작은 화면(iPhone SE 등)에서 알림 버튼과 겹치므로 우하단에 둔다
        map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.BOTTOMRIGHT);
        // 지도 빈 곳을 누르면 가게 정보 카드를 닫는다
        kakao.maps.event.addListener(map, 'click', () => setSelectedPlace(null));
        kakao.maps.event.addListener(map, 'dragstart', () => {
          hasUserMovedRef.current = true;
        });

        kakaoRef.current = kakao;
        mapInstanceRef.current = map;
        markerImagesRef.current = createMarkerImages(kakao);

        // 기본 위치로 먼저 띄우고, 현재 위치를 받으면 그곳으로 옮긴다. 실패하면 기본 위치를 그대로 둔다.
        // 좌표는 지도 표시에만 쓰고 저장·전송하지 않는다
        getCurrentCoords(GEOLOCATION_OPTIONS)
          .then((coords) => {
            if (cancelled) return;
            const current = new kakao.maps.LatLng(coords.latitude, coords.longitude);
            placeMyLocationMarker(kakao, map, myLocationMarkerRef, current);
            if (!hasUserMovedRef.current) map.setCenter(current);
          })
          .catch((error) =>
            console.warn('현재 위치를 가져오지 못해 기본 위치로 표시합니다:', error?.message),
          );
      })
      .catch((e) => console.warn('카카오 지도 초기화 실패:', e));

    return () => {
      cancelled = true;
      reqId.current += 1;
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
      markerById.clear();
      myLocationMarkerRef.current?.setMap(null);
      myLocationMarkerRef.current = null;
      mapInstanceRef.current = null;
    };
  }, []);

  // 선택된 가게의 마커만 크고 진한 색으로 바꾸고 다른 마커보다 위에 그린다
  const selectedId = selectedPlace?.id ?? null;
  useEffect(() => {
    const images = markerImagesRef.current;
    if (!images) return;

    markerByIdRef.current.forEach((marker, id) => {
      const isSelected = id === selectedId;
      marker.setImage(isSelected ? images.selected : images.normal);
      marker.setZIndex(isSelected ? 1 : 0);
    });
  }, [selectedId, results]);

  const drawMarkers = (places: MapSearchResult[]) => {
    const kakao = kakaoRef.current;
    const map = mapInstanceRef.current;

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];
    markerByIdRef.current.clear();
    if (!kakao || !map) return;

    markersRef.current = places.map((place) => {
      const position = new kakao.maps.LatLng(place.lat, place.lng);
      const marker = new kakao.maps.Marker({
        position,
        map,
        image: markerImagesRef.current?.normal,
      });
      kakao.maps.event.addListener(marker, 'click', () => {
        setSelectedPlace(place);
        // 확대 수준은 그대로 두고 누른 마커를 화면 중앙으로 부드럽게 옮긴다
        map.panTo(position);
      });
      markerByIdRef.current.set(place.id, marker);
      return marker;
    });
  };

  const handleSearch = async () => {
    const query = keyword.trim();
    if (!query) return;

    const myReq = ++reqId.current;
    hasUserMovedRef.current = true;
    setSearchStatus('searching');
    setIsSheetOpen(true);
    setSelectedPlace(null);

    try {
      // 검색하는 순간 보고 있는 지도 화면을 검색 범위로 쓴다
      const bounds = mapInstanceRef.current?.getBounds();
      const response = await searchMapLocations(query, bounds);
      if (myReq !== reqId.current) return;

      setResults(response.results);
      setScope(response.scope);
      setSearchStatus('done');
      drawMarkers(response.results);
    } catch {
      if (myReq !== reqId.current) return;

      setResults([]);
      setSearchStatus('error');
      drawMarkers([]);
    }
  };

  const handleLocateMe = async () => {
    if (isLocating) return;
    setIsLocating(true);
    try {
      const coords = await getCurrentCoords(LOCATE_BUTTON_OPTIONS);
      const kakao = kakaoRef.current;
      const map = mapInstanceRef.current;
      // 위치를 찾는 사이 페이지를 떠났으면 지도가 없다
      if (!kakao || !map) return;

      hasUserMovedRef.current = true;
      const current = new kakao.maps.LatLng(coords.latitude, coords.longitude);
      placeMyLocationMarker(kakao, map, myLocationMarkerRef, current);
      map.setLevel(DEFAULT_LEVEL);
      map.panTo(current);
    } catch (error) {
      setToast(getLocateErrorToast(error));
    } finally {
      setIsLocating(false);
    }
  };

  const handleClear = () => {
    reqId.current += 1;
    setKeyword('');
    setResults([]);
    setSearchStatus('idle');
    setIsSheetOpen(false);
    setSelectedPlace(null);
    drawMarkers([]);
  };

  const handleShowAll = () => {
    setIsSheetOpen(false);

    const kakao = kakaoRef.current;
    const map = mapInstanceRef.current;
    if (!kakao || !map || results.length === 0) return;

    const bounds = new kakao.maps.LatLngBounds();
    results.forEach((place) => bounds.extend(new kakao.maps.LatLng(place.lat, place.lng)));
    map.setBounds(bounds);
  };

  const handleSelectLocation = (place: MapSearchResult) => {
    setSelectedPlace(place);

    const kakao = kakaoRef.current;
    const map = mapInstanceRef.current;
    if (!kakao || !map) {
      console.warn('지도를 사용할 수 없어 검색 위치로 이동하지 못했습니다.');
      return;
    }

    map.setLevel(SEARCH_RESULT_LEVEL);
    map.panTo(new kakao.maps.LatLng(place.lat, place.lng));
  };

  return (
    <div className={styles.container}>
      {/* ── 검색바 ── */}
      <div className={styles.searchBar}>
        <span aria-hidden>🔍</span>
        <input
          className={styles.searchInput}
          placeholder="카페, 삼겹살, 강남역, 테헤란로 152"
          value={keyword}
          enterKeyHint="search"
          onChange={(e) => setKeyword(e.target.value)}
          // 결과 시트를 닫아둔 상태에서 검색바를 누르면 이전 결과를 다시 보여준다
          onFocus={() => searchStatus !== 'idle' && setIsSheetOpen(true)}
          onKeyDown={(e) => {
            // 한글 조합 중 Enter는 무시 (조합 확정과 제출이 겹치는 문제)
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.currentTarget.blur();
              handleSearch();
            }
          }}
        />
        {keyword && (
          <button className={styles.clearButton} onClick={handleClear} aria-label="검색어 지우기">
            ✕
          </button>
        )}
      </div>

      {/* ── 알람 버튼 (플로팅) ── */}
      <button
        className={styles.alarmButton}
        onClick={() => navigate('/notification')}
        aria-label={`알림${unreadCount ? `, 읽지 않은 알림 ${unreadCount}건` : ''}`}
      >
        <BellIcon className={styles.bellIcon} />
        {unreadCount > 0 && <span className={styles.alarmBadge}>{unreadCount}</span>}
      </button>

      {/* ── 내 위치로 이동 (플로팅) ── */}
      <button
        type="button"
        className={styles.locateButton}
        onClick={handleLocateMe}
        disabled={isLocating}
        aria-label={isLocating ? '현재 위치를 찾는 중' : '내 위치로 이동'}
      >
        <LocateIcon className={cx(styles.locateIcon, isLocating && styles.locateIconActive)} />
      </button>

      {/* ── 카카오 지도 ── */}
      <div ref={mapRef} className={styles.mapArea} />

      {/* 가게 정보 카드가 열려 있으면 결과 시트는 잠시 숨긴다 (카드를 닫으면 다시 보인다) */}
      {selectedPlace ? (
        <PlaceInfoCard place={selectedPlace} onClose={() => setSelectedPlace(null)} />
      ) : (
        isSheetOpen &&
        searchStatus !== 'idle' && (
          <MapSearchSheet
            status={searchStatus}
            results={results}
            scope={scope}
            onSelect={handleSelectLocation}
            onShowAll={handleShowAll}
            onClose={() => setIsSheetOpen(false)}
          />
        )
      )}

      {toast && (
        <Toast title={toast.title} description={toast.description} onClose={() => setToast(null)} />
      )}
    </div>
  );
};
