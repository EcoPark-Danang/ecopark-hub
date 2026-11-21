import type { ReactNode } from 'react';

import {
  Check,
  CircleHelp,
  CircleX,
  type LucideIcon,
  TriangleAlert,
  Truck,
  Unplug,
} from 'lucide-react';

import { cn } from '@/lib/utils';

import type {
  ReviewExchangeBarrier,
  ReviewExchangeFrequency,
  ReviewExchangeType,
  ReviewNetworkFeature,
  ReviewStep5ByproductExchangeData,
} from '../types';
import { EMPTY_VALUE } from '../utils/format';

const UNANSWERED = 'Chưa trả lời';

const FREQUENCY_LABELS: Record<ReviewExchangeFrequency, string> = {
  weekly: 'Định kỳ hàng tuần',
  monthly: 'Định kỳ hàng tháng',
  per_batch: 'Theo đợt sản xuất',
  irregular: 'Không cố định',
};

type TagTone = 'info' | 'success' | 'danger' | 'warning' | 'neutral';

const TAG_TONES: Record<TagTone, string> = {
  info: 'border-blue-100 bg-blue-50 text-blue-700',
  success: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  danger: 'border-red-200 bg-red-50 text-red-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  neutral: 'border-slate-300 bg-slate-100 text-slate-800',
};

const EXCHANGE_TYPES: Record<
  ReviewExchangeType,
  { label: string; tone: TagTone }
> = {
  commercial: { label: 'Mua bán thương mại', tone: 'info' },
  free: { label: 'Miễn phí (cho tặng)', tone: 'success' },
  freight_support: { label: 'Hỗ trợ cước', tone: 'warning' },
  offset: { label: 'Trao đổi bù trừ', tone: 'neutral' },
};

const BARRIERS: Record<
  Exclude<ReviewExchangeBarrier, 'other'>,
  { label: string; tone: TagTone; icon: LucideIcon }
> = {
  legal: {
    label: 'Rào cản Pháp lý & Thủ tục cấp phép môi trường',
    tone: 'danger',
    icon: CircleX,
  },
  quality: {
    label: 'Rào cản Kỹ thuật & Tiêu chuẩn chất lượng nguyên liệu',
    tone: 'warning',
    icon: TriangleAlert,
  },
  logistics: {
    label: 'Rào cản Chi phí Logistics & lưu kho',
    tone: 'warning',
    icon: Truck,
  },
  data: {
    label: 'Thiếu thông tin kết nối Cung - Cầu & Nền tảng chia sẻ dữ liệu',
    tone: 'neutral',
    icon: Unplug,
  },
};

const NETWORK_FEATURES: Record<
  Exclude<ReviewNetworkFeature, 'other'>,
  { label: string; description: string }
> = {
  matching: {
    label: 'Gợi ý đối tác kết nối tự động (Smart Matching AI)',
    description:
      'Khớp nối tức thời nhà máy phát sinh và nhà máy có nhu cầu thu mua',
  },
  pricing: {
    label: 'Bảng giá thị trường tham chiếu phế phẩm & phụ phẩm KCN',
    description: 'Đảm bảo minh bạch giá trị phế phẩm tái chế',
  },
  ghg: {
    label: 'Báo cáo định lượng cắt giảm phát thải CO₂ tương đương',
    description: 'Chứng nhận tín chỉ tuần hoàn nguyên liệu cho hồ sơ ESG',
  },
  manifest: {
    label: 'e-Manifest & truy xuất nguồn gốc phế phẩm',
    description:
      'Số hoá chứng từ vận chuyển, theo dõi dòng phế phẩm liên nhà máy',
  },
};

function Tag({
  tone,
  icon: Icon,
  size = 'sm',
  children,
}: {
  tone: TagTone;
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-[4px] border text-xs leading-4',
        size === 'md' ? 'px-2.5 py-[4.5px] font-medium' : 'px-2 py-[3px]',
        TAG_TONES[tone],
      )}
    >
      {Icon ? <Icon aria-hidden="true" className="size-3.5 shrink-0" /> : null}
      {children}
    </span>
  );
}

