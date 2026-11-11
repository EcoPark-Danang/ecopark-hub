import { z } from 'zod';

export const generalReportSchema = z.object({
  businessName: z.string().trim().min(1, 'Vui lòng nhập tên doanh nghiệp'),
  taxCode: z
    .string()
    .trim()
    .regex(/^\d{10}(\d{3})?$/, 'Mã số thuế gồm 10 hoặc 13 chữ số'),
  industrialPark: z.string().min(1, 'Vui lòng chọn khu công nghiệp'),
  address: z.string().trim().min(1, 'Vui lòng nhập địa chỉ'),
  contactName: z.string().trim().min(1, 'Vui lòng nhập họ và tên'),
  titleDepartment: z.string().trim().optional(),
  phone: z.string().trim().min(1, 'Vui lòng nhập số điện thoại'),
  email: z.string().trim().email('Email công vụ không hợp lệ'),
});

export type GeneralReportValues = z.infer<typeof generalReportSchema>;
