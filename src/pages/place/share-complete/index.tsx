import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AppBar } from '@/ui/appbar/app-bar';
import { PageLayout } from '@/ui/layout/page-layout';
import { Toast } from '@/ui/toast/toast';

import { loadGuestProfile, loadMidpoint, loadSelectedPlaces } from '../guest-session';
import { createSharedPlacesLink } from '../shared-places-link';

import * as styles from '../page.css';

const DEFAULT_NICKNAME = '익명이';

export const GuestShareCompletePage = () => {
  const navigate = useNavigate();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const selectedPlaces = useMemo(() => loadSelectedPlaces(), []);
  const nickname = loadGuestProfile().nickname ?? DEFAULT_NICKNAME;
  const midpoint = loadMidpoint();

  // 받는 사람이 링크를 열면 내가 고른 장소가 그대로 보인다
  const shareLink = useMemo(
    () =>
      selectedPlaces.length > 0
        ? createSharedPlacesLink({ nickname, midpoint, places: selectedPlaces })
        : null,
    [nickname, midpoint, selectedPlaces],
  );

  const previewText =
    selectedPlaces.length > 0
      ? `[위밋톡] 어디가 좋은지 골라줘!\n후보 장소: ${selectedPlaces.map((p) => p.name).join(', ')}`
      : '[위밋톡] 어디가 좋은지 골라줘!';

  const handleCopy = () => {
    if (!shareLink) return;
    navigator.clipboard
      .writeText(`${previewText}\n${shareLink}`)
      .then(() => setToastMessage('메시지를 복사했어요. 친구에게 붙여넣어 보내 보세요'))
      .catch(() => setToastMessage('메시지 복사에 실패했어요. 잠시 후 다시 시도해 주세요'));
  };

  const handlePreview = () => {
    if (!shareLink) return;
    const { pathname, search } = new URL(shareLink);
    // 미리보기로 들어간 경우에만 상대방 화면에서 뒤로가기를 보여준다
    navigate(`${pathname}${search}`, { state: { preview: true } });
  };

  return (
    <PageLayout
      header={
        <AppBar
          title="모임장소 정하기"
          showBackButton
          onBackClick={() => navigate('/place/result')}
        />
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
            marginBottom: 6,
          }}
        >
          어디가 좋은지 물어보세요!
        </h2>
        <p className={styles.helperText} style={{ marginBottom: 20 }}>
          메시지를 복사해 함께 만날 사람들에게 보내 보세요
        </p>

        <div className={styles.shareCard}>
          <p
            style={{
              fontSize: 13.5,
              lineHeight: 1.65,
              color: '#4D5159',
              margin: 0,
              whiteSpace: 'pre-line',
            }}
          >
            {previewText}
          </p>
          {shareLink ? (
            <p className={styles.shareLinkTruncated} title={shareLink}>
              {shareLink}
            </p>
          ) : (
            <p className={styles.helperText} style={{ marginTop: 10 }}>
              선택한 장소가 없어요. 이전 화면에서 장소를 골라 주세요
            </p>
          )}
          <button
            className={styles.outlineButton}
            style={{ marginTop: 12, height: 38, fontSize: 13.5 }}
            onClick={handleCopy}
            disabled={!shareLink}
          >
            메시지 복사하기
          </button>
        </div>

        {shareLink && (
          <button className={styles.textButton} onClick={handlePreview}>
            상대방이 보게 될 화면 미리보기
          </button>
        )}
      </div>

      {toastMessage && <Toast title={toastMessage} onClose={() => setToastMessage(null)} />}
    </PageLayout>
  );
};
