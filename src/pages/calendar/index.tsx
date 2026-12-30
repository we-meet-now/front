import { useEffect, useMemo, useRef, useState } from 'react';

import { getHolidayPreset } from '@hyunbinseo/holidays-kr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type CalendarEvent,
  type UpdateCalendarEvent,
  authorizeCalendar,
  connectCalendar,
  deleteCalendarEvent,
  disconnectCalendar,
  getCalendarEvents,
  getCalendarStatus,
  updateCalendarEvent,
} from '@/api/calendar/google';
import { ApiError } from '@/api/client';
import { cx } from '@/ui/utils';
import { isLogin } from '@/utils/isLogin';

import * as styles from './page.css';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const localDateTime = (value: string) => {
  const date = new Date(value);
  return `${dateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
};

const toHolidayMap = (holidays: Awaited<ReturnType<typeof getHolidayPreset>>) =>
  new Map(Object.entries(holidays));

const occursOn = (event: CalendarEvent, day: Date) => {
  const start = event.allDay ? event.start : dateKey(new Date(event.start));
  const end = event.allDay ? event.end : dateKey(new Date(new Date(event.end).getTime() - 1));
  const key = dateKey(day);
  return start <= key && (event.allDay ? key < end : key <= end);
};

export const CalendarPage = () => {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today.getDate());
  const [callbackError, setCallbackError] = useState('');
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [draft, setDraft] = useState<UpdateCalendarEvent | null>(null);
  const [editError, setEditError] = useState('');
  const callbackHandled = useRef(false);
  const queryClient = useQueryClient();
  const loggedIn = !!isLogin();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const status = useQuery({
    queryKey: ['google-calendar-status'],
    queryFn: getCalendarStatus,
    enabled: loggedIn,
    gcTime: 0,
  });
  const connect = useMutation({
    mutationFn: ({ code, state }: { code: string; state: string }) => connectCalendar(code, state),
    onSuccess: async (response) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['google-calendar-status'] }),
        queryClient.cancelQueries({ queryKey: ['google-calendar-events'] }),
      ]);
      queryClient.removeQueries({ queryKey: ['google-calendar-events'] });
      queryClient.setQueryData(['google-calendar-status'], response);
    },
  });
  const { mutate: completeConnection } = connect;
  const start = useMutation({
    mutationFn: authorizeCalendar,
    onSuccess: ({ data }) => window.location.assign(data.url),
  });
  const disconnect = useMutation({
    mutationFn: disconnectCalendar,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['google-calendar-events'] });
      setEditing(null);
      setDraft(null);
      return queryClient.invalidateQueries({ queryKey: ['google-calendar-status'] });
    },
  });

  useEffect(() => {
    if (callbackHandled.current || !loggedIn) return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');
    if (!code && !error) return;
    callbackHandled.current = true;
    params.delete('code');
    params.delete('state');
    params.delete('error');
    params.delete('scope');
    params.delete('authuser');
    params.delete('prompt');
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
    );
    if (error || !code || !state) {
      setCallbackError('Google 캘린더 연결이 취소되었거나 올바르지 않습니다.');
    } else {
      completeConnection({ code, state });
    }
  }, [loggedIn, completeConnection]);

  const events = useQuery({
    queryKey: ['google-calendar-events', month.getFullYear(), month.getMonth() + 1, timezone],
    queryFn: () => getCalendarEvents(month.getFullYear(), month.getMonth() + 1, timezone),
    enabled: loggedIn && !!status.data?.data.connected && !connect.isPending,
    gcTime: 0,
    refetchInterval: 30000,
  });
  const saveEvent = useMutation({
    mutationFn: ({ id, event }: { id: string; event: UpdateCalendarEvent }) =>
      updateCalendarEvent(id, event),
    onSuccess: async () => {
      setEditing(null);
      setDraft(null);
      await queryClient.invalidateQueries({ queryKey: ['google-calendar-events'] });
    },
  });
  const deleteEvent = useMutation({
    mutationFn: deleteCalendarEvent,
    onSuccess: async () => {
      setEditing(null);
      setDraft(null);
      await queryClient.invalidateQueries({ queryKey: ['google-calendar-events'] });
    },
  });
  const holidays = useQuery({
    queryKey: ['korean-public-holidays', month.getFullYear()],
    queryFn: () => getHolidayPreset(String(month.getFullYear())),
    select: toHolidayMap,
    enabled: loggedIn && status.data?.data.connected === true,
    retry: false,
  });
  const changeMonth = (delta: number) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
    setSelected(1);
    setEditing(null);
    setDraft(null);
    setEditError('');
  };
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const firstDay = month.getDay();
  const selectedDate = new Date(month.getFullYear(), month.getMonth(), selected);
  const selectedHolidays = holidays.data?.get(dateKey(selectedDate)) ?? [];
  const monthEvents = events.data?.data.events;
  const eventsByDay = useMemo(
    () =>
      Array.from({ length: days }, (_, index) => {
        const date = new Date(month.getFullYear(), month.getMonth(), index + 1);
        return (monthEvents ?? []).filter((event) => occursOn(event, date));
      }),
    [days, month, monthEvents],
  );
  const selectedEvents = eventsByDay[selected - 1] ?? [];
  const needsReconnect = events.error instanceof ApiError && events.error.status === 409;
  const error =
    callbackError ||
    connect.error?.message ||
    start.error?.message ||
    disconnect.error?.message ||
    editError ||
    saveEvent.error?.message ||
    deleteEvent.error?.message;

  if (!loggedIn)
    return <div className={styles.message}>Google 캘린더를 보려면 로그인해 주세요.</div>;
  if (status.isLoading || connect.isPending)
    return <div className={styles.message}>캘린더를 불러오는 중이에요.</div>;
  if (status.isError)
    return (
      <div className={styles.message}>
        연결 상태를 불러오지 못했어요. <button onClick={() => status.refetch()}>다시 시도</button>
      </div>
    );

  return (
    <div className={styles.container}>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {!status.data?.data.connected || needsReconnect ? (
        <div className={styles.connect}>
          <p>
            Google 기본 캘린더의 일정을 저장하고 수정하려면 읽기 및 쓰기 권한에 동의해 주세요. 기존
            연결도 다시 연결해야 해요.
          </p>
          {needsReconnect && (
            <p className={styles.error}>Google 권한이 만료되어 다시 연결해야 해요.</p>
          )}
          <button
            className={styles.primaryButton}
            disabled={start.isPending}
            onClick={() => {
              setCallbackError('');
              start.mutate();
            }}
          >
            Google 캘린더 연결하기
          </button>
        </div>
      ) : (
        <>
          <div className={styles.account}>
            <span>{status.data.data.email}</span>
            <button disabled={disconnect.isPending} onClick={() => disconnect.mutate()}>
              연결 해제
            </button>
          </div>
          <div className={styles.monthNav}>
            <button
              className={styles.navButton}
              aria-label="이전 달"
              disabled={month.getFullYear() === 1900 && month.getMonth() === 0}
              onClick={() => changeMonth(-1)}
            >
              ‹
            </button>
            <strong>
              {month.getFullYear()}년 {month.getMonth() + 1}월
            </strong>
            <button
              className={styles.navButton}
              aria-label="다음 달"
              disabled={month.getFullYear() === 2100 && month.getMonth() === 11}
              onClick={() => changeMonth(1)}
            >
              ›
            </button>
          </div>
          {events.isLoading && <p className={styles.message}>일정을 불러오는 중이에요.</p>}
          {events.isError && (
            <p className={styles.error} role="alert">
              {events.error.message} <button onClick={() => events.refetch()}>다시 시도</button>
            </p>
          )}
          {holidays.isError && (
            <p className={styles.holidayNotice} role="status">
              {holidays.error instanceof RangeError
                ? '이 연도의 한국 공휴일 정보는 아직 제공되지 않아요.'
                : '공휴일 정보를 불러오지 못했어요.'}
              {!(holidays.error instanceof RangeError) && (
                <button onClick={() => holidays.refetch()}>다시 시도</button>
              )}
            </p>
          )}
          <div className={styles.grid}>
            {WEEKDAYS.map((day, index) => (
              <div
                key={day}
                className={cx(
                  styles.weekday,
                  index === 0 && styles.holidayText,
                  index === 6 && styles.saturdayText,
                )}
              >
                {day}
              </div>
            ))}
            {Array.from({ length: firstDay }, (_, index) => (
              <div key={`empty-${index}`} />
            ))}
            {Array.from({ length: days }, (_, index) => {
              const day = index + 1;
              const date = new Date(month.getFullYear(), month.getMonth(), day);
              const holidayNames = holidays.data?.get(dateKey(date)) ?? [];
              const isHoliday = date.getDay() === 0 || holidayNames.length > 0;
              const isSaturday = date.getDay() === 6 && !isHoliday;
              const dayEvents = eventsByDay[index];
              return (
                <button
                  key={day}
                  className={styles.day}
                  aria-pressed={selected === day}
                  aria-label={`${month.getMonth() + 1}월 ${day}일 ${WEEKDAYS[date.getDay()]}요일${holidayNames.length ? `, ${holidayNames.join(', ')}` : ''}, 일정 ${dayEvents.length}개`}
                  onClick={() => {
                    setSelected(day);
                    setEditing(null);
                    setDraft(null);
                    setEditError('');
                  }}
                >
                  <span
                    className={cx(
                      isHoliday && styles.holidayText,
                      isSaturday && styles.saturdayText,
                    )}
                  >
                    {day}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className={styles.eventCount}>{dayEvents.length}개 일정</span>
                  )}
                </button>
              );
            })}
          </div>
          <section className={styles.details}>
            <h2>
              {month.getMonth() + 1}월 {selected}일
            </h2>
            {selectedHolidays.length > 0 && (
              <p className={styles.holidayText}>{selectedHolidays.join(', ')}</p>
            )}
            {!events.isLoading && !events.isError && selectedEvents.length === 0 && (
              <p>일정이 없어요.</p>
            )}
            {selectedEvents.map((event) => (
              <div className={styles.event} key={`${event.calendar}-${event.id}-${event.start}`}>
                <strong>{event.title}</strong>
                <span className={styles.eventMeta}>
                  {event.allDay
                    ? '하루 종일'
                    : new Date(event.start).toLocaleString('ko-KR', {
                        month: 'numeric',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                  · {event.calendar}
                </span>
                {event.editable && (
                  <div className={styles.eventActions}>
                    <button
                      type="button"
                      onClick={() => {
                        saveEvent.reset();
                        deleteEvent.reset();
                        setEditError('');
                        setEditing(event);
                        setDraft({
                          title: event.title,
                          start: event.allDay ? event.start : localDateTime(event.start),
                          end: event.allDay ? event.end : localDateTime(event.end),
                          allDay: event.allDay,
                        });
                      }}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      disabled={deleteEvent.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            '이 일정을 Google 캘린더에서도 삭제할까요? 반복 일정은 이 날짜만 삭제됩니다.',
                          )
                        ) {
                          deleteEvent.mutate(event.id);
                        }
                      }}
                    >
                      삭제
                    </button>
                  </div>
                )}
              </div>
            ))}
            {editing && draft && (
              <form
                className={styles.editForm}
                onSubmit={(e) => {
                  e.preventDefault();
                  setEditError('');
                  try {
                    const start = draft.allDay ? draft.start : new Date(draft.start).toISOString();
                    const end = draft.allDay ? draft.end : new Date(draft.end).toISOString();
                    if (!draft.title.trim() || start >= end) {
                      setEditError('제목과 올바른 시작·종료 시각을 입력해 주세요.');
                      return;
                    }
                    saveEvent.mutate({
                      id: editing.id,
                      event: { ...draft, title: draft.title.trim(), start, end },
                    });
                  } catch {
                    setEditError('올바른 시작·종료 시각을 입력해 주세요.');
                  }
                }}
              >
                <h3>일정 수정</h3>
                <p>반복 일정은 선택한 일정만 수정됩니다.</p>
                <label className={styles.editLabel}>
                  제목
                  <input
                    required
                    maxLength={1024}
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  />
                </label>
                <label className={styles.editLabel}>
                  시작
                  <input
                    required
                    type={draft.allDay ? 'date' : 'datetime-local'}
                    step={draft.allDay ? undefined : 1}
                    value={draft.start}
                    onChange={(e) => setDraft({ ...draft, start: e.target.value })}
                  />
                </label>
                <label className={styles.editLabel}>
                  종료 {draft.allDay && '(종료일은 포함되지 않아요)'}
                  <input
                    required
                    type={draft.allDay ? 'date' : 'datetime-local'}
                    step={draft.allDay ? undefined : 1}
                    value={draft.end}
                    onChange={(e) => setDraft({ ...draft, end: e.target.value })}
                  />
                </label>
                <div className={styles.eventActions}>
                  <button type="submit" disabled={saveEvent.isPending}>
                    저장
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setDraft(null);
                    }}
                  >
                    취소
                  </button>
                </div>
              </form>
            )}
          </section>
        </>
      )}
    </div>
  );
};
