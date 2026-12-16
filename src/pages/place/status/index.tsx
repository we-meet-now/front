import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  MIN_DEPARTURES,
  type MiddlePointRequest,
  type MiddlePointResponse,
  describeMiddlePointError,
} from '@/api/create-meeting/middle-point';
import {
  createMiddleStart,
  deleteMiddleStart,
  ensureMiddleIdentity,
  getMiddleCraft,
  updateMiddleStart,
} from '@/api/middle-craft';
import { useMiddlePoint } from '@/api/query/create-meeting';
import { useMiddleCraftEvents } from '@/hooks/useMiddleCraftEvents';
import { AddressSearchModal } from '@/ui/address-search-modal/address-search-modal';
import { AppBar } from '@/ui/appbar/app-bar';
import { PageLayout } from '@/ui/layout/page-layout';
import { Popup } from '@/ui/popup/popup';
import { Toast } from '@/ui/toast/toast';
import type { KakaoPlace } from '@/utils/kakao';
import {
  type Kakao,
  type KakaoInfoWindow,
  type KakaoMap,
  type KakaoMarker,
  loadKakao,
} from '@/utils/kakao';

import {
  loadCraftId,
  loadGuestProfile,
  saveGuestNickname,
  saveGuestProfile,
  saveMidpoint,
  saveStartInfos,
} from '../guest-session';
import { formatStationName, toBoxPosition } from '../midpoint-calc';

import * as styles from '../page.css';

const AVATAR_COLORS = ['#38BDF8', '#5AC8B0', '#6C9BF7', '#C08BEF', '#F080A8'];

/** 출발지를 아직 입력하지 않은 참여자는 중간위치 계산에서 제외한다. */
const NO_LOCATION = '위치 미입력';

/** 중간위치 화면은 목적지 종류를 아직 고르기 전이라 기본값인 지하철역으로 찾는다. */
const MEETING_TYPE = '지하철' as const;

/** 이전 화면에서 닉네임을 저장하지 못했을 때(직접 진입 등) 쓰는 이름 */
const FALLBACK_NICKNAME = '익명이';

type Member = {
  startId?: string;
  name: string;
  region: string;
  color: string;
  isMe?: boolean;
};

/**
 * 공유 화면에서 입력한 내 정보를 참여자 첫 줄로 만든다.
 * 모듈 최상단에서 읽으면 앱 시작 시점(입력 전) 값으로 굳어 버리므로 화면 진입 시 읽는다.
 */
const createMe = (): Member => {
  const { nickname, departure } = loadGuestProfile();
  return {
    name: nickname ?? FALLBACK_NICKNAME,
    region: departure ?? NO_LOCATION,
    color: AVATAR_COLORS[0],
    isMe: true,
  };
};

const EXTRA_MEMBERS: Member[] = [
  { name: '토끼', region: '서울시 마포구', color: AVATAR_COLORS[1] },
  { name: '민수', region: '경기도 수원시', color: AVATAR_COLORS[2] },
  { name: '지훈', region: '서울시 강남구', color: AVATAR_COLORS[3] },
  { name: '서연', region: '경기도 성남시', color: AVATAR_COLORS[4] },
];

type ExpandedMapProps = {
  data: MiddlePointResponse | undefined;
  members: Member[];
  midpointName: string;
  onClose: () => void;
};

const createMapMarkerImage = (kakao: Kakao, label: string, color: string, size: number) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48">
      <circle cx="24" cy="24" r="20" fill="${color}" stroke="white" stroke-width="4"/>
      <text x="24" y="30" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="white">${label}</text>
    </svg>
  `;
  return new kakao.maps.MarkerImage(
    `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    new kakao.maps.Size(size, size),
    { offset: new kakao.maps.Point(size / 2, size / 2) },
  );
};

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
      })[character] ?? character,
  );

