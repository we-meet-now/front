import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type PlaceType,
  type UserPlace,
  deleteUserPlace,
  getUserPlaces,
  saveUserPlace,
} from '@/api/auth/user-place';
import { type MapSearchResult, searchMapLocations } from '@/api/map/search';
import { AppBar } from '@/ui/appbar/app-bar';
import { ConfirmPopup } from '@/ui/confirm-popup/confirm-popup';
import { GNB } from '@/ui/gnb/gnb';
import { PageLayout } from '@/ui/layout/page-layout';
import { cx } from '@/ui/utils';

import * as styles from './page.css';

const KEY = ['userPlaces'] as const;
const LABELS: Record<PlaceType, string> = { HOME: '집', WORK: '회사', OTHER: '기타' };

const toSearchResult = (place: UserPlace): MapSearchResult | null =>
  place.latitude != null && place.longitude != null && place.address
    ? {
        id: String(place.id),
        name: place.name,
        detail: place.address,
        lat: place.latitude,
        lng: place.longitude,
      }
    : null;

export const MapSettingPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const places = useQuery({ queryKey: KEY, queryFn: getUserPlaces, gcTime: 0 });
  const [editing, setEditing] = useState<UserPlace | 'new' | null>(null);
  const [type, setType] = useState<PlaceType>('HOME');
  const [nickname, setNickname] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<MapSearchResult | null>(null);
  const [results, setResults] = useState<MapSearchResult[]>([]);
  const [searchState, setSearchState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const searchId = useRef(0);
  const dialogRef = useRef<HTMLDivElement>(null);

  const originalPlace = editing && editing !== 'new' ? editing : null;
  const originalSelected = originalPlace ? toSearchResult(originalPlace) : null;
  const isDirty =
    editing !== null &&
    (type !== (originalPlace?.type ?? (originalPlace ? 'OTHER' : 'HOME')) ||
      nickname !== (originalPlace?.nickname ?? '') ||
      keyword !== (originalPlace?.name ?? '') ||
      (selected === null) !== (originalSelected === null) ||
      (selected !== null &&
        originalSelected !== null &&
        (selected.name !== originalSelected.name ||
          selected.detail !== originalSelected.detail ||
          selected.lat !== originalSelected.lat ||
          selected.lng !== originalSelected.lng)));
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    const previousFocus = document.activeElement;
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [blocker.state]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });
  const save = useMutation({
    mutationFn: ({ id, input }: { id?: number; input: Parameters<typeof saveUserPlace>[0] }) =>
      saveUserPlace(input, id),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: deleteUserPlace, onSuccess: refresh });
  const busy = save.isPending || remove.isPending;

  const startEdit = (place: UserPlace | 'new') => {
    searchId.current++;
    setEditing(place);
    setType(place === 'new' ? 'HOME' : (place.type ?? 'OTHER'));
    setNickname(place === 'new' ? '' : (place.nickname ?? ''));
    setKeyword(place === 'new' ? '' : place.name);
    setResults([]);
    setSearchState('idle');
    setError('');
    setSelected(place === 'new' ? null : toSearchResult(place));
  };

  const search = async () => {
    const query = keyword.trim();
    if (!query) return;
    const id = ++searchId.current;
    setSearchState('loading');
    setResults([]);
    try {
      const response = await searchMapLocations(query);
      if (id !== searchId.current) return;
      setResults(response.results);
      setSearchState('done');
    } catch {
      if (id === searchId.current) setSearchState('error');
    }
  };

  const handleSave = async () => {
    if (!selected) return setError('검색 결과에서 장소를 선택해주세요.');
    if (type === 'OTHER' && !nickname.trim()) return setError('별명을 입력해주세요.');
    setError('');
    try {
      await save.mutateAsync({
        id: editing === 'new' ? undefined : editing?.id,
        input: {
          type,
          nickname: type === 'OTHER' ? nickname.trim() : null,
          name: selected.name,
          address: selected.detail || selected.name,
          latitude: selected.lat,
          longitude: selected.lng,
        },
      });
      setEditing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : '장소를 저장하지 못했어요.');
    }
  };

  const handleDelete = async (place: UserPlace) => {
    if (!window.confirm('이 장소를 삭제할까요?')) return;
    setError('');
    try {
      await remove.mutateAsync(place.id);
      if (editing !== 'new' && editing?.id === place.id) setEditing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : '장소를 삭제하지 못했어요.');
    }
  };

  const editor = editing && (
    <section
      id={editing === 'new' ? 'new-place-editor' : `place-editor-${editing.id}`}
      className={cx(styles.form, editing !== 'new' && styles.inlineForm)}
      aria-label={editing === 'new' ? '장소 추가' : '장소 수정'}
    >
      <h2 className={styles.title}>{editing === 'new' ? '장소 추가' : '장소 수정'}</h2>
      <label className={styles.label}>
        분류
        <select
          className={styles.input}
          value={type}
          onChange={(e) => setType(e.target.value as PlaceType)}
        >
          {Object.entries(LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {type === 'OTHER' && (
        <label className={styles.label}>
          별명
          <input
            className={styles.input}
            value={nickname}
            maxLength={100}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="예: 운동하는 곳"
          />
        </label>
      )}
      <label className={styles.label}>
        장소명 또는 주소
        <div className={styles.search}>
          <input
            className={styles.input}
            value={keyword}
            onChange={(e) => {
              const value = e.target.value;
              searchId.current++;
              setKeyword(value);
              setResults([]);
              setSearchState('idle');
              if (value !== selected?.name) {
                setSelected(value === originalSelected?.name ? originalSelected : null);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void search();
              }
            }}
            placeholder="장소명 또는 주소"
          />
          <button
            type="button"
            className={styles.secondary}
            onClick={search}
            disabled={!keyword.trim() || searchState === 'loading'}
          >
            검색
          </button>
        </div>
      </label>
      {searchState === 'loading' && <p className={styles.hint}>검색 중이에요.</p>}
      {searchState === 'error' && (
        <p role="alert" className={styles.error}>
          검색에 실패했어요. 다시 시도해 주세요.
        </p>
      )}
      {searchState === 'done' && results.length === 0 && (
        <p className={styles.hint}>검색 결과가 없어요.</p>
      )}
      {results.length > 0 && (
        <div className={styles.results}>
          {results.map((result) => (
            <button
              type="button"
              className={styles.result}
              key={result.id}
              onClick={() => {
                setSelected(result);
                setKeyword(result.name);
                setResults([]);
                setSearchState('idle');
              }}
            >
              <strong>{result.name}</strong>
              <span className={styles.hint}>{result.detail}</span>
            </button>
          ))}
        </div>
      )}
      <label className={styles.label}>
        주소
        <input
          className={styles.input}
          value={
            selected
              ? selected.detail || selected.name
              : keyword === originalPlace?.name
                ? (originalPlace.address ?? '')
                : ''
          }
          placeholder="검색 결과를 선택하면 입력돼요"
          readOnly
        />
      </label>
      <p className={styles.hint}>장소를 변경하려면 검색 후 결과를 선택해 주세요.</p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={busy} onClick={handleSave}>
          {save.isPending ? '저장 중' : '저장'}
        </button>
        <button
          type="button"
          className={styles.secondary}
          disabled={busy}
          onClick={() => {
            searchId.current++;
            setEditing(null);
            setError('');
          }}
        >
          취소
        </button>
        {editing !== 'new' && (
          <button
            type="button"
            className={styles.secondary}
            disabled={busy}
            onClick={() => handleDelete(editing)}
          >
            삭제
          </button>
        )}
      </div>
    </section>
  );

  return (
    <PageLayout
      header={<AppBar title="지도 설정" showBackButton onBackClick={() => navigate(-1)} />}
      footer={<GNB />}
    >
      <div className={styles.container}>
        <div className={styles.heading}>
          <div>
            <h2 className={styles.title}>내 장소</h2>
            <p className={styles.hint}>자주 가는 장소를 저장해 보세요.</p>
          </div>
          <button
            type="button"
            className={styles.primary}
            onClick={() => startEdit('new')}
            disabled={busy}
          >
            장소 추가
          </button>
        </div>
        {places.isLoading && <p className={styles.hint}>장소를 불러오는 중이에요.</p>}
        {places.isError && (
          <p role="alert" className={styles.error}>
            장소를 불러오지 못했어요.{' '}
            <button type="button" onClick={() => places.refetch()}>
              다시 시도
            </button>
          </p>
        )}
        {places.data?.length === 0 && <p className={styles.hint}>아직 저장한 장소가 없어요.</p>}
        <div className={styles.list}>
          {places.data?.map((place) => {
            const isEditing = editing !== 'new' && editing?.id === place.id;
            return (
              <div className={cx(styles.card, isEditing && styles.editingCard)} key={place.id}>
                {isEditing ? (
                  editor
                ) : (
                  <div className={styles.cardHeader}>
                    <button
                      type="button"
                      className={styles.cardSummary}
                      aria-expanded={false}
                      disabled={busy}
                      onClick={() => {
                        startEdit(place);
                      }}
                    >
                      <strong>
                        {place.type === 'OTHER'
                          ? place.nickname || '기타'
                          : place.type
                            ? LABELS[place.type]
                            : '저장된 장소'}
                      </strong>
                      <span className={styles.placeName}>{place.name}</span>
                      <span className={cx(styles.hint, styles.cardAddress)}>{place.address}</span>
                    </button>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.secondary}
                        aria-expanded={false}
                        disabled={busy}
                        onClick={() => {
                          startEdit(place);
                        }}
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        className={styles.secondary}
                        disabled={busy}
                        onClick={() => handleDelete(place)}
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {editing === 'new' && editor}
        {error && !editing && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        {blocker.state === 'blocked' && (
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="저장하지 않은 변경사항"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                blocker.reset();
              } else if (event.key === 'Tab') {
                const buttons =
                  dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
                if (!buttons?.length) return;
                const first = buttons[0];
                const last = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first.focus();
                }
              }
            }}
          >
            <ConfirmPopup
              title="저장하지 않고 나가시겠어요?"
              description="화면을 벗어나면 입력한 내용이 사라져요."
              confirmLabel="나가기"
              cancelLabel="머무르기"
              onConfirm={() => blocker.proceed()}
              onClose={() => blocker.reset()}
            />
          </div>
        )}
      </div>
    </PageLayout>
  );
};
