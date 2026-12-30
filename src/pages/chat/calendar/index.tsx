import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createConfirmedRoomSchedule,
  deleteRoomSchedule,
  getRoomSchedules,
} from '@/api/chat/room-schedules';
import { AppBar } from '@/ui/appbar/app-bar';
import { Button } from '@/ui/button/button';
import { GNB } from '@/ui/gnb/gnb';
import { PageLayout } from '@/ui/layout/page-layout';
import { LoginPromptSheet } from '@/ui/login-prompt-sheet/login-prompt-sheet';
import { SharedCalendar } from '@/ui/shared-calendar/shared-calendar';
import { cx } from '@/ui/utils';

import { useGuestLoginPrompt } from '../useGuestLoginPrompt';

import * as chatStyles from '../room/page.css';
import * as styles from './page.css';

const TABS = [
  { key: 'chat', label: '채팅' },
  { key: 'ai', label: 'AI 매니저' },
  { key: 'calendar', label: '캘린더' },
  { key: 'poll', label: '투표', badge: 3 },
  { key: 'settlement', label: '정산' },
];

export const ChatCalendarPage = () => {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const numericRoomId = Number(roomId);
  const queryClient = useQueryClient();
  const key = ['room-schedules', numericRoomId] as const;
  const [scheduledAt, setScheduledAt] = useState('');
  const schedules = useQuery({
    queryKey: key,
    queryFn: () => getRoomSchedules(numericRoomId),
    enabled: Number.isInteger(numericRoomId) && numericRoomId > 0,
  });
  const create = useMutation({
    mutationFn: () => createConfirmedRoomSchedule(numericRoomId, scheduledAt),
    onSuccess: () => {
      setScheduledAt('');
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
  const remove = useMutation({
    mutationFn: (scheduleId: number) => deleteRoomSchedule(numericRoomId, scheduleId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
  });
  const { promptEntry, handleGnbMenuClick, closePrompt, goToLogin } = useGuestLoginPrompt();

  const handleTabClick = (key: string) => {
    if (key === 'chat') {
      navigate(`/room/${roomId}/chat`);
      return;
    }
    if (key === 'calendar') return;
    navigate(`/room/${roomId}/${key}`);
  };

  return (
    <PageLayout
      header={
        <>
          <AppBar title="공유 일정" showBackButton onBackClick={() => navigate(-1)} />
          <div className={chatStyles.tabBar}>
            {TABS.map((tab) => (
              <div
                key={tab.key}
                className={cx(chatStyles.tab, tab.key === 'calendar' && chatStyles.activeTab)}
                onClick={() => handleTabClick(tab.key)}
              >
                {tab.label}
                {tab.badge && <span className={chatStyles.tabBadge}>{tab.badge}</span>}
              </div>
            ))}
          </div>
        </>
      }
      footer={<GNB onMenuClick={handleGnbMenuClick} />}
    >
      <div className={styles.content}>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <label htmlFor="confirmed-schedule">확정할 약속 날짜와 시간 (한국 시간)</label>
          <input
            id="confirmed-schedule"
            className={styles.input}
            type="datetime-local"
            value={scheduledAt}
            onChange={(event) => setScheduledAt(event.target.value)}
            required
          />
          <Button size="s" type="submit" disabled={!scheduledAt || create.isPending}>
            일정 확정
          </Button>
          {create.isError && <p role="alert">일정을 확정하지 못했어요.</p>}
        </form>
        <h2>채팅방 일정</h2>
        {schedules.isLoading && <p>일정을 불러오는 중이에요.</p>}
        {schedules.isError && <p role="alert">일정을 불러오지 못했어요.</p>}
        {schedules.data?.length === 0 && <p>등록된 일정이 없어요.</p>}
        {schedules.data?.map((schedule) => (
          <div className={styles.schedule} key={schedule.scheduleId}>
            <span>
              {schedule.scheduledAt
                ? schedule.scheduledAt.replace('T', ' ').slice(0, 16)
                : '날짜 미지정'}{' '}
              {schedule.confirmed ? '(확정)' : '(미확정)'}
            </span>
            <Button
              size="xs"
              color="grey"
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate(schedule.scheduleId)}
            >
              삭제
            </Button>
          </div>
        ))}
        {remove.isError && <p role="alert">일정을 삭제하지 못했어요.</p>}
        <h2>참여 가능 일자 (임시 화면)</h2>
        <p>아래 참여 가능 일자는 아직 서버와 연동되지 않습니다.</p>
        <SharedCalendar />
      </div>
      {promptEntry && (
        <LoginPromptSheet entry={promptEntry} onLogin={goToLogin} onClose={closePrompt} />
      )}
    </PageLayout>
  );
};
