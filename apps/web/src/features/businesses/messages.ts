export const BUSINESS_MESSAGES = {
  api: {
    invalidId: 'Mã doanh nghiệp không hợp lệ.',
    forbidden: 'Không có quyền thực hiện.',
    notFound: 'Doanh nghiệp không tồn tại.',
    deletionBlocked:
      'Không thể xóa doanh nghiệp đã liên kết tài khoản hoặc có báo cáo.',
  },
  invitationNoEmail:
    'Doanh nghiệp chưa có email liên hệ để nhận thư kích hoạt.',
  deleteWarning:
    'Chỉ xóa được doanh nghiệp chưa liên kết tài khoản và chưa có báo cáo. Bản ghi sẽ được ẩn khỏi danh sách quản trị.',
  validation: {
    nameTooShort: 'Tên doanh nghiệp phải có ít nhất 2 ký tự.',
    taxCodeInvalid:
      'Mã số thuế phải gồm 10 chữ số (hoặc 10 chữ số kèm hậu tố -XXX).',
    emailInvalid: 'Email không đúng định dạng.',
    phoneTooShort: 'Số điện thoại phải có ít nhất 8 chữ số.',
    addressTooShort: 'Vui lòng nhập địa chỉ cơ sở sản xuất.',
    zoneRequired: 'Vui lòng chọn Khu công nghiệp.',
    updateEmpty: 'Vui lòng cập nhật ít nhất một trường.',
  },
  toast: {
    createSuccess: 'Đã thêm doanh nghiệp thành công',
    createError: 'Không thể tạo doanh nghiệp',
    updateSuccess: 'Đã cập nhật doanh nghiệp',
    updateError: 'Không thể cập nhật doanh nghiệp',
    deleteSuccess: 'Đã xóa doanh nghiệp',
    deleteError: 'Không thể xóa doanh nghiệp',
    invitationSuccess: 'Đã gửi email kích hoạt',
    invitationError: 'Gửi email kích hoạt thất bại',
    bulkInvitationSuccess: 'Hoàn thành gửi lời mời hàng loạt',
    bulkInvitationError: 'Gửi email hàng loạt thất bại',
  },
  describeCreated: (name: string) =>
    `Doanh nghiệp "${name}" đã được lưu vào hệ thống.`,
  describeInvitationSent: (hours: number, recipient: string) =>
    `Liên kết kích hoạt ${hours} giờ đã được gửi tới ${recipient}.`,
  describeBulkInvitation: (
    sentCount: number,
    total: number,
    failedCount: number,
  ) =>
    `Đã gửi thành công ${sentCount}/${total} doanh nghiệp.${
      failedCount > 0 ? ` Thất bại: ${failedCount}.` : ''
    }`,
} as const;