const createInfoContent = (title: string, subtitle: string, detail?: string) => `
  <div style="padding:12px 14px;min-width:180px;font-family:Arial,sans-serif;">
    <strong style="display:block;color:#111827;font-size:14px;">${escapeHtml(title)}</strong>
    <span style="display:block;margin-top:5px;color:#4B5563;font-size:12px;">${escapeHtml(subtitle)}</span>
    ${
      detail
        ? `<span style="display:block;margin-top:4px;color:#6B7280;font-size:11px;">${escapeHtml(detail)}</span>`
        : ''
    }
  </div>
`;

/** 확대(바깥으로 벌어지는 모서리)·축소(안으로 모이는 모서리) 아이콘. 선이 잘리지 않도록 viewBox 안쪽에 여백을 둔다 */
const MapControlIcon = ({ expanded }: { expanded: boolean }) => (
  <svg className={styles.mapControlSvg} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {expanded ? (
      <path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5" className={styles.mapControlLine} />
    ) : (
      <path d="M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6" className={styles.mapControlLine} />
    )}
  </svg>
);

const ExpandedMap = ({ data, members, midpointName, onClose }: ExpandedMapProps) => {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<KakaoMap | null>(null);
  const kakaoRef = useRef<Kakao | null>(null);
  const infoWindowRef = useRef<KakaoInfoWindow | null>(null);
  const markersRef = useRef<KakaoMarker[]>([]);
  const searchMarkersRef = useRef<KakaoMarker[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState<KakaoPlace[]>([]);
  const [searchMessage, setSearchMessage] = useState('');
  const [mapError, setMapError] = useState(false);

  const showInfoWindow = (content: string, marker?: KakaoMarker) => {
    const kakao = kakaoRef.current;
    const map = mapRef.current;
    if (!kakao || !map) return;
    if (!infoWindowRef.current) {
      infoWindowRef.current = new kakao.maps.InfoWindow({ content, removable: true });
    } else {
      infoWindowRef.current.setContent(content);
    }
    infoWindowRef.current.open(map, marker);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const keyword = searchKeyword.trim();
    const kakao = kakaoRef.current;
    const map = mapRef.current;
    if (!keyword || !kakao || !map) return;

    setSearchMessage('');
    new kakao.maps.services.Places().keywordSearch(keyword, (places, status) => {
      searchMarkersRef.current.forEach((marker) => marker.setMap(null));
      searchMarkersRef.current = [];
      if (status !== kakao.maps.services.Status.OK || places.length === 0) {
        setSearchResults([]);
        setSearchMessage('검색 결과가 없어요.');
        return;
      }

      setSearchResults(places.slice(0, 5));
      const bounds = new kakao.maps.LatLngBounds();
      searchMarkersRef.current = places.slice(0, 5).map((place) => {
        const position = new kakao.maps.LatLng(Number(place.y), Number(place.x));
        bounds.extend(position);
        const marker = new kakao.maps.Marker({ map, position });
        kakao.maps.event.addListener(marker, 'click', () => {
          map.panTo(position);
          showInfoWindow(
            createInfoContent(
              place.place_name,
              place.category_name || '검색 장소',
              place.road_address_name || place.address_name,
            ),
            marker,
          );
        });
        return marker;
      });
      if (!bounds.isEmpty()) map.setBounds(bounds);
    });
  };

  useEffect(() => {
    if (!data || !mapElementRef.current) return;

    let active = true;
    setMapError(false);
    loadKakao()
      .then((kakao) => {
        if (!active || !mapElementRef.current) return;

        const map = new kakao.maps.Map(mapElementRef.current, {
          center: new kakao.maps.LatLng(data.middle_lat, data.middle_lng),
          level: 8,
        });
        map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);
        const bounds = new kakao.maps.LatLngBounds();
        const infoWindow = new kakao.maps.InfoWindow({ content: '', removable: true });
        const memberByName = new Map(members.map((member) => [member.name, member]));
        const markers = data.user_coords.map((coord, index) => {
          const position = new kakao.maps.LatLng(coord.lat, coord.lng);
          bounds.extend(position);
          const marker = new kakao.maps.Marker({
            map,
            position,
            image: createMapMarkerImage(
              kakao,
              coord.user_nickname.charAt(0) || '?',
              AVATAR_COLORS[index % AVATAR_COLORS.length],
              42,
            ),
          });
          const member = memberByName.get(coord.user_nickname);
          kakao.maps.event.addListener(marker, 'click', () => {
            map.panTo(position);
            infoWindow.setContent(
              createInfoContent(
                coord.user_nickname,
                member?.region ?? '출발 위치',
                coord.travel_time_label ? `중간위치까지 ${coord.travel_time_label}` : undefined,
              ),
            );
            infoWindow.open(map, marker);
          });
          return marker;
        });
        const midpointPosition = new kakao.maps.LatLng(data.middle_lat, data.middle_lng);
        bounds.extend(midpointPosition);
        const midpointMarker = new kakao.maps.Marker({
          map,
          position: midpointPosition,
          image: createMapMarkerImage(kakao, '★', '#2563EB', 52),
        });
        kakao.maps.event.addListener(midpointMarker, 'click', () => {
          infoWindow.setContent(
            createInfoContent(
              '추천 중간위치',
              midpointName,
              '모든 출발지의 이동 시간을 고려한 위치',
            ),
          );
          infoWindow.open(map, midpointMarker);
        });
        markers.push(midpointMarker);

        if (!bounds.isEmpty()) {
          map.setBounds(bounds);
          map.setLevel(8);
        }
        kakaoRef.current = kakao;
        mapRef.current = map;
        infoWindowRef.current = infoWindow;
        markersRef.current = markers;
      })
      .catch(() => {
        if (active) setMapError(true);
      });

    return () => {
      active = false;
      markersRef.current.forEach((marker) => marker.setMap(null));
      searchMarkersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
      searchMarkersRef.current = [];
      infoWindowRef.current?.close();
      infoWindowRef.current = null;
      kakaoRef.current = null;
      mapRef.current = null;
    };
  }, [data, members, midpointName]);

  return (
    <div className={styles.expandedMapOverlay}>
      <div className={styles.expandedMapHeader}>
        <div>
          <div className={styles.expandedMapTitle}>출발지와 중간위치</div>
          <div className={styles.expandedMapSubtitle}>
            {midpointName ? `추천 중간위치 · ${midpointName}` : '참여자 위치를 확인해 보세요'}
          </div>
        </div>
        <div className={styles.expandedMapLegend}>
          <span className={styles.expandedMapLegendDot} />
          중간위치
        </div>
      </div>
      <div className={styles.expandedMapCanvas}>
        <div ref={mapElementRef} className={styles.expandedMapHost} />
        <form className={styles.mapSearchBox} onSubmit={handleSearch}>
          <input
            className={styles.mapSearchInput}
            value={searchKeyword}
            onChange={(event) => setSearchKeyword(event.target.value)}
            placeholder="장소나 지역 검색"
            aria-label="지도 장소 검색"
          />
          <button className={styles.mapSearchSubmit} type="submit" aria-label="검색">
            검색
          </button>
        </form>
        {searchResults.length > 0 && (
          <div className={styles.mapSearchResults}>
            {searchResults.map((place) => (
              <button
                type="button"
                className={styles.mapSearchResultButton}
                key={place.id}
                onClick={() => {
                  const kakao = kakaoRef.current;
                  const map = mapRef.current;
                  if (!kakao || !map) return;
                  const position = new kakao.maps.LatLng(Number(place.y), Number(place.x));
                  map.panTo(position);
                  const marker = searchMarkersRef.current[searchResults.indexOf(place)];
                  showInfoWindow(
                    createInfoContent(
                      place.place_name,
                      place.category_name || '검색 장소',
                      place.road_address_name || place.address_name,
                    ),
                    marker,
                  );
                }}
              >
                <strong className={styles.mapSearchResultTitle}>{place.place_name}</strong>
                <span className={styles.mapSearchResultAddress}>
                  {place.road_address_name || place.address_name}
                </span>
              </button>
            ))}
          </div>
        )}
        {searchMessage && <div className={styles.mapSearchMessage}>{searchMessage}</div>}
        {!data && <span className={styles.mapEmptyText}>출발지가 모이면 지도를 보여드려요</span>}
        {mapError && (
          <span className={styles.mapEmptyText}>
            지도를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
          </span>
        )}
      </div>
      {data && (
        <div className={styles.expandedMapMemberList}>
          {data.user_coords.map((coord, index) => (
            <span key={coord.user_seq} className={styles.expandedMapMember}>
              <span
                className={styles.expandedMapMemberNumber}
                style={{ backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
              >
                {coord.user_nickname.charAt(0) || '?'}
              </span>
              {coord.user_nickname}
            </span>
          ))}
        </div>
      )}
      <button
        type="button"
        className={styles.mapCollapseButton}
        onClick={onClose}
        aria-label="입력 현황으로 돌아가기"
      >
        <MapControlIcon expanded={false} />
      </button>
    </div>
  );
};

const buildRequest = (members: Member[]): MiddlePointRequest | null => {
  const located = members.filter((member) => member.region.trim() && member.region !== NO_LOCATION);
  if (located.length < MIN_DEPARTURES) return null;

  return {
    meeting_type: MEETING_TYPE,
    // 배열 순서가 응답의 travel_times·user_coords 인덱스와 그대로 대응된다
    user_start_infos: located.map((member, index) => ({
      user_seq: String(index + 1),
      user_nickname: member.name,
      user_start_addr: member.region.trim(),
    })),
  };
};

export const GuestStatusPage = () => {
  const navigate = useNavigate();
  const search = new URLSearchParams(window.location.search);
  const craftId = search.get('craftId') ?? loadCraftId();
  const [members, setMembers] = useState<Member[]>(() => [createMe()]);
  const [extraIdx, setExtraIdx] = useState(0);
  const [isLoadingCraft, setLoadingCraft] = useState(!!craftId);
  const [isDepartureOpen, setDepartureOpen] = useState(false);
  const [isNicknameOpen, setNicknameOpen] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');
  const [isUpdatingNickname, setUpdatingNickname] = useState(false);
  const [isMapExpanded, setMapExpanded] = useState(false);
  const [showLocationError, setShowLocationError] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);
  const [isRemovingMember, setIsRemovingMember] = useState(false);
  const presenceCreatedRef = useRef(false);

  const applyCraftData = useCallback(
    (starts: Awaited<ReturnType<typeof getMiddleCraft>>['data']['starts'], creator: boolean) => {
      const localNickname = loadGuestProfile().nickname;
      const mapped = starts.map((start, index) => ({
        startId: start.startId,
        name: start.userNickname,
        region: start.userRoadAddress || NO_LOCATION,
        color: AVATAR_COLORS[index % AVATAR_COLORS.length],
        isMe:
          start.mine || (!start.mine && !!localNickname && start.userNickname === localNickname),
      }));
      setIsCreator(creator);
      setMembers(
        mapped.some((member) => member.isMe) || presenceCreatedRef.current
          ? mapped
          : [createMe(), ...mapped],
      );
    },
    [],
  );

  const refreshCraft = useCallback(async () => {
    if (!craftId) return;
    await ensureMiddleIdentity();
    const response = await getMiddleCraft(craftId);
    const starts = response.data.starts;
    const localNickname = loadGuestProfile().nickname;
    const alreadyRegistered =
      starts.some((start) => start.mine) ||
      (!!localNickname && starts.some((start) => start.userNickname === localNickname));

    if (alreadyRegistered) presenceCreatedRef.current = true;

    if (localNickname && !alreadyRegistered && !presenceCreatedRef.current) {
      presenceCreatedRef.current = true;
      await createMiddleStart(craftId, {
        userNickname: localNickname,
        userRoadAddress: NO_LOCATION,
      });
      const updatedResponse = await getMiddleCraft(craftId);
      applyCraftData(updatedResponse.data.starts, updatedResponse.data.craft.isCreator);
      return;
    }

    applyCraftData(starts, response.data.craft.isCreator);
  }, [applyCraftData, craftId]);

  const handleCraftChanged = useCallback(() => {
    void refreshCraft();
  }, [refreshCraft]);

  useMiddleCraftEvents(craftId, handleCraftChanged);

  useEffect(() => {
    if (!craftId) return;
    let active = true;
    const load = async () => {
      try {
        await refreshCraft();
      } catch {
        if (active) setRequestError('참여자 정보를 불러오지 못했어요.');
      } finally {
        if (active) setLoadingCraft(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [craftId, refreshCraft]);

  // 닉네임이 겹치면 목록 key와 소요시간 매칭이 꼬이므로 내 닉네임과 같은 시뮬레이션 인원은 뺀다
  const extraMembers = useMemo(
    () => EXTRA_MEMBERS.filter((extra) => extra.name !== members[0].name),
    [members],
  );

  const request = useMemo(() => buildRequest(members), [members]);
  const { data, error, isPending, isError } = useMiddlePoint(request);

  const midpointName = data ? formatStationName(data.recommended_station.name) : '';

  // 출발지 미입력자는 요청에서 빠져 인덱스가 밀리므로 닉네임으로 소요시간을 맞춘다
  const travelLabelByName = useMemo(
    () =>
      new Map(
        data?.user_coords.map((coord, index) => [
          coord.user_nickname,
          {
            label: coord.travel_time_label?.replace(/^~\s*/, '').replace(/\s*\(예상\)\s*$/, ''),
            isEstimated: data.recommended_station.estimated_mask?.[index] ?? false,
          },
        ]),
      ),
    [data],
  );
  const isCalculating = !!request && isPending;

  // 다음 단계(장소 추천)도 같은 참여자 목록으로 API를 호출한다
  useEffect(() => {
    if (request) saveStartInfos(request.user_start_infos);
  }, [request]);

  const handleAddSimulation = () => {
    if (extraIdx >= extraMembers.length) return;
    setMembers((prev) => [...prev, extraMembers[extraIdx]]);
    setExtraIdx((i) => i + 1);
  };

  const myStart = members.find((member) => member.isMe && member.startId);
  const handleNicknameSave = async () => {
    const nextNickname = nicknameDraft.trim();
    if (!nextNickname || isUpdatingNickname) return;

    setUpdatingNickname(true);
    try {
      let savedNickname = nextNickname;
      if (myStart?.startId && craftId) {
        await ensureMiddleIdentity();
        const response = await updateMiddleStart(craftId, myStart.startId, {
          userNickname: nextNickname,
          userRoadAddress: myStart.region,
        });
        savedNickname = response.data.userNickname;
      }
      saveGuestNickname(savedNickname);
      setMembers((previous) =>
        previous.map((member) => (member.isMe ? { ...member, name: savedNickname } : member)),
      );
      setNicknameOpen(false);
    } catch {
      setRequestError('닉네임을 수정하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setUpdatingNickname(false);
    }
  };

  const handleDepartureSelect = async (result: { address: string }) => {
    const nickname = loadGuestProfile().nickname ?? FALLBACK_NICKNAME;
    try {
      if (myStart?.startId) {
        await updateMiddleStart(craftId, myStart.startId, {
          userNickname: nickname,
          userRoadAddress: result.address,
        });
      } else {
        await createMiddleStart(craftId, {
          userNickname: nickname,
          userRoadAddress: result.address,
        });
      }
      saveGuestProfile({ nickname, departure: result.address });
      setDepartureOpen(false);
      await refreshCraft();
    } catch {
      setRequestError('출발장소를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleRemoveMember = async () => {
    if (!craftId || !memberToRemove?.startId || !isCreator || isRemovingMember) return;

    setIsRemovingMember(true);
    try {
      await ensureMiddleIdentity();
      await deleteMiddleStart(craftId, memberToRemove.startId);
      setMemberToRemove(null);
      await refreshCraft();
    } catch {
      setRequestError('참여자를 퇴장시키지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsRemovingMember(false);
    }
  };

  const handleGetRecommendation = () => {
    if (!midpointName) return;
    saveMidpoint(midpointName);
    navigate('/place/result?from=share');
  };

  const handleCopyShareLink = () => {
    const shareUrl = `${window.location.origin}/place/share/${craftId}`;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => setRequestError('공유 링크가 복사되었어요.'))
      .catch(() => setRequestError('공유 링크 복사에 실패했어요.'));
  };

  const renderMapContent = () => {
    if (!request) {
      return (
        <span className={styles.mapEmptyText}>
          출발지가 {MIN_DEPARTURES}개 이상 모이면 중간위치를 보여드려요
        </span>
      );
    }

    if (isCalculating) {
      return <span className={styles.mapEmptyText}>중간위치를 찾고 있어요</span>;
    }

    if (isError || !data) {
      const message = describeMiddlePointError(error);
      return <span className={styles.mapEmptyText}>{message.title}</span>;
    }

    return (
      <>
        {data.user_coords.map((coord) => (
          <div
            key={coord.user_seq}
            className={styles.mapMiniPin}
            style={toBoxPosition(coord, data.user_coords)}
          />
        ))}
        <div className={styles.mapPin}>
          <div className={styles.mapPinDot} />
          <span className={styles.mapPinLabel}>중간위치 · {midpointName}</span>
        </div>
      </>
    );
  };

  return (
    <PageLayout
      header={
        <AppBar
          title="모임장소 정하기"
          showBackButton
          onBackClick={() => navigate(craftId ? `/place/share/${craftId}` : '/place/share')}
        />
      }
      footer={
        <div className={styles.footer}>
          <button
            className={styles.primaryButton}
            onClick={handleGetRecommendation}
            disabled={!midpointName}
          >
            {isCalculating ? '중간위치를 찾고 있어요' : '모임장소 추천받기'}
          </button>
        </div>
      }
    >
      <div className={styles.body}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginTop: 20,
          }}
        >
          <h2 style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.6px', margin: 0 }}>
            <span style={{ color: '#3B82F6' }}>
              {members.filter((member) => member.region !== NO_LOCATION).length}명
            </span>
            이 출발지를 입력했어요
          </h2>
          <span className={styles.countText}>
            {members.filter((member) => member.region !== NO_LOCATION).length}/10
          </span>
        </div>
        <p className={styles.helperText} style={{ marginBottom: 16, marginTop: 6 }}>
          출발지가 입력될 때마다 실시간으로 업데이트돼요
        </p>

        <div className={styles.mockMap}>
          {renderMapContent()}
          <button
            type="button"
            className={styles.mapExpandButton}
            onClick={() => setMapExpanded(true)}
            aria-label="카카오맵으로 위치 확대"
          >
            <MapControlIcon expanded />
          </button>
        </div>
        {isMapExpanded && (
          <ExpandedMap
            data={data}
            members={members}
            midpointName={midpointName}
            onClose={() => setMapExpanded(false)}
          />
        )}

        <div className={styles.sectionTitle}>입력한 사람</div>
        {isLoadingCraft && <p className={styles.helperText}>참여자 정보를 불러오고 있어요</p>}
        {members.map((m) => (
          <div key={m.name} className={styles.memberRow}>
            <div className={styles.avatar} style={{ backgroundColor: m.color }}>
              {m.name[0]}
            </div>
            <div className={styles.memberInfo}>
              <div className={styles.memberName}>
                {m.name}
                {m.isMe && ' (나)'}
                {m.isMe && (
                  <button
                    type="button"
                    className={styles.nicknameEditButton}
                    onClick={() => {
                      setNicknameDraft(m.name);
                      setNicknameOpen(true);
                    }}
                    aria-label="닉네임 수정"
                  >
                    ✎
                  </button>
                )}
              </div>
              <div className={styles.memberSub}>
                {m.region === NO_LOCATION
                  ? '출발장소 미입력'
                  : `${m.region}${
                      travelLabelByName.get(m.name)?.label
                        ? ` · ${travelLabelByName.get(m.name)?.isEstimated ? '약 ' : ''}${travelLabelByName.get(m.name)?.label}`
                        : ''
                    }`}
              </div>
            </div>
            {m.isMe && m.region === NO_LOCATION ? (
              <button className={styles.memberActionButton} onClick={() => setDepartureOpen(true)}>
                출발장소 입력
              </button>
            ) : m.isMe ? (
              <button
                className={styles.memberActionButton}
                style={{ height: 26, padding: '0 10px' }}
                onClick={() => setDepartureOpen(true)}
              >
                수정
              </button>
            ) : isCreator && m.startId ? (
              <button
                type="button"
                className={styles.memberRemoveButton}
                onClick={() => setMemberToRemove(m)}
              >
                퇴장
              </button>
            ) : null}
          </div>
        ))}

        {!craftId && extraIdx < extraMembers.length && (
          <button
            className={styles.outlineButton}
            style={{ marginTop: 14 }}
            onClick={handleAddSimulation}
          >
            ＋ 참여자 입력 시뮬레이션
          </button>
        )}
        <button className={styles.textButton} onClick={handleCopyShareLink}>
          공유링크 복사
        </button>
      </div>
      {isDepartureOpen && (
        <AddressSearchModal
          onSelect={handleDepartureSelect}
          onClose={() => setDepartureOpen(false)}
          onLocationError={() => setShowLocationError(true)}
        />
      )}
      {showLocationError && (
        <Toast
          title="현재 위치를 불러올 수 없어요"
          description="출발지를 직접 검색해 주세요"
          onClose={() => setShowLocationError(false)}
        />
      )}
      {isNicknameOpen && (
        <Popup
          title="닉네임 수정"
          subtitle="현황 화면에서 다른 사람에게 보여질 이름이에요"
          onClose={() => setNicknameOpen(false)}
          footer={
            <button
              className={styles.primaryButton}
              disabled={!nicknameDraft.trim() || isUpdatingNickname}
              onClick={() => void handleNicknameSave()}
            >
              {isUpdatingNickname ? '저장 중' : '저장하기'}
            </button>
          }
        >
          <label className={styles.label} htmlFor="nickname-edit-input">
            닉네임
          </label>
          <input
            id="nickname-edit-input"
            className={styles.nicknameInput}
            maxLength={8}
            value={nicknameDraft}
            onChange={(event) => setNicknameDraft(event.target.value)}
            placeholder="닉네임 입력"
            autoFocus
          />
        </Popup>
      )}
      {memberToRemove && (
        <Popup
          title="참여자 퇴장"
          subtitle={`${memberToRemove.name}님을 이 모임에서 퇴장시킬까요?`}
          onClose={() => {
            if (!isRemovingMember) setMemberToRemove(null);
          }}
          footer={
            <div className={styles.memberRemoveActions}>
              <button
                type="button"
                className={styles.memberRemoveCancelButton}
                disabled={isRemovingMember}
                onClick={() => setMemberToRemove(null)}
              >
                취소
              </button>
              <button
                type="button"
                className={styles.memberRemoveConfirmButton}
                disabled={isRemovingMember}
                onClick={() => void handleRemoveMember()}
              >
                {isRemovingMember ? '퇴장 처리 중' : '퇴장시키기'}
              </button>
            </div>
          }
        >
          <p className={styles.helperText}>
            퇴장 후에도 해당 참여자는 공유 링크로 다시 참여할 수 있어요.
          </p>
        </Popup>
      )}
      {requestError && <Toast title={requestError} onClose={() => setRequestError(null)} />}
    </PageLayout>
  );
};
