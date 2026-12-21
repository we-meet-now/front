import { useEffect, useMemo, useRef, useState } from 'react';

import { getHolidayPreset } from '@hyunbinseo/holidays-kr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type CalendarEvent,
  authorizeCalendar,
  connectCalendar,
  disconnectCalendar,
  getCalendarEvents,
  getCalendarStatus,
} from '@/api/calendar/google';
import { ApiError } from '@/api/client';
import { cx } from '@/ui/utils';
import { isLogin } from '@/utils/isLogin';

import * as styles from './page.css';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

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
    callbackError || connect.error?.message || start.error?.message || disconnect.error?.message;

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
          <p>서비스 로그인 계정과 별도로 Google 계정을 선택해 일정을 연결할 수 있어요.</p>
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
                  onClick={() => setSelected(day)}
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
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
};
