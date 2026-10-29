export type IndustrialZone = {
  readonly id: number;
  readonly code: string;
  readonly name: string;
  readonly shortName?: string;
  readonly district?: string;
};

export const INDUSTRIAL_ZONES: readonly IndustrialZone[] = [
  {
    id: 1,
    code: 'HK',
    name: 'Khu công nghiệp Hòa Khánh',
    shortName: 'KCN Hòa Khánh',
    district: 'Quận Liên Chiểu',
  },
  {
    id: 2,
    code: 'LC',
    name: 'Khu công nghiệp Liên Chiểu',
    shortName: 'KCN Liên Chiểu',
    district: 'Quận Liên Chiểu',
  },
  {
    id: 3,
    code: 'HC',
    name: 'Khu công nghiệp Hòa Cầm',
    shortName: 'KCN Hòa Cầm',
    district: 'Quận Cẩm Lệ',
  },
  {
    id: 4,
    code: 'CNC',
    name: 'Khu công nghệ cao Đà Nẵng',
    shortName: 'KCNC Đà Nẵng',
    district: 'Huyện Hòa Vang',
  },
] as const;

export function getZoneById(id: number): IndustrialZone | undefined {
  return INDUSTRIAL_ZONES.find((zone) => zone.id === id);
}

export function getZoneName(id: number, fallback = 'Không xác định'): string {
  return getZoneById(id)?.name ?? fallback;
}
