import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { ApiError } from '@/api/client';
import {
  useChangePasswordMutation,
  useUpdatePhoneNumberMutation,
  useUpdateUsernameMutation,
  useUserInfoQuery,
} from '@/api/query/auth';
import { AppBar } from '@/ui/appbar/app-bar';
import { Button } from '@/ui/button/button';
import { GNB } from '@/ui/gnb/gnb';
import { PageLayout } from '@/ui/layout/page-layout';
import { Toast } from '@/ui/toast/toast';
import { formatPhoneNumber } from '@/utils/formatPhoneNumber';

import * as styles from './page.css';

type EditableField = 'username' | 'phoneNumber';

const PHONE_NUMBER_PATTERN = /^01\d{8,9}$/;

type EditableInfoRowProps = {
  label: string;
  value: string | null | undefined;
  isEditing: boolean;
  draft: string;
  error: string;
  isSaving: boolean;
  placeholder?: string;
  maxLength?: number;
  inputMode?: 'text' | 'tel';
  onEdit: () => void;
  onDraftChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
};

const EditableInfoRow = ({
  label,
  value,
  isEditing,
  draft,
  error,
  isSaving,
  placeholder,
  maxLength,
  inputMode = 'text',
  onEdit,
  onDraftChange,
  onSave,
  onCancel,
}: EditableInfoRowProps) => {
  if (!isEditing) {
    return (
      <div className={styles.infoRow}>
        <span className={styles.infoLabel}>{label}</span>
        <span className={styles.infoValue}>{value || '-'}</span>
        <button className={styles.editButton} onClick={onEdit}>
          수정
        </button>
      </div>
    );
  }

  return (
    <div className={styles.editRowGroup}>
      <div className={styles.infoRow}>
        <span className={styles.infoLabel}>{label}</span>
        <input
          className={styles.editInput}
          value={draft}
          placeholder={placeholder}
          maxLength={maxLength}
          inputMode={inputMode}
          autoFocus
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) onSave();
            if (e.key === 'Escape') onCancel();
          }}
        />
        <button className={styles.saveButton} onClick={onSave} disabled={isSaving}>
          {isSaving ? '저장 중' : '저장'}
        </button>
        <button className={styles.editButton} onClick={onCancel} disabled={isSaving}>
          취소
        </button>
      </div>
      {error && <span className={styles.fieldErrorText}>{error}</span>}
    </div>
  );
};

