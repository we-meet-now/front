import { useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { AppBar } from '@/ui/appbar/app-bar';
import { PageLayout } from '@/ui/layout/page-layout';

import { loadGuestProfile, loadMidpoint, loadSelectedPlaces } from '../guest-session';
import { SHARED_PLACES_PARAM, type SharedPlaces, parseSharedPlaces } from '../shared-places-link';

import * as styles from '../page.css';

const PIN_POSITIONS = [
  { left: '34%', top: '38%' },
  { left: '66%', top: '34%' },
  { left: '50%', top: '68%' },
];

export const GuestSharedResultPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const encoded = searchParams.get(SHARED_PLACES_PARAM);

  // 공유 링크로 들어오면 링크에 담긴 장소를, 링크 없이 들어오면 내가 고른 장소를 보여준다
  const shared = useMemo<SharedPlaces | null>(() => {
    if (encoded !== null) return parseSharedPlaces(encoded);
    return {
      nickname: loadGuestProfile().nickname ?? '익명이',
      midpoint: loadMidpoint(),
      places: loadSelectedPlaces(),
    };
  }, [encoded]);

  // 공유 완료 화면의 미리보기로 들어온 경우에만 돌아갈 곳이 있다 (링크를 받은 사람은 첫 화면)
  const isPreview = (location.state as { preview?: boolean } | null)?.preview === true;
  const header = (
    <AppBar title="모임장소 정하기" showBackButton={isPreview} onBackClick={() => navigate(-1)} />
  );

  if (!shared || shared.places.length === 0) {
    return (
      <PageLayout header={header}>
        <div className={styles.body}>
          <div className={styles.loadingBox}>
            <div className={styles.errorIcon}>!</div>
            <p className={styles.loadingText}>장소 정보를 불러올 수 없어요</p>
            <p className={styles.loadingSubText}>링크가 올바른지 보낸 사람에게 확인해 주세요</p>
          </div>
        </div>
      </PageLayout>
    );
  }

  const { nickname, midpoint, places } = shared;

  return (
    <PageLayout
      header={header}
      footer={
        <div className={styles.footer}>
          <button className={styles.primaryButton} onClick={() => navigate('/place/status')}>
            나도 장소 골라보기
          </button>
        </div>
      }
    >
      <div className={styles.body}>
        <h2
          style={{
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '-0.6px',
            lineHeight: 1.3,
            marginTop: 22,
            marginBottom: 4,
          }}
        >
          {nickname}가 고른 곳이에요!
        </h2>
        <p className={styles.helperText} style={{ marginBottom: 16 }}>
          {midpoint ? `${midpoint} 근처 · 모두의 중간위치 기준` : '모두의 중간위치 기준'}
        </p>

        <div className={styles.mockMap}>
          {places.slice(0, PIN_POSITIONS.length).map((place, i) => (
            <div key={place.id} className={styles.mapNumberedPin} style={PIN_POSITIONS[i]}>
              {i + 1}
            </div>
          ))}
        </div>

        {places.map((place, i) => (
          <div key={place.id} className={styles.card}>
            <div className={styles.placeName}>
              {i + 1}. {place.name}
            </div>
            <div className={styles.placeMeta}>{place.address}</div>
            <span className={styles.placeReason}>{place.comment}</span>
          </div>
        ))}

        <p className={styles.caption} style={{ marginTop: 8 }}>
          나도 마음에 드는 곳을 골라볼까요?
        </p>
      </div>
    </PageLayout>
  );
};