function MutedText({ children }: { children: ReactNode }) {
  return (
    <span className="text-xs italic leading-4 text-slate-500">{children}</span>
  );
}

function SectionCard({
  title,
  titleAside,
  aside,
  children,
}: {
  title: string;
  titleAside?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[4px] border border-slate-200 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-slate-200 px-5 pb-[15px] pt-3.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="text-sm font-semibold leading-5 text-slate-900">
            {title}
          </h3>
          {titleAside}
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

function EmptyBody({ children }: { children: ReactNode }) {
  return (
    <p className="px-5 py-4 text-xs italic leading-4 text-slate-500">
      {children}
    </p>
  );
}

const TH =
  'whitespace-nowrap border-b border-slate-100 bg-slate-50 px-4 pb-[13px] pt-3 text-left text-[13.5px] font-semibold leading-5 text-slate-900/90';
const TD = 'border-b border-slate-100 px-4 py-3 text-[13px] leading-5';

function ExchangeStatus({
  exchange,
}: Pick<ReviewStep5ByproductExchangeData, 'exchange'>) {
  const { hasExchanged, partners } = exchange;

  return (
    <SectionCard
      aside={
        hasExchanged ? (
          <p className="text-xs leading-4 text-slate-400">
            {partners.length} đối tác liên kết hoạt động
          </p>
        ) : null
      }
      title="Hiện trạng đã từng trao đổi phụ phẩm / CTR với đơn vị khác trong KCN"
      titleAside={
        hasExchanged === null ? null : hasExchanged ? (
          <Tag icon={Check} size="md" tone="success">
            Đã và đang trao đổi
          </Tag>
        ) : (
          <Tag size="md" tone="neutral">
            Chưa thực hiện
          </Tag>
        )
      }
    >
      {hasExchanged === null ? (
        <EmptyBody>{UNANSWERED}</EmptyBody>
      ) : !hasExchanged ? (
        <EmptyBody>
          Doanh nghiệp chưa trao đổi phụ phẩm / CTR với đơn vị nào trong KCN.
        </EmptyBody>
      ) : partners.length === 0 ? (
        <EmptyBody>Chưa khai báo đơn vị đối tác.</EmptyBody>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse">
            <thead>
              <tr>
                <th className={TH} scope="col">
                  Tên đơn vị đối tác
                </th>
                <th className={TH} scope="col">
                  Loại hình sản xuất
                </th>
                <th className={TH} scope="col">
                  Dòng phế phẩm / CTR trao đổi
                </th>
                <th className={TH} scope="col">
                  Khối lượng trao đổi
                </th>
                <th className={TH} scope="col">
                  Tần suất
                </th>
                <th className={TH} scope="col">
                  Hình thức trao đổi
                </th>
              </tr>
            </thead>
            <tbody>
              {partners.map((partner, index) => {
                const exchangeType = EXCHANGE_TYPES[partner.exchangeType];

                return (
                  <tr
                    className="last:[&>td]:border-b-0"
                    key={`${partner.businessName}-${index}`}
                  >
                    <td className={cn(TD, 'font-medium text-slate-900')}>
                      {partner.businessName}
                    </td>
                    <td className={cn(TD, 'text-slate-600')}>
                      {partner.productionType ?? EMPTY_VALUE}
                    </td>
                    <td className={cn(TD, 'text-slate-900')}>
                      {partner.byproduct ?? EMPTY_VALUE}
                    </td>
                    <td
                      className={cn(
                        TD,
                        'whitespace-nowrap font-semibold text-slate-900',
                      )}
                    >
                      {partner.volume ?? EMPTY_VALUE}
                    </td>
                    <td className={cn(TD, 'whitespace-nowrap text-slate-600')}>
                      {FREQUENCY_LABELS[partner.frequency]}
                    </td>
                    <td className={TD}>
                      <Tag tone={exchangeType.tone}>{exchangeType.label}</Tag>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

function MaterialNeeds({
  materialNeeds,
}: Pick<ReviewStep5ByproductExchangeData, 'materialNeeds'>) {
  const showRequirement = materialNeeds.some((need) => need.requirement);

  return (
    <SectionCard
      aside={
        <span className="rounded-[4px] bg-slate-100 px-2 py-0.5 text-xs font-semibold leading-4 text-slate-600">
          {materialNeeds.length} danh mục thu nhận
        </span>
      }
      title="Nhu cầu nhận nguyên liệu thứ cấp của doanh nghiệp"
      titleAside={
        <span className="text-xs leading-4 text-slate-500">
          (Tiếp nhận từ các cơ sở khác để tái chế / làm đầu vào sản xuất)
        </span>
      }
    >
      {materialNeeds.length === 0 ? (
        <EmptyBody>Doanh nghiệp chưa có nhu cầu tiếp nhận.</EmptyBody>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] table-fixed border-collapse">
            <thead>
              <tr>
                <th
                  className={cn(TH, showRequirement ? 'w-[35%]' : 'w-[45%]')}
                  scope="col"
                >
                  Loại phế phẩm công ty muốn thu nhận
                </th>
                <th className={TH} scope="col">
                  Mục đích sử dụng
                </th>
                {showRequirement ? (
                  <th className={cn(TH, 'w-[30%]')} scope="col">
                    Khối lượng & yêu cầu
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {materialNeeds.map((need, index) => (
                <tr
                  className="last:[&>td]:border-b-0"
                  key={`${need.materialType}-${index}`}
                >
                  <td className={cn(TD, 'font-medium text-slate-900')}>
                    {need.materialType}
                  </td>
                  <td className={cn(TD, 'text-slate-600')}>
                    {need.purpose ?? EMPTY_VALUE}
                  </td>
                  {showRequirement ? (
                    <td className={cn(TD, 'text-slate-600')}>
                      {need.requirement ?? EMPTY_VALUE}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

/** Ant-style descriptions: fixed label column + value column. */
function DescriptionRows({ children }: { children: ReactNode }) {
  return <dl className="divide-y divide-slate-200">{children}</dl>;
}

function DescriptionRow({
  label,
  muted = false,
  children,
}: {
  label: string;
  muted?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid md:grid-cols-[220px_minmax(0,1fr)]">
      <dt className="border-slate-100 bg-slate-50 px-3.5 pb-[11px] pt-2.5 text-[13px] font-medium leading-5 text-slate-900/65 max-md:border-b md:border-r">
        {label}
      </dt>
      <dd
        className={cn(
          'min-w-0 px-3.5 pb-[11px] pt-2.5',
          muted ? 'bg-slate-50/50' : 'bg-white',
        )}
      >
        {children}
      </dd>
    </div>
  );
}

function Barriers({
  barriers,
}: Pick<ReviewStep5ByproductExchangeData, 'barriers'>) {
  const known = barriers.codes.filter(
    (code): code is Exclude<ReviewExchangeBarrier, 'other'> => code !== 'other',
  );
  const hasOther = barriers.codes.includes('other');

  return (
    <SectionCard title="Đánh giá trở ngại & rào cản khi tham gia trao đổi phế phẩm">
      <DescriptionRows>
        <DescriptionRow label="Các rào cản DN gặp phải">
          {barriers.codes.length > 0 ? (
            <ul className="flex flex-wrap gap-2.5">
              {known.map((code) => {
                const { label, tone, icon } = BARRIERS[code];

                return (
                  <li className="max-w-full" key={code}>
                    <Tag icon={icon} size="md" tone={tone}>
                      {label}
                    </Tag>
                  </li>
                );
              })}
              {hasOther ? (
                <li className="max-w-full">
                  <Tag icon={CircleHelp} size="md" tone="neutral">
                    Khác: {barriers.other ?? EMPTY_VALUE}
                  </Tag>
                </li>
              ) : null}
            </ul>
          ) : (
            <MutedText>Không ghi nhận rào cản</MutedText>
          )}
        </DescriptionRow>
        <DescriptionRow label="Làm rõ ý kiến đề xuất" muted>
          {barriers.proposal ? (
            <blockquote className="text-[13px] italic leading-[21px] text-slate-700">
              “{barriers.proposal}”
            </blockquote>
          ) : (
            <MutedText>Không có ý kiến đề xuất</MutedText>
          )}
        </DescriptionRow>
      </DescriptionRows>
    </SectionCard>
  );
}

function ShareStatus({ value }: { value: boolean | null }) {
  if (value === null) {
    return <MutedText>{UNANSWERED}</MutedText>;
  }

  return (
    <div className="flex items-center gap-3">
      {/* Read-only indicator styled after the business form switch. */}
      <span
        aria-hidden="true"
        className={cn(
          'flex h-5 w-9 shrink-0 items-center rounded-full p-0.5',
          value ? 'justify-end bg-[#52c41a]' : 'justify-start bg-slate-300',
        )}
      >
        <span className="size-4 rounded-full bg-white shadow-sm" />
      </span>
      <span
        className={cn(
          'text-xs font-semibold leading-4',
          value ? 'text-emerald-700' : 'text-slate-600',
        )}
      >
        {value
          ? 'CÓ - Sẵn sàng chia sẻ dữ liệu công khai lên sàn giao dịch tuần hoàn nội khu'
          : 'KHÔNG - Chưa sẵn sàng chia sẻ dữ liệu công khai'}
      </span>
    </div>
  );
}

function NetworkSharing({
  network,
}: Pick<ReviewStep5ByproductExchangeData, 'network'>) {
  const known = network.features.filter(
    (feature): feature is Exclude<ReviewNetworkFeature, 'other'> =>
      feature !== 'other',
  );
  const hasOther = network.features.includes('other');

  return (
    <SectionCard title="Sẵn sàng chia sẻ dữ liệu & Tính năng mong muốn trên mạng lưới cộng sinh công nghiệp">
      <DescriptionRows>
        <DescriptionRow label="Sẵn sàng chia sẻ dữ liệu">
          <ShareStatus value={network.sharePublicData} />
        </DescriptionRow>
        <DescriptionRow label="Tính năng mong muốn hỗ trợ nhất">
          {network.features.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {known.map((feature) => {
                const { label, description } = NETWORK_FEATURES[feature];

                return (
                  <FeatureItem
                    description={description}
                    key={feature}
                    label={label}
                  />
                );
              })}
              {hasOther ? (
                <FeatureItem
                  label={`Khác: ${network.featureOther ?? EMPTY_VALUE}`}
                />
              ) : null}
            </ul>
          ) : (
            <MutedText>Không chọn tính năng nào</MutedText>
          )}
        </DescriptionRow>
      </DescriptionRows>
    </SectionCard>
  );
}

function FeatureItem({
  label,
  description,
}: {
  label: string;
  description?: string;
}) {
  return (
    <li className="flex items-start gap-2.5 text-xs leading-4">
      <span
        aria-hidden="true"
        className="mt-[5px] size-1.5 shrink-0 rounded-full bg-[#1677ff]"
      />
      <span>
        <span className="font-medium text-slate-900">{label}</span>
        {description ? (
          <span className="text-slate-400"> — {description}</span>
        ) : null}
      </span>
    </li>
  );
}

export function ReviewStep5ByproductExchange({
  data,
}: {
  data: ReviewStep5ByproductExchangeData;
}) {
  return (
    <div className="flex flex-col gap-6">
      <ExchangeStatus exchange={data.exchange} />
      <MaterialNeeds materialNeeds={data.materialNeeds} />
      <Barriers barriers={data.barriers} />
      <NetworkSharing network={data.network} />
    </div>
  );
}