export const MyPageDetail = () => {
  const navigate = useNavigate();
  const { data: userInfo } = useUserInfoQuery();
  const updateUsernameMutation = useUpdateUsernameMutation();
  const updatePhoneNumberMutation = useUpdatePhoneNumberMutation();
  const changePasswordMutation = useChangePasswordMutation();

  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [draft, setDraft] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const startEdit = (field: EditableField) => {
    const current = userInfo?.data[field] ?? '';
    setEditingField(field);
    setDraft(field === 'phoneNumber' ? formatPhoneNumber(current) : current);
    setFieldError('');
  };

  const cancelEdit = () => {
    setEditingField(null);
    setFieldError('');
  };

  const finishEdit = (message: string) => {
    setEditingField(null);
    setToastMessage(message);
  };

  const handleSaveUsername = () => {
    const username = draft.trim();
    if (!username) {
      setFieldError('닉네임을 입력해주세요.');
      return;
    }
    if (username === userInfo?.data.username) {
      cancelEdit();
      return;
    }
    updateUsernameMutation.mutate(username, {
      onSuccess: () => finishEdit('닉네임이 변경되었어요'),
      onError: (e) =>
        setFieldError(
          e instanceof ApiError && e.status === 409 ? '이미 사용 중인 닉네임이에요.' : e.message,
        ),
    });
  };

  const handleSavePhoneNumber = () => {
    const phoneNumber = draft.replace(/-/g, '');
    if (!PHONE_NUMBER_PATTERN.test(phoneNumber)) {
      setFieldError('연락처를 정확히 입력해주세요.');
      return;
    }
    if (phoneNumber === userInfo?.data.phoneNumber) {
      cancelEdit();
      return;
    }
    updatePhoneNumberMutation.mutate(phoneNumber, {
      onSuccess: () => finishEdit('연락처가 변경되었어요'),
      onError: (e) => setFieldError(e.message),
    });
  };

  const handleChangePassword = () => {
    if (changePasswordMutation.isPending) return;
    if (!currentPassword) {
      setError('현재 비밀번호를 입력해주세요.');
      return;
    }
    if (!newPassword) {
      setError('새 비밀번호를 입력해주세요.');
      return;
    }
    if (newPassword.length < 8) {
      setError('새 비밀번호는 8자 이상이어야 해요.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('새 비밀번호가 일치하지 않아요.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('현재 비밀번호와 다른 비밀번호를 입력해주세요.');
      return;
    }
    setError('');
    changePasswordMutation.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => setShowSuccessModal(true),
        onError: (e) => setError(e.message),
      },
    );
  };

  return (
    <PageLayout
      header={<AppBar title="회원정보 수정" showBackButton onBackClick={() => navigate(-1)} />}
      footer={<GNB />}
    >
      <div className={styles.container}>
        {/* 기본정보 */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>기본정보</div>

          <EditableInfoRow
            label="닉네임"
            value={userInfo?.data.username}
            isEditing={editingField === 'username'}
            draft={draft}
            error={fieldError}
            isSaving={updateUsernameMutation.isPending}
            placeholder="닉네임을 입력해주세요."
            maxLength={20}
            onEdit={() => startEdit('username')}
            onDraftChange={setDraft}
            onSave={handleSaveUsername}
            onCancel={cancelEdit}
          />

          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>비밀번호</span>
            <span className={styles.infoValue}>••••••</span>
          </div>

          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>이메일</span>
            <span className={styles.infoValue}>{userInfo?.data.email ?? '-'}</span>
            <button className={styles.editButton}>수정</button>
          </div>

          <EditableInfoRow
            label="연락처"
            value={userInfo?.data.phoneNumber && formatPhoneNumber(userInfo.data.phoneNumber)}
            isEditing={editingField === 'phoneNumber'}
            draft={draft}
            error={fieldError}
            isSaving={updatePhoneNumberMutation.isPending}
            placeholder="010-1234-5678"
            maxLength={13}
            inputMode="tel"
            onEdit={() => startEdit('phoneNumber')}
            onDraftChange={(value) => setDraft(formatPhoneNumber(value))}
            onSave={handleSavePhoneNumber}
            onCancel={cancelEdit}
          />
        </div>

        {/* 비밀번호 변경 */}
        <div className={styles.passwordSection}>
          <div className={styles.sectionTitle}>비밀번호 변경</div>

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>현재 비밀번호</label>
            <input
              className={styles.input}
              type="password"
              autoComplete="current-password"
              placeholder="현재 비밀번호를 입력해주세요."
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>새 비밀번호</label>
            <input
              className={styles.input}
              type="password"
              autoComplete="new-password"
              placeholder="새 비밀번호를 입력해주세요."
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <input
            className={styles.input}
            type="password"
            autoComplete="new-password"
            placeholder="새 비밀번호를 한번 더 확인해주세요."
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          {error && <span className={styles.errorText}>{error}</span>}
          <Button
            color="grey"
            size="l"
            onClick={handleChangePassword}
            disabled={changePasswordMutation.isPending}
          >
            {changePasswordMutation.isPending ? '변경 중...' : '비밀번호 변경'}
          </Button>
        </div>

        {/* 비밀번호 변경 완료 팝업 */}
        {showSuccessModal && (
          <div className={styles.modalOverlay}>
            <div className={styles.modalBox}>
              <span className={styles.modalMessage}>비밀번호 변경이 완료되었습니다!</span>
              <Button
                size="s"
                color="blue"
                onClick={() => {
                  setShowSuccessModal(false);
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                확인하기
              </Button>
            </div>
          </div>
        )}

        {/* 회원 탈퇴 */}
        <div className={styles.withdrawRow}>
          <span className={styles.withdrawLabel}>회원 탈퇴</span>
          <span className={styles.withdrawArrow}>›</span>
        </div>
      </div>

      {toastMessage && <Toast title={toastMessage} onClose={() => setToastMessage(null)} />}
    </PageLayout>
  );
};
