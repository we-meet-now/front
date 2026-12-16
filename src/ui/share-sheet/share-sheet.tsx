import { BottomSheet } from '@/ui/bottom-sheet/bottom-sheet';

import * as styles from './share-sheet.css';

type ShareSheetProps = {
  title?: string;
  message: string;
  url: string;
  onClose: () => void;
  onCopied: () => void;
  onCopyFailed: () => void;
};

export const ShareSheet = ({
  title = '공유하기',
  message,
  url,
  onClose,
  onCopied,
  onCopyFailed,
}: ShareSheetProps) => {
  const handleCopy = () => {
    // 붙여넣으면 바로 지도가 열리도록 링크만 복사한다 (메시지를 섞으면 주소창에서 검색어로 처리됨)
    // clipboard API는 보안 컨텍스트(https/localhost)에서만 동작하므로 실패 경로를 반드시 알린다
    navigator.clipboard.writeText(url).then(onCopied).catch(onCopyFailed);
  };

  return (
    <BottomSheet
      title={title}
      onClose={onClose}
      footer={
        <button className={styles.copyButton} onClick={handleCopy}>
          🔗 링크 복사하기
        </button>
      }
    >
      <div className={styles.preview}>
        <p className={styles.previewText}>{message}</p>
      </div>
      <p className={styles.hint}>링크를 열면 카카오맵에서 위치를 바로 볼 수 있어요</p>
    </BottomSheet>
  );
};
