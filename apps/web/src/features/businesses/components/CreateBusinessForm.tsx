'use client';

import { useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  ArrowLeft,
  Building2,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
} from 'lucide-react';

import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';
import { INDUSTRIAL_ZONES } from '@/config/zones';

import { BUSINESS_OPERATING_STATUSES } from '../constants';
import { useBusinessCycleOptions } from '../hooks/useBusinessCycleOptions';
import { useCreateBusiness } from '../hooks/useBusinesses';
import {
  type CreateBusinessInput,
  createBusinessInputSchema,
} from '../schemas';

const INITIAL_FORM: CreateBusinessInput = {
  name: '',
  taxCode: '',
  email: '',
  phone: '',
  address: '',
  zoneId: 1,
  operatingStatus: 'active',
  isFdi: false,
};

export function CreateBusinessForm() {
  const router = useRouter();
  const [formData, setFormData] = useState<CreateBusinessInput>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saveAction, setSaveAction] = useState<'save' | 'save_and_add' | null>(
    null,
  );

  const createMutation = useCreateBusiness();
  const {
    options: cycleOptions,
    defaultOptionId,
    isLoading: cyclesLoading,
    isError: cyclesFailed,
  } = useBusinessCycleOptions();
  const selectedCycleId = formData.reportCycleTypeId ?? defaultOptionId;
  const cycleUnresolved = selectedCycleId === undefined;

  const handleFieldChange = (
    field: keyof CreateBusinessInput,
    value: unknown,
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const result = createBusinessInputSchema.safeParse(formData);
    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const fieldName = String(issue.path[0]);
        if (!errors[fieldName]) {
          errors[fieldName] = issue.message;
        }
      }
      setFieldErrors(errors);
      return false;
    }
    setFieldErrors({});
    return true;
  };

  const handleSubmit = (action: 'save' | 'save_and_add') => {
    if (!validate()) {
      return;
    }

    setSaveAction(action);
    createMutation.mutate(
      {
        ...formData,
        ...(selectedCycleId === undefined
          ? {}
          : { reportCycleTypeId: selectedCycleId }),
      },
      {
        onSuccess: () => {
          setSaveAction(null);
          if (action === 'save_and_add') {
            setFormData(INITIAL_FORM);
            setFieldErrors({});
          } else {
            router.push('/quan-tri/doanh-nghiep');
          }
        },
        onError: () => {
          setSaveAction(null);
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-24">
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="gap-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <Link href="/quan-tri/doanh-nghiep">
            <ArrowLeft className="size-4" />
            <span>Quay lại danh sách doanh nghiệp</span>
          </Link>
        </Button>
      </div>

      <PageHeader
        title="Thêm Doanh Nghiệp Mới"
        description="Nhập thông tin doanh nghiệp trong các khu công nghiệp để khởi tạo dữ liệu và gửi thư kích hoạt tài khoản."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit('save');
        }}
        className="space-y-6"
      >
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <FileText className="size-4" />
              <span>1. Thông tin pháp lý & nhận diện</span>
            </div>
            <CardDescription>
              Các trường bắt buộc theo đăng ký kinh doanh.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 space-y-1.5">
                <Label
                  htmlFor="business-name"
                  className="text-xs font-semibold"
                >
                  Tên doanh nghiệp <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="business-name"
                  placeholder="Ví dụ: Công ty TNHH Cơ khí Chính xác Minh Phát"
                  value={formData.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  className={fieldErrors.name ? 'border-destructive' : ''}
                  startIcon={<Building2 />}
                />
                {fieldErrors.name ? (
                  <p className="text-xs text-destructive">{fieldErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tax-code" className="text-xs font-semibold">
                  Mã số thuế (MST) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="tax-code"
                  placeholder="Ví dụ: 0401234567 hoặc 0401234567-001"
                  value={formData.taxCode}
                  onChange={(e) => handleFieldChange('taxCode', e.target.value)}
                  className={`font-mono ${fieldErrors.taxCode ? 'border-destructive' : ''}`}
                  startIcon={<Building2 />}
                />
                {fieldErrors.taxCode ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.taxCode}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    10 chữ số hoặc 10 chữ số kèm hậu tố chi nhánh (-XXX).
                  </p>
                )}
              </div>

              <div className="space-y-1.5 flex flex-col justify-end">
                <label className="flex items-center gap-3 rounded-md border p-3 cursor-pointer hover:bg-muted/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.isFdi}
                    onChange={(e) =>
                      handleFieldChange('isFdi', e.target.checked)
                    }
                    className="size-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <div>
                    <span className="text-xs font-semibold text-foreground">
                      Doanh nghiệp có vốn đầu tư nước ngoài (FDI)
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Đánh dấu nếu thuộc nhóm doanh nghiệp FDI trong khu công
                      nghiệp.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <Building2 className="size-4" />
              <span>2. Khu công nghiệp & trạng thái hoạt động</span>
            </div>
            <CardDescription>
              Phân loại theo khu vực quản lý và chu kỳ báo cáo môi trường.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-1">
                <Label htmlFor="zone-id" className="text-xs font-semibold">
                  Khu công nghiệp <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={String(formData.zoneId)}
                  onValueChange={(value) =>
                    handleFieldChange('zoneId', Number(value))
                  }
                >
                  <SelectTrigger
                    id="zone-id"
                    aria-invalid={Boolean(fieldErrors.zoneId)}
                  >
                    <SelectValue placeholder="Chọn khu công nghiệp" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDUSTRIAL_ZONES.map((zone) => (
                      <SelectItem key={zone.id} value={String(zone.id)}>
                        {zone.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.zoneId ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.zoneId}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-1">
                <Label
                  htmlFor="operating-status"
                  className="text-xs font-semibold"
                >
                  Trạng thái sản xuất{' '}
                  <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.operatingStatus}
                  onValueChange={(value) =>
                    handleFieldChange(
                      'operatingStatus',
                      value as CreateBusinessInput['operatingStatus'],
                    )
                  }
                >
                  <SelectTrigger id="operating-status">
                    <SelectValue placeholder="Chọn trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    {BUSINESS_OPERATING_STATUSES.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-1">
                <Label htmlFor="report-cycle" className="text-xs font-semibold">
                  Chu kỳ báo cáo
                </Label>
                <Select
                  value={
                    selectedCycleId === undefined ? '' : String(selectedCycleId)
                  }
                  disabled={cyclesLoading || cycleUnresolved}
                  onValueChange={(value) =>
                    handleFieldChange('reportCycleTypeId', Number(value))
                  }
                >
                  <SelectTrigger id="report-cycle">
                    <SelectValue placeholder="Chọn chu kỳ báo cáo" />
                  </SelectTrigger>
                  <SelectContent>
                    {cycleOptions.map((cycle) => (
                      <SelectItem key={cycle.id} value={String(cycle.id)}>
                        {cycle.name} - {cycle.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {cyclesFailed ? (
                  <p className="text-xs text-destructive">
                    Không tải được danh sách chu kỳ báo cáo.
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <Mail className="size-4" />
              <span>3. Thông tin liên hệ & kích hoạt tài khoản</span>
            </div>
            <CardDescription>
              Email này sẽ nhận liên kết kích hoạt tài khoản khi quản trị viên
              gửi lời mời.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="business-email"
                  className="text-xs font-semibold"
                >
                  Email nhận thông báo & kích hoạt{' '}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="business-email"
                  type="email"
                  placeholder="contact@doanhnghiep.vn"
                  value={formData.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  className={fieldErrors.email ? 'border-destructive' : ''}
                  startIcon={<Mail />}
                />
                {fieldErrors.email ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.email}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Dùng để nhận thư kích hoạt tài khoản Ecopark Hub (hiệu lực
                    {INVITATION_EXPIRY_HOURS} giờ).
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="business-phone"
                  className="text-xs font-semibold"
                >
                  Số điện thoại liên lạc{' '}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="business-phone"
                  placeholder="Ví dụ: 0236.3842.111 hoặc 0905123456"
                  value={formData.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  className={fieldErrors.phone ? 'border-destructive' : ''}
                  startIcon={<Phone />}
                />
                {fieldErrors.phone ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.phone}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <Label
                  htmlFor="business-address"
                  className="text-xs font-semibold"
                >
                  Địa chỉ cơ sở sản xuất / nhà máy{' '}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="business-address"
                  placeholder="Ví dụ: Đường số 3, Khu công nghiệp Hòa Khánh, Phường Hòa Khánh Bắc, Quận Liên Chiểu, TP. Đà Nẵng"
                  value={formData.address}
                  onChange={(e) => handleFieldChange('address', e.target.value)}
                  className={fieldErrors.address ? 'border-destructive' : ''}
                  startIcon={<MapPin />}
                />
                {fieldErrors.address ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.address}
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t">
          <Button asChild variant="outline" type="button">
            <Link href="/quan-tri/doanh-nghiep">Hủy bỏ</Link>
          </Button>

          <Button
            type="button"
            variant="secondary"
            disabled={createMutation.isPending || cycleUnresolved}
            onClick={() => handleSubmit('save_and_add')}
            className="gap-2"
          >
            {createMutation.isPending && saveAction === 'save_and_add' ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Plus className="size-4" />
                <span>Lưu & thêm tiếp</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            disabled={createMutation.isPending || cycleUnresolved}
            onClick={() => handleSubmit('save')}
            className="gap-2"
          >
            {createMutation.isPending && saveAction === 'save' ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Save className="size-4" />
                <span>Lưu doanh nghiệp</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
