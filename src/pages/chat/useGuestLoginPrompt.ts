import { useCallback, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import type { GnbMenuKey } from '@/ui/gnb/gnb';
import type { LoginPromptEntry } from '@/ui/login-prompt-sheet/login-prompt-sheet';
import { getRoomPath } from '@/utils/invite-link';
import { isLogin } from '@/utils/isLogin';

/**
 * 게스트는 서버에 방 참여자로 등록되지 않아, 채팅방을 벗어났다 돌아오면 지난 대화를 받을 수 없다.
 * 그래서 게스트가 채팅방 밖(뒤로가기·하단 탭)으로 나가려 하면 이동 대신 로그인 유도 바텀시트를 띄운다.
 * 회원은 그대로 이동한다.
 */
export const useGuestLoginPrompt = () => {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const [promptEntry, setPromptEntry] = useState<LoginPromptEntry | null>(null);

  /** 회원이면 이동을 그대로 진행하고 false, 게스트면 바텀시트를 띄우고 true */
  const guardLeave = useCallback((entry: LoginPromptEntry) => {
    if (isLogin()) return false;
    setPromptEntry(entry);
    return true;
  }, []);

  const handleGnbMenuClick = useCallback(
    (key: GnbMenuKey) => {
      if (guardLeave(key)) return;
      navigate(`/${key}`);
    },
    [guardLeave, navigate],
  );

  const closePrompt = useCallback(() => setPromptEntry(null), []);

  // 로그인 뒤 지금 보던 채팅방으로 돌아온다. 회원가입도 로그인 화면(AU-01)에서 들어간다
  const goToLogin = useCallback(() => {
    const redirect = roomId ? getRoomPath(roomId, searchParams.get('code')) : null;
    navigate(redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login');
  }, [navigate, roomId, searchParams]);

  return { promptEntry, guardLeave, handleGnbMenuClick, closePrompt, goToLogin };
};
