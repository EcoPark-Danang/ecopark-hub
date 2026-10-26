'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { RegisterForm } from './RegisterForm';

export function RegisterTypeTabs() {
  return (
    <Tabs className="w-full" defaultValue="business">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="business">Doanh nghiệp</TabsTrigger>
        <TabsTrigger value="staff">Cán bộ quản lý</TabsTrigger>
      </TabsList>
      <TabsContent className="mt-4" value="business">
        <RegisterForm accountType="business" />
      </TabsContent>
      <TabsContent className="mt-4" value="staff">
        <RegisterForm accountType="staff" />
      </TabsContent>
    </Tabs>
  );
}
