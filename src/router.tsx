import {
  Navigate,
  Route,
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from 'react-router-dom';

import PrivateRoute from './components/PrivateRoute';
import { CalendarPage } from './pages/calendar';
import { ChatPage } from './pages/chat';
import { AiManagerPage } from './pages/chat/ai';
import { ChatCalendarPage } from './pages/chat/calendar';
import { PollPage } from './pages/chat/poll';
import { ChatRoomPage } from './pages/chat/room';
import { SettlementPage } from './pages/chat/settlement';
import { SettlementNewPage } from './pages/chat/settlement/new';
import { CreateMeetingPage } from './pages/create-meeting';
import { FindPasswordPage } from './pages/find-password';
import { GalleryPage } from './pages/gallery';
import { HomePage } from './pages/home';
import { InvitePage } from './pages/invite';
import { LoginPage } from './pages/login';
import { MainLayout } from './pages/main-layout';
import { MeetingCompletePage } from './pages/meeting-complete';
import { MeetingLayout } from './pages/meeting-layout';
import { MyPage } from './pages/mypage';
import { CalendarSettingPage } from './pages/mypage/calendar-setting';
import { MyPageDetail } from './pages/mypage/detail';
import { FriendSettingPage } from './pages/mypage/friend-setting';
import { MapSettingPage } from './pages/mypage/map';
import { NotificationSettingPage } from './pages/mypage/notification-setting';
import { NotificationPage } from './pages/notification';
import { OnBoardingPage } from './pages/onboarding';
import { CompletePage } from './pages/onboarding/complete';
import { FlowPage } from './pages/onboarding/flow';
import { MeetingPage } from './pages/onboarding/meeting';
import { GuestPlaceEntryPage } from './pages/place';
import { GuestDirectPage } from './pages/place/direct';
import { GuestMidpointPage } from './pages/place/midpoint';
import { GuestResultPage } from './pages/place/result';
import { GuestSharePage } from './pages/place/share';
import { GuestShareCompletePage } from './pages/place/share-complete';
import { GuestSharedResultPage } from './pages/place/shared-result';
import { GuestStatusPage } from './pages/place/status';
// import { StartPage } from './pages/onboarding/start';
import { RegisterPage } from './pages/register';
import { isLogin } from './utils/isLogin';

/** 로그인한 사용자는 소개 화면 대신 바로 메인(홈)으로 보낸다 */
const RootRoute = () => (isLogin() ? <Navigate replace to="/home" /> : <OnBoardingPage />);

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path="/" element={<RootRoute />} />
      {/* 공통 페이지 */}
      <Route path="onboarding">
        <Route index element={<OnBoardingPage />} />
        {/* <Route path="start" element={<StartPage />} />*/}
        <Route path="meeting" element={<MeetingPage />} />
        <Route path="complete" element={<CompletePage />} />
        <Route path="flow" element={<FlowPage />} />
      </Route>

      {/* 비로그인 모임장소 추천 */}
      <Route path="place" element={<GuestPlaceEntryPage />} />
      <Route path="place/share" element={<GuestSharePage />} />
      <Route path="place/share/:craftId" element={<GuestSharePage />} />
      <Route path="place/status" element={<GuestStatusPage />} />
      <Route path="place/result" element={<GuestResultPage />} />
      <Route path="place/share-complete" element={<GuestShareCompletePage />} />
      <Route path="place/shared-result" element={<GuestSharedResultPage />} />
      <Route path="place/direct" element={<GuestDirectPage />} />
      <Route path="place/midpoint" element={<GuestMidpointPage />} />

      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="find-password" element={<FindPasswordPage />} />
      <Route path="create-meeting" element={<CreateMeetingPage />} />

      <Route path="meeting-complete/:roomId" element={<MeetingCompletePage />} />
      {/* 초대 링크 진입: 회원은 바로 입장, 비회원은 로그인 또는 게스트 토큰으로 입장 */}
      <Route path="invite/:roomId" element={<InvitePage />} />

      {/* 로그인 후 메인 탭: 특정 모임에 속하지 않는다 */}
      <Route element={<PrivateRoute />}>
        <Route element={<MainLayout />}>
          <Route path="home" element={<HomePage />} />
          <Route path="notification" element={<NotificationPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="gallery" element={<GalleryPage />} />
        </Route>
      </Route>

      {/* 모임방 전용 라우팅 */}
      <Route path="meeting/:roomId" element={<MeetingLayout />}>
        <Route index element={<HomePage />} />
        <Route path="home" element={<HomePage />} />
        <Route path="notification" element={<NotificationPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="gallery" element={<GalleryPage />} />
      </Route>

      {/* 채팅방 라우팅 */}
      <Route path="room/:roomId/chat" element={<ChatRoomPage />} />
      <Route path="room/:roomId/ai" element={<AiManagerPage />} />
      <Route path="room/:roomId/calendar" element={<ChatCalendarPage />} />
      <Route path="room/:roomId/poll" element={<PollPage />} />
      <Route path="room/:roomId/settlement" element={<SettlementPage />} />
      <Route path="room/:roomId/settlement/new" element={<SettlementNewPage />} />

      {/* 마이페이지: 회원 전용 */}
      <Route element={<PrivateRoute />}>
        <Route path="mypage" element={<MyPage />} />
        <Route path="mypage/detail" element={<MyPageDetail />} />
        <Route path="mypage/map" element={<MapSettingPage />} />
        <Route path="mypage/friend" element={<FriendSettingPage />} />
        <Route path="mypage/notification-setting" element={<NotificationSettingPage />} />
        <Route path="mypage/calendar-setting" element={<CalendarSettingPage />} />
      </Route>
    </>,
  ),
);

export const Router = () => <RouterProvider router={router} />;
