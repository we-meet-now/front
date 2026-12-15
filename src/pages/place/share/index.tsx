import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import type { AddressSearchResult } from '@/api/create-meeting/address';
import {
  createMiddleCraft,
  createMiddleStart,
  ensureMiddleIdentity,
  getMiddleCraft,
} from '@/api/middle-craft';
import { useRandomNicknames } from '@/api/query/auth';
import { AddressSearchModal } from '@/ui/address-search-modal/address-search-modal';
import { AppBar } from '@/ui/appbar/app-bar';
import { PageLayout } from '@/ui/layout/page-layout';
import { Toast } from '@/ui/toast/toast';
import { cx } from '@/ui/utils';

import {
  loadGuestProfile,
  saveCraftId,
  saveGuestNickname,
  saveGuestProfile,
} from '../guest-session';

import * as styles from '../page.css';

const NICK_COUNT = 4;
/** 랜덤 닉네임 API가 느리거나(Render 콜드스타트) 실패할 때 보여줄 기본 목록 */
const FALLBACK_NICKS = ['익명이', '토끼', '사자', '곰돌이'];
const AVATAR_COLORS = ['#38BDF8', '#5AC8B0', '#6C9BF7', '#C08BEF', '#F080A8'];

export const GuestSharePage = () => {
  const navigate = useNavigate();
  const { craftId: routeCraftId } = useParams<{ craftId: string }>();
  const [step, setStep] = useState<'input' | 'share'>('input');
  const [departure, setDeparture] = useState<AddressSearchResult | null>(null);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [showLocationError, setShowLocationError] = useState(false);
  const [craftId, setCraftId] = useState(routeCraftId ?? '');
  const [isCreatingCraft, setCreatingCraft] = useState(!routeCraftId);
  const [isSubmitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isInviteLoading, setInviteLoading] = useState(!!routeCraftId);
  const [isNicknameOpen, setNicknameOpen] = useState(false);
  // null이면 아직 사용자가 고르거나 입력하지 않은 상태 → 추천 목록 첫 번째를 쓴다
  // 현황 화면에서 돌아온 경우 이전에 입력한 닉네임을 이어서 보여준다
  const [pickedNickname, setPickedNickname] = useState<string | null>(
    () => loadGuestProfile().nickname,
  );

  const {
    data: randomNicks,
    refetch: refetchRandomNicknames,
    isFetching: isRefreshingNicknames,
  } = useRandomNicknames(NICK_COUNT);
  const nickPresets = randomNicks?.length ? randomNicks : FALLBACK_NICKS;
  const nickname = pickedNickname ?? nickPresets[0];

  useEffect(() => {
    if (routeCraftId) {
      let active = true;
      const prepareInvite = async () => {
        try {
          await ensureMiddleIdentity();
          const response = await getMiddleCraft(routeCraftId);
          if (!active) return;
          saveCraftId(routeCraftId);
          setCraftId(routeCraftId);
          if (response.data.starts.some((start) => start.mine)) {
            navigate(`/place/status?craftId=${routeCraftId}`, { replace: true });
          } else {
            setNicknameOpen(true);
          }
        } catch {
          if (active) setRequestError('공유 공간에 입장하지 못했어요. 링크를 확인해 주세요.');
        } finally {
          if (active) setInviteLoading(false);
        }
      };
      void prepareInvite();
      return () => {
        active = false;
      };
    }

    if (craftId) return;

    let active = true;
    createMiddleCraft()
      .then((response) => {
        if (!active) return;
        setCraftId(response.data.craft.craftId);
        saveCraftId(response.data.craft.craftId);
      })
      .catch(() => {
        if (active) setRequestError('공유 공간을 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
      })
      .finally(() => {
        if (active) setCreatingCraft(false);
      });

    return () => {
      active = false;
    };
  }, [craftId, navigate, routeCraftId]);

  const handleNicknameSelected = async (selected: string) => {
    const nextNickname = selected.trim();
    if (!nextNickname || !craftId || isSubmitting) return;

    setSubmitting(true);
    try {
      await ensureMiddleIdentity();
      await createMiddleStart(craftId, {
        userNickname: nextNickname,
        userRoadAddress: '위치 미입력',
      });
      saveGuestNickname(nextNickname);
      setPickedNickname(nextNickname);
      setNicknameOpen(false);
      navigate(`/place/status?craftId=${craftId}`, { replace: true });
    } catch {
      setRequestError('공유 공간 참여에 실패했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshNicknames = async () => {
    try {
      const response = await refetchRandomNicknames();
      const nextNickname = response.data?.[0];
      if (nextNickname) setPickedNickname(nextNickname);
    } catch {
      setRequestError('랜덤 닉네임을 다시 추천하지 못했어요.');
    }
  };

  const shareLink = craftId
    ? `${window.location.origin}/place/share/${craftId}`
    : '공유 링크를 준비하고 있어요';

  const handleNext = async () => {
    if (!departure || !craftId || isSubmitting) return;
    // 입력창을 비워 둔 채 진행하면 추천 닉네임을 쓴다
    const savedNickname = nickname.trim() || nickPresets[0];
    setSubmitting(true);
    try {
      await ensureMiddleIdentity();
      await createMiddleStart(craftId, {
        userNickname: savedNickname,
        userRoadAddress: departure.address,
      });
      saveGuestProfile({ nickname: savedNickname, departure: departure.address });
      setStep('share');
    } catch {
      setRequestError('출발지 정보를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
  };

  if (routeCraftId && (isInviteLoading || isNicknameOpen)) {
    return (
      <PageLayout header={<AppBar title="모임장소 정하기" />}>
        <div className={styles.body}>
          {isInviteLoading ? (
            <div className={styles.loadingBox}>
              <p className={styles.loadingText}>공유 공간에 입장하고 있어요</p>
            </div>
          ) : (
            <div className={styles.shareCard} style={{ marginTop: 24 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>닉네임을 골라 주세요</h2>
              <p className={styles.helperText}>현황 화면에서 다른 사람에게 보여질 이름이에요</p>
              <label className={styles.label} style={{ marginTop: 16 }}>
                닉네임
              </label>
              <input
                className={styles.nicknameInput}
                maxLength={8}
                value={nickname}
                onChange={(event) => setPickedNickname(event.target.value)}
                placeholder="닉네임 직접 입력"
              />
              <div className={styles.nickChips}>
                {nickPresets.map((nick) => (
                  <button
                    key={nick}
                    className={`${styles.nickChip} ${nickname === nick ? styles.nickChipActive : ''}`}
                    onClick={() => setPickedNickname(nick)}
                  >
                    {nick}
                  </button>
                ))}
                <button
                  className={styles.nicknameRefreshChip}
                  disabled={isRefreshingNicknames}
                  onClick={() => void handleRefreshNicknames()}
                >
                  ↺ {isRefreshingNicknames ? '추천 중' : '랜덤 닉네임 다시 추천받기'}
                </button>
              </div>
              <button
                className={styles.primaryButton}
                style={{ marginTop: 16 }}
                disabled={!nickname.trim() || isSubmitting}
                onClick={() => void handleNicknameSelected(nickname)}
              >
                {isSubmitting ? '참여 중' : '현황 화면으로 이동'}
              </button>
            </div>
          )}
        </div>
        {requestError && <Toast title={requestError} onClose={() => setRequestError(null)} />}
      </PageLayout>
    );
  }

  if (step === 'share') {
    return (
      <PageLayout
        header={
          <AppBar title="모임장소 정하기" showBackButton onBackClick={() => setStep('input')} />
        }
        footer={
          <div className={styles.footer}>
            <button
              className={styles.primaryButton}
              onClick={() => navigate(`/place/status?craftId=${craftId}`)}
            >
              입력 현황 보러 가기
            </button>
          </div>
        }
      >
        <div className={styles.body}>
          <div className={styles.sectionTitle} style={{ marginTop: 24 }}>
            이제 모두에게 물어볼 차례예요!
          </div>
          <p className={styles.helperText} style={{ marginBottom: 20 }}>
            링크를 전달하고, 출발지 입력을 요청해 보세요
          </p>

          <div className={styles.shareCard}>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, color: '#4D5159', margin: 0 }}>
              [위밋톡] 우리 어디서 만날까요?
              <br />
              출발지만 입력하면, 모두의 중간위치를 찾고 만날 장소도 추천해 드려요!
            </p>
            <p className={styles.shareLink}>{shareLink}</p>
            <p className={styles.helperText}>⏱ 링크는 7일 동안 유효해요</p>
            <button
              className={styles.outlineButton}
              style={{ marginTop: 12, height: 38, fontSize: 13.5 }}
              onClick={() => handleCopy(shareLink)}
            >
              링크 복사하기
            </button>
          </div>

          <div className={styles.sectionTitle}>공유하기</div>
          <div className={styles.shareButtons}>
            <button className={styles.shareIconButton}>
              <span>💬</span>
              <span className={styles.shareIconLabel}>카카오톡</span>
            </button>
            <button className={styles.shareIconButton}>
              <span>📤</span>
              <span className={styles.shareIconLabel}>다른 앱</span>
            </button>
            <button className={styles.shareIconButton} onClick={() => handleCopy(shareLink)}>
              <span>🔗</span>
              <span className={styles.shareIconLabel}>링크 복사</span>
            </button>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      header={
        <AppBar title="모임장소 정하기" showBackButton onBackClick={() => navigate('/place')} />
      }
      footer={
        <div className={styles.footer}>
          <button
            className={styles.primaryButton}
            onClick={() => void handleNext()}
            disabled={!departure || !craftId || isCreatingCraft || isSubmitting}
          >
            {isCreatingCraft || isSubmitting ? '저장 중...' : '다음'}
          </button>
        </div>
      }
    >
      <div className={styles.body}>
        <h2 className={styles.sectionTitle} style={{ marginTop: 24, fontSize: 20 }}>
          먼저, 내 출발지를
          <br />
          입력해 주세요
        </h2>

        <div className={styles.section}>
          <label className={styles.label}>출발지</label>
          <div className={styles.inputRow} style={{ marginBottom: 0 }}>
            <button
              className={cx(styles.departureValue, !departure && styles.departureValueEmpty)}
              onClick={() => setSearchOpen(true)}
            >
              {departure?.name ?? '출발지를 입력해 주세요'}
            </button>
            {departure && (
              <button
                className={styles.removeButton}
                onClick={() => setDeparture(null)}
                aria-label="출발지 지우기"
              >
                ✕
              </button>
            )}
          </div>
          <p className={styles.helperText}>
            {departure
              ? `🔒 다른 사람에게는 '${departure.address}'까지만 보여요`
              : '🔒 출발지는 시·구까지만 공개되고, 상세주소는 공개되지 않아요'}
          </p>
        </div>

        {departure && (
          <div className={styles.section}>
            <label className={styles.label}>닉네임</label>
            <input
              className={styles.input}
              placeholder="닉네임 입력 (최대 8자)"
              maxLength={8}
              value={nickname}
              onChange={(e) => setPickedNickname(e.target.value)}
            />
            <div className={styles.nickChips}>
              {nickPresets.map((nick, i) => (
                <button
                  key={nick}
                  className={`${styles.nickChip} ${nickname === nick ? styles.nickChipActive : ''}`}
                  onClick={() => setPickedNickname(nick)}
                >
                  <span style={{ color: AVATAR_COLORS[i], marginRight: 4 }}>●</span>
                  {nick}
                </button>
              ))}
            </div>
            <p className={styles.helperText}>다른 사람에게 보여질 이름이에요</p>
            <div className={styles.noticeBoxGrey} style={{ marginTop: 12 }}>
              ✓ 내 출발지 입력 완료! 이제 모두에게 출발지 입력을 요청해 보세요
            </div>
          </div>
        )}
      </div>

      {isSearchOpen && (
        <AddressSearchModal
          onSelect={(result) => {
            setDeparture(result);
            setSearchOpen(false);
          }}
          onClose={() => setSearchOpen(false)}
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
      {requestError && <Toast title={requestError} onClose={() => setRequestError(null)} />}
    </PageLayout>
  );
};
