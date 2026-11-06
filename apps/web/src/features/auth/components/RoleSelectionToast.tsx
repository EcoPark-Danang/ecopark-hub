import { CircleCheck } from 'lucide-react';
import { toast } from 'sonner';

import type { AuthAccountType } from './AuthRoleProvider';

const ROLE_SELECTION_TOAST_ID = 'login-role-selection';

export function showRoleSelectionToast(role: AuthAccountType) {
  const message =
    role === 'business'
      ? 'Đã chọn chế độ: Doanh nghiệp / Cơ sở sản xuất'
      : 'Đã chọn chế độ: Cán bộ điều tra / Tổ công tác liên ngành';

  toast.success(message, {
    className: '!border-0 !bg-[#213145] !text-[#eaf1ff] !shadow-2xl',
    duration: 3500,
    icon: <CircleCheck className="size-6 text-[#8ff2c7]" />,
    id: ROLE_SELECTION_TOAST_ID,
    position: 'bottom-right',
  });
}
